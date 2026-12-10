import type { Order, Product, StoreSettings } from '../types/ecommerce';
import { getAnalyticsAttributionParams } from './attribution';

export interface DashboardMetrics {
  todayOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalSales: number;
  collectedPayments: number;
  outstandingPayments: number;
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  bestSellingProducts: { productId: string; nameBn: string; nameEn: string; sku: string; unitsSold: number; revenue: number }[];
  dailySeries: { date: string; orders: number; revenue: number }[];
}

function getDhakaDateKey(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function computeDashboardMetrics(
  orders: Order[],
  products: Product[],
  rangeStartIso?: string,
  rangeEndIso?: string,
  nowMs: number = Date.now()
): DashboardMetrics {
  const todayKey = getDhakaDateKey(new Date(nowMs).toISOString());

  const filteredOrders = orders.filter((o) => {
    const t = Date.parse(o.createdAt);
    if (rangeStartIso && t < Date.parse(rangeStartIso)) return false;
    if (rangeEndIso && t > Date.parse(rangeEndIso) + 86400000) return false;
    return true;
  });

  let todayOrders = 0;
  let pendingOrders = 0;
  let confirmedOrders = 0;
  let deliveredOrders = 0;
  let cancelledOrders = 0;
  let totalSales = 0;
  let collectedPayments = 0;
  let outstandingPayments = 0;

  const productSalesMap = new Map<
    string,
    { productId: string; nameBn: string; nameEn: string; sku: string; unitsSold: number; revenue: number }
  >();
  const dailyMap = new Map<string, { orders: number; revenue: number }>();

  for (const order of filteredOrders) {
    const dateKey = getDhakaDateKey(order.createdAt);
    if (dateKey === todayKey) todayOrders += 1;

    if (order.status === 'Pending') pendingOrders += 1;
    if (order.status === 'Confirmed' || order.status === 'Processing' || order.status === 'Packed' || order.status === 'Shipped') {
      confirmedOrders += 1;
    }
    if (order.status === 'Delivered') deliveredOrders += 1;
    if (order.status === 'Cancelled' || order.status === 'Returned') cancelledOrders += 1;

    const isActiveSale = order.status !== 'Cancelled' && order.status !== 'Returned';
    if (isActiveSale) {
      totalSales += order.grandTotal;
      if (order.paymentStatus === 'Verified' || order.paymentStatus === 'Paid') {
        collectedPayments += order.grandTotal;
      } else {
        outstandingPayments += order.grandTotal;
      }

      const dayBucket = dailyMap.get(dateKey) ?? { orders: 0, revenue: 0 };
      dayBucket.orders += 1;
      dayBucket.revenue += order.grandTotal;
      dailyMap.set(dateKey, dayBucket);

      for (const item of order.items) {
        const current = productSalesMap.get(item.productId) ?? {
          productId: item.productId,
          nameBn: item.nameBn,
          nameEn: item.nameEn,
          sku: item.sku,
          unitsSold: 0,
          revenue: 0,
        };
        current.unitsSold += item.quantity;
        current.revenue += item.lineTotal;
        productSalesMap.set(item.productId, current);
      }
    }
  }

  const activeProducts = products.filter((p) => !p.isArchived);
  const lowStockProducts = activeProducts.filter(
    (p) => p.stockQty > 0 && p.stockQty <= p.lowStockThreshold
  );
  const outOfStockProducts = activeProducts.filter((p) => p.stockQty <= 0);

  const bestSellingProducts = Array.from(productSalesMap.values())
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 6);

  const dailySeries = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, data]) => ({ date, ...data }));

  return {
    todayOrders,
    pendingOrders,
    confirmedOrders,
    deliveredOrders,
    cancelledOrders,
    totalSales,
    collectedPayments,
    outstandingPayments,
    lowStockProducts,
    outOfStockProducts,
    bestSellingProducts,
    dailySeries,
  };
}

// Track fired Purchase events in memory to prevent duplicate conversions
const firedPurchaseIds = new Set<string>();
const initializedPixelIds = new Set<string>();
const initializedGa4Ids = new Set<string>();
const initializedGtmIds = new Set<string>();

export function resetFiredPurchaseIdsForTest(): void {
  firedPurchaseIds.clear();
}

type TrackingWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: ((...args: unknown[]) => void) & {
    callMethod?: (...args: unknown[]) => void;
    queue?: unknown[][];
    push?: (...args: unknown[]) => void;
    loaded?: boolean;
    version?: string;
  };
  _fbq?: unknown;
  dataLayer?: Record<string, unknown>[];
};

/**
 * Bootstraps configured client-side analytics scripts (Meta Pixel, GA4, GTM) once per ID.
 * Safe in SSR/test environments and never re-injects duplicate scripts.
 */
export function initTrackingScripts(settings?: StoreSettings): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !settings) return;
  const w = window as unknown as TrackingWindow;

  // 1. Meta Pixel
  const pixelId = settings.metaPixelEnabled ? settings.metaPixelId?.trim() : '';
  if (pixelId && /^[0-9A-Za-z_-]{5,40}$/.test(pixelId) && !initializedPixelIds.has(pixelId)) {
    if (typeof w.fbq !== 'function') {
      const fbqFn: NonNullable<TrackingWindow['fbq']> = function (...args: unknown[]) {
        if (fbqFn.callMethod) {
          fbqFn.callMethod(...args);
        } else {
          fbqFn.queue = fbqFn.queue || [];
          fbqFn.queue.push(args);
        }
      };
      fbqFn.push = fbqFn;
      fbqFn.loaded = true;
      fbqFn.version = '2.0';
      fbqFn.queue = [];
      w.fbq = fbqFn;
      if (!w._fbq) w._fbq = fbqFn;

      if (!document.querySelector('script[data-shbd-pixel="1"]')) {
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://connect.facebook.net/en_US/fbevents.js';
        script.setAttribute('data-shbd-pixel', '1');
        document.head.appendChild(script);
      }
    }
    w.fbq('init', pixelId);
    initializedPixelIds.add(pixelId);
  }

  // 2. Google Analytics 4
  const ga4Id = settings.ga4Enabled ? settings.ga4Id?.trim() : '';
  if (ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id) && !initializedGa4Ids.has(ga4Id)) {
    w.dataLayer = w.dataLayer || [];
    if (typeof w.gtag !== 'function') {
      w.gtag = function (...args: unknown[]) {
        w.dataLayer?.push(args as unknown as Record<string, unknown>);
      };
      w.gtag('js', new Date());
    }
    if (!document.querySelector(`script[data-shbd-ga4="${ga4Id}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
      script.setAttribute('data-shbd-ga4', ga4Id);
      document.head.appendChild(script);
    }
    w.gtag('config', ga4Id, { send_page_view: false });
    initializedGa4Ids.add(ga4Id);
  }

  // 3. Google Tag Manager
  const gtmId = settings.gtmEnabled ? settings.gtmId?.trim() : '';
  if (gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId) && !initializedGtmIds.has(gtmId)) {
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    if (!document.querySelector(`script[data-shbd-gtm="${gtmId}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
      script.setAttribute('data-shbd-gtm', gtmId);
      document.head.appendChild(script);
    }
    initializedGtmIds.add(gtmId);
  }
}

/**
 * Builds a clean, standards-compliant Meta Pixel event payload with deduplicated
 * `content_ids`, `content_type: 'product'`, `currency: 'BDT'`, and UTM/fbclid attribution.
 */
export function buildMetaPixelEventPayload(
  eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase' | 'Search',
  payload: Record<string, unknown>,
  attribution: Record<string, string> = {}
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    ...attribution,
    ...payload,
  };

  if (eventName !== 'Search') {
    const idSet = new Set<string>();
    if (Array.isArray(payload.content_ids)) {
      for (const rawId of payload.content_ids) {
        const clean = String(rawId || '').trim();
        if (clean) idSet.add(clean);
      }
    }
    if (Array.isArray(payload.contents)) {
      for (const entry of payload.contents) {
        if (entry && typeof entry === 'object' && 'id' in entry) {
          const clean = String((entry as { id?: unknown }).id || '').trim();
          if (clean) idSet.add(clean);
        }
      }
    }
    if (idSet.size > 0) {
      out.content_ids = Array.from(idSet);
    }
    if (!out.content_type) {
      out.content_type = 'product';
    }
    if (!out.currency) {
      out.currency = 'BDT';
    }
  }

  return out;
}

export function trackPageView(path: string, settings?: StoreSettings): void {
  if (typeof window === 'undefined' || !settings) return;
  const w = window as unknown as TrackingWindow;
  const attribution = getAnalyticsAttributionParams();

  if (settings.metaPixelEnabled && settings.metaPixelId && typeof w.fbq === 'function') {
    w.fbq('track', 'PageView', attribution);
  }

  if (settings.ga4Enabled && settings.ga4Id && typeof w.gtag === 'function') {
    w.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
      ...attribution,
    });
  }

  if (settings.gtmEnabled && settings.gtmId && Array.isArray(w.dataLayer)) {
    w.dataLayer.push({
      event: 'shbd_PageView',
      page_path: path,
      ...attribution,
    });
  }
}

export function trackStoreEvent(
  eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase' | 'Search',
  payload: Record<string, unknown>,
  settings?: StoreSettings
): void {
  if (typeof window === 'undefined' || !settings) return;
  if (eventName === 'Purchase') {
    const orderId = String(payload.transaction_id ?? '');
    if (orderId && firedPurchaseIds.has(orderId)) return;
    if (orderId) firedPurchaseIds.add(orderId);
  }

  const w = window as unknown as TrackingWindow;
  const attribution = getAnalyticsAttributionParams();
  const enrichedPayload = { ...attribution, ...payload };

  if (settings.ga4Enabled && settings.ga4Id && typeof w.gtag === 'function') {
    const gaEvent =
      eventName === 'ViewContent'
        ? 'view_item'
        : eventName === 'AddToCart'
          ? 'add_to_cart'
          : eventName === 'InitiateCheckout'
            ? 'begin_checkout'
            : eventName === 'Purchase'
              ? 'purchase'
              : 'search';
    w.gtag('event', gaEvent, enrichedPayload);
  }

  if (settings.metaPixelEnabled && settings.metaPixelId && typeof w.fbq === 'function') {
    const pixelPayload = buildMetaPixelEventPayload(eventName, payload, attribution);
    w.fbq('track', eventName, pixelPayload);
  }

  if (settings.gtmEnabled && settings.gtmId && Array.isArray(w.dataLayer)) {
    w.dataLayer.push({ event: `shbd_${eventName}`, ...enrichedPayload });
  }
}
