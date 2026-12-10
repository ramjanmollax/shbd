import {
  DEFAULT_BRAND_LOGO,
  IMG_CAT_COMBO,
  IMG_CAT_FLOWER,
  IMG_CAT_FRUIT,
  IMG_CAT_SEASONAL,
  IMG_CAT_TOOLS,
  IMG_CAT_VEG,
  IMG_HERO,
  INITIAL_STORE_STATE,
} from '../data/seedCatalog';
import { attachDefaultGrowingGuide } from '../data/productGrowingGuides';
import type {
  ApiResponse,
  CheckoutPayload,
  Order,
  OrderStatus,
  PaymentVerificationStatus,
  Review,
  StoreStateSnapshot,
  SupportMessage,
} from '../types/ecommerce';
import {
  normalizeGasOrder,
  serializeCategoryForGas,
  serializeDeliveryZoneForGas,
  serializeProductForGas,
  serializeSettingsForGas,
} from '../utils/gasMapper';
import { calculateCartTotals, resolveProductPricing } from '../utils/pricing';
import { mergeStorefrontConfig } from '../utils/storefrontConfig';
import { maskPhone, normalizeBangladeshPhone, sanitizeTextInput } from '../utils/validation';

const LOCAL_STATE_KEY = 'shbd_store_state_v1';
const PUBLIC_CACHE_KEY = 'shbd_public_cache_v1';
const PUBLIC_CACHE_TTL_MS = 5 * 60 * 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetches Google Apps Script Web App with exponential backoff and CORS-safe transport.
 * Uses GET for reads and text/plain POST for mutations (no preflight, no opaque no-cors).
 */
export async function callGasApi<T>(
  gasUrl: string,
  method: 'GET' | 'POST',
  action: string,
  payload?: Record<string, unknown>,
  idToken?: string
): Promise<ApiResponse<T>> {
  const maxAttempts = 3;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      let response: Response;
      if (method === 'GET') {
        const url = new URL(gasUrl);
        url.searchParams.set('v', '1');
        url.searchParams.set('action', action);
        url.searchParams.set('_t', String(Date.now()));
        if (idToken) url.searchParams.set('idToken', idToken);
        if (payload) {
          Object.entries(payload).forEach(([k, v]) => {
            if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
          });
        }
        response = await fetch(url.toString(), {
          method: 'GET',
          redirect: 'follow',
          cache: 'no-store',
        });
      } else {
        response = await fetch(gasUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
          body: JSON.stringify({
            v: '1',
            action,
            payload: payload ?? {},
            idToken: idToken ?? '',
          }),
          redirect: 'follow',
        });
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as ApiResponse<T>;
      return data;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Network error');
      if (attempt < maxAttempts - 1) {
        await sleep(350 * Math.pow(2, attempt));
      }
    }
  }

  return {
    ok: false,
    version: '1.0.0',
    error: {
      code: 'NETWORK_ERROR',
      message: lastError?.message || 'Unable to reach server',
    },
    timestamp: new Date().toISOString(),
  };
}

export async function syncAdminAction<T>(
  gasUrl: string,
  idToken: string,
  action: string,
  payload: Record<string, unknown>
): Promise<ApiResponse<T>> {
  return callGasApi<T>(gasUrl, 'POST', action, payload, idToken);
}

export function buildGasSyncPayload(state: StoreStateSnapshot): Record<string, unknown> {
  return {
    products: state.products.map(serializeProductForGas),
    categories: state.categories.map(serializeCategoryForGas),
    coupons: state.coupons,
    promotions: state.promotions,
    banners: state.banners,
    deliveryZones: state.deliveryZones.map(serializeDeliveryZoneForGas),
    paymentMethods: state.paymentMethods,
    homepageSections: state.homepageSections,
    policies: state.policies,
    faqs: state.faqs,
    settings: serializeSettingsForGas(state.settings),
  };
}

export function loadLocalStoreState(): StoreStateSnapshot {
  if (typeof window === 'undefined') return structuredClone(INITIAL_STORE_STATE);
  try {
    const raw = window.localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(INITIAL_STORE_STATE));
      return structuredClone(INITIAL_STORE_STATE);
    }
    const parsed = JSON.parse(raw) as Partial<StoreStateSnapshot>;
    const mergedSettings = {
      ...INITIAL_STORE_STATE.settings,
      ...(parsed.settings ?? {}),
    };
    if (!mergedSettings.gasApiUrl && INITIAL_STORE_STATE.settings.gasApiUrl) {
      mergedSettings.gasApiUrl = INITIAL_STORE_STATE.settings.gasApiUrl;
    }
    if (!mergedSettings.googleClientId && INITIAL_STORE_STATE.settings.googleClientId) {
      mergedSettings.googleClientId = INITIAL_STORE_STATE.settings.googleClientId;
    }
    if (!mergedSettings.cloudinaryCloudName && INITIAL_STORE_STATE.settings.cloudinaryCloudName) {
      mergedSettings.cloudinaryCloudName = INITIAL_STORE_STATE.settings.cloudinaryCloudName;
    }
    if (!mergedSettings.cloudinaryUploadPreset && INITIAL_STORE_STATE.settings.cloudinaryUploadPreset) {
      mergedSettings.cloudinaryUploadPreset = INITIAL_STORE_STATE.settings.cloudinaryUploadPreset;
    }
    if (mergedSettings.brandNameBn === 'সিড হ্যাভেন বিডি') {
      mergedSettings.brandNameBn = 'Seed Haven Bd';
    }
    if (mergedSettings.brandNameEn === 'Seed Haven BD') {
      mergedSettings.brandNameEn = 'Seed Haven Bd';
    }
    if (!mergedSettings.logoUrl || mergedSettings.logoUrl === '/icon.svg') {
      mergedSettings.logoUrl = DEFAULT_BRAND_LOGO;
    }
    if (!mergedSettings.faviconUrl || mergedSettings.faviconUrl === '/icon.svg') {
      mergedSettings.faviconUrl = DEFAULT_BRAND_LOGO;
    }
    const LEGACY_DEMO_IDS = new Set([
      'prod_rooftop_10',
      'prod_tomato_cherry',
      'prod_naga_chili',
      'prod_bottle_gourd',
      'prod_okra',
      'prod_bitter_gourd',
      'prod_red_amaranth',
      'prod_watermelon_yellow',
      'prod_strawberry',
      'prod_papaya_redlady',
      'prod_marigold',
      'prod_marigold_french',
      'prod_sunflower',
      'prod_zinnia',
      'prod_zinnia_mix',
      'prod_winter_combo_8',
      'prod_tools_kit',
      'prod_tools_starter',
    ]);
    const hasLegacyCatalog =
      Array.isArray(parsed.products) &&
      parsed.products.length > 0 &&
      parsed.products.every((p) => p && LEGACY_DEMO_IDS.has(p.id));

    let guidesMigrated = false;
    const rawProducts =
      hasLegacyCatalog || !Array.isArray(parsed.products) || parsed.products.length === 0
        ? structuredClone(INITIAL_STORE_STATE.products)
        : parsed.products;
    const nextProducts = rawProducts.map((p) => {
      if (!p) return p;
      const hydrated = attachDefaultGrowingGuide(p);
      if (hydrated !== p) guidesMigrated = true;
      return hydrated;
    });

    const LEGACY_IMG_VEG = '/src/assets/images/cat_vegetable_seeds_1796614193633.jpg';
    const LEGACY_IMG_FRUIT = '/src/assets/images/cat_fruit_seeds_1796614193930.jpg';
    const LEGACY_IMG_FLOWER = '/src/assets/images/cat_flower_seeds_1796614193567.jpg';
    const LEGACY_IMG_COMBO = '/src/assets/images/combo_rooftop_kit_1796614194546.jpg';
    const LEGACY_IMG_TOOLS = '/src/assets/images/cat_gardening_tools_1796614194994.jpg';

    let bannersMigrated = false;
    const baseBanners =
      hasLegacyCatalog && Array.isArray(parsed.banners)
        ? parsed.banners.map((b) =>
            b.id === 'ban_hero_2'
              ? structuredClone(
                  INITIAL_STORE_STATE.banners.find((initB) => initB.id === 'ban_hero_2') || b
                )
              : b
          )
        : parsed.banners;

    const nextBanners = Array.isArray(baseBanners)
      ? baseBanners.map((b) => {
          if (b && b.image === LEGACY_IMG_VEG) {
            bannersMigrated = true;
            return { ...b, image: IMG_CAT_VEG };
          }
          if (b && b.image === LEGACY_IMG_TOOLS) {
            bannersMigrated = true;
            return { ...b, image: IMG_CAT_TOOLS };
          }
          return b;
        })
      : undefined;

    const LEGACY_CAT_IMAGE_UPGRADES: Record<string, { legacy: string; next: string }> = {
      cat_veg: { legacy: LEGACY_IMG_VEG, next: IMG_CAT_VEG },
      cat_fruit: { legacy: LEGACY_IMG_FRUIT, next: IMG_CAT_FRUIT },
      cat_flower: { legacy: LEGACY_IMG_FLOWER, next: IMG_CAT_FLOWER },
      cat_combo: { legacy: LEGACY_IMG_COMBO, next: IMG_CAT_COMBO },
      cat_seasonal: { legacy: IMG_HERO, next: IMG_CAT_SEASONAL },
      cat_tools: { legacy: LEGACY_IMG_TOOLS, next: IMG_CAT_TOOLS },
    };

    let categoriesMigrated = false;
    const baseCategories = hasLegacyCatalog
      ? structuredClone(INITIAL_STORE_STATE.categories)
      : parsed.categories;

    const nextCategories = Array.isArray(baseCategories)
      ? baseCategories.map((cat) => {
          const rule = cat && LEGACY_CAT_IMAGE_UPGRADES[cat.id];
          if (rule && (!cat.image || cat.image === rule.legacy)) {
            categoriesMigrated = true;
            return { ...cat, image: rule.next };
          }
          return cat;
        })
      : undefined;

    // Move legacy benefits_strip from sortOrder 2 to the very end of the homepage
    let sectionsMigrated = false;
    const nextSections = Array.isArray(parsed.homepageSections)
      ? (() => {
          const sorted = [...parsed.homepageSections].sort((a, b) => a.sortOrder - b.sortOrder);
          const benIdx = sorted.findIndex((s) => s.key === 'benefits_strip');
          if (benIdx === 1 && sorted[0]?.key === 'hero_slider') {
            const [benefits] = sorted.splice(benIdx, 1);
            sorted.push(benefits);
            sectionsMigrated = true;
            return sorted.map((s, idx) => ({ ...s, sortOrder: idx + 1 }));
          }
          return parsed.homepageSections;
        })()
      : undefined;

    const cleanedAdminUsers = Array.isArray(parsed.adminUsers)
      ? parsed.adminUsers.filter(
          (u) => u && u.id !== 'adm_owner_1'
        )
      : [];

    const isPreV2 = !parsed.settings?.schemaVersion || parsed.settings.schemaVersion < '2.0.0';
    mergedSettings.storefrontConfig = mergeStorefrontConfig(parsed.settings?.storefrontConfig);

    let v2Migrated = false;
    let nextDeliveryZones = parsed.deliveryZones;
    let nextPaymentMethods = parsed.paymentMethods;
    let finalCategories = nextCategories ?? parsed.categories;

    if (isPreV2) {
      v2Migrated = true;
      mergedSettings.schemaVersion = '2.0.0';
      if (mergedSettings.announcementBn?.includes('SEED10')) {
        mergedSettings.announcementBn = INITIAL_STORE_STATE.settings.announcementBn;
        mergedSettings.announcementEn = INITIAL_STORE_STATE.settings.announcementEn;
      }
      // Migrate legacy 3-zone default to nationwide ৳60 default while preserving custom zones
      const isLegacyThreeZones =
        Array.isArray(parsed.deliveryZones) &&
        parsed.deliveryZones.length === 3 &&
        parsed.deliveryZones.some((z) => z.id === 'zone_dhaka_metro') &&
        parsed.deliveryZones.some((z) => z.id === 'zone_outside_dhaka');
      if (isLegacyThreeZones || !Array.isArray(parsed.deliveryZones) || parsed.deliveryZones.length === 0) {
        nextDeliveryZones = structuredClone(INITIAL_STORE_STATE.deliveryZones);
      }
      // Migrate legacy all-enabled payment methods to default COD-only ON
      if (Array.isArray(parsed.paymentMethods) && parsed.paymentMethods.length > 0) {
        nextPaymentMethods = parsed.paymentMethods.map((pm) => ({
          ...pm,
          isEnabled: pm.code === 'cod',
        }));
      }
      // Enrich categories with default colors & popular flags
      if (Array.isArray(finalCategories)) {
        const defaultColors: Record<string, { colorKey: 'green' | 'orange' | 'pink' | 'purple' | 'teal' | 'amber'; isPopular: boolean; nameBn?: string }> = {
          cat_veg: { colorKey: 'green', isPopular: true },
          cat_fruit: { colorKey: 'orange', isPopular: true },
          cat_flower: { colorKey: 'pink', isPopular: true },
          cat_combo: { colorKey: 'purple', isPopular: true, nameBn: 'বীজ প্যাকেজ' },
          cat_seasonal: { colorKey: 'teal', isPopular: false },
          cat_tools: { colorKey: 'amber', isPopular: false },
        };
        finalCategories = finalCategories.map((c) => {
          const def = defaultColors[c.id];
          if (!def) return c;
          return {
            ...c,
            colorKey: c.colorKey ?? def.colorKey,
            isPopular: c.isPopular ?? def.isPopular,
            nameBn: c.id === 'cat_combo' && c.nameBn === 'বীজ কম্বো প্যাকেজ' ? 'বীজ প্যাকেজ' : c.nameBn,
          };
        });
      }
    }

    const nextState: StoreStateSnapshot = {
      ...structuredClone(INITIAL_STORE_STATE),
      ...parsed,
      ...(finalCategories ? { categories: finalCategories } : {}),
      ...(nextBanners ? { banners: nextBanners } : {}),
      ...(nextSections ? { homepageSections: nextSections } : {}),
      ...(nextDeliveryZones ? { deliveryZones: nextDeliveryZones } : {}),
      ...(nextPaymentMethods ? { paymentMethods: nextPaymentMethods } : {}),
      products: nextProducts,
      adminUsers: cleanedAdminUsers,
      settings: mergedSettings,
    };
    if (hasLegacyCatalog || categoriesMigrated || bannersMigrated || sectionsMigrated || v2Migrated || guidesMigrated) {
      try {
        window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(nextState));
      } catch {
        // Ignore storage quota errors
      }
    }
    return nextState;
  } catch {
    return structuredClone(INITIAL_STORE_STATE);
  }
}

export function saveLocalStoreState(state: StoreStateSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function getCachedPublicTimestamp(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { cachedAt: number };
    if (Date.now() - parsed.cachedAt > PUBLIC_CACHE_TTL_MS) return null;
    return parsed.cachedAt;
  } catch {
    return null;
  }
}

export function markPublicCacheFresh(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify({ cachedAt: Date.now() }));
  } catch {
    // ignore
  }
}

/**
 * Places an order via GAS API when configured, or executes the identical atomic order
 * validation & stock update locally in preview mode.
 */
export async function submitOrderTransaction(
  state: StoreStateSnapshot,
  payload: CheckoutPayload
): Promise<{ ok: boolean; order?: Order; nextState?: StoreStateSnapshot; error?: string }> {
  const phoneCheck = normalizeBangladeshPhone(payload.customerPhone);
  if (!phoneCheck.valid) {
    return { ok: false, error: 'অনুগ্রহ করে একটি সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।' };
  }
  const cleanName = sanitizeTextInput(payload.customerName, 120);
  const cleanAddress = sanitizeTextInput(payload.addressDetail, 300);
  if (!cleanName || !payload.district || !payload.upazila || !cleanAddress) {
    return { ok: false, error: 'অনুগ্রহ করে নাম, জেলা, উপজেলা ও সম্পূর্ণ ঠিকানা দিন।' };
  }
  if (!payload.items.length) {
    return { ok: false, error: 'আপনার কার্ট খালি রয়েছে।' };
  }

  const enabledMethods = state.paymentMethods.filter((m) => m.isEnabled);
  if (enabledMethods.length === 0) {
    return {
      ok: false,
      error: 'বর্তমানে কোনো পেমেন্ট মাধ্যম সক্রিয় নেই। অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।',
    };
  }

  const paymentMethod = enabledMethods.find((m) => m.id === payload.paymentMethodId);
  if (!paymentMethod) {
    return { ok: false, error: 'নির্বাচিত পেমেন্ট মাধ্যমটি বর্তমানে সক্রিয় নেই।' };
  }
  if (paymentMethod.requiresTransactionId && !sanitizeTextInput(payload.transactionId || '', 30)) {
    return { ok: false, error: 'ম্যানুয়াল পেমেন্টের জন্য Transaction ID (TrxID) আবশ্যক।' };
  }

  const masterCfg = mergeStorefrontConfig(state.settings.storefrontConfig);
  const sanitizedPayload: CheckoutPayload = {
    ...payload,
    couponCode: masterCfg.checkout.couponSystemEnabled ? payload.couponCode : '',
  };

  // If live Google Apps Script backend is configured, execute remote atomic transaction
  if (state.settings.gasApiUrl) {
    const res = await callGasApi<Record<string, unknown>>(
      state.settings.gasApiUrl,
      'POST',
      'createOrder',
      sanitizedPayload as unknown as Record<string, unknown>
    );
    if (!res.ok || !res.data) {
      return {
        ok: false,
        error: res.error?.message || 'সার্ভারে অর্ডার সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
      };
    }
    const remoteOrder = normalizeGasOrder(res.data);
    const now = remoteOrder.updatedAt || new Date().toISOString();
    const newStockHistory = [...state.stockHistory];
    const updatedProducts = state.products.map((p) => {
      const ordered = remoteOrder.items.find((i) => i.productId === p.id);
      if (!ordered) return p;
      const nextQty = Math.max(0, p.stockQty - ordered.quantity);
      newStockHistory.unshift({
        id: `stk_${Date.now().toString(36)}_${p.id}`,
        productId: p.id,
        productName: p.nameBn,
        sku: p.sku,
        delta: -ordered.quantity,
        previousQty: p.stockQty,
        newQty: nextQty,
        reason: 'OrderPlaced',
        referenceId: remoteOrder.orderNumber,
        actor: 'customer',
        createdAt: now,
      });
      return { ...p, stockQty: nextQty, updatedAt: now };
    });
    const nextOrders = state.orders.some((o) => o.id === remoteOrder.id)
      ? state.orders.map((o) => (o.id === remoteOrder.id ? remoteOrder : o))
      : [remoteOrder, ...state.orders];
    const nextState: StoreStateSnapshot = {
      ...state,
      products: updatedProducts,
      orders: nextOrders,
      stockHistory: newStockHistory,
    };
    saveLocalStoreState(nextState);
    return { ok: true, order: remoteOrder, nextState };
  }

  // Idempotency guard in local mode
  const duplicateIdempotent = state.orders.find((o) => o.idempotencyKey === payload.idempotencyKey);
  if (duplicateIdempotent) {
    return { ok: true, order: duplicateIdempotent, nextState: state };
  }

  // Verify stock for every item (accounting for multi-pack packages)
  for (const reqItem of payload.items) {
    const prod = state.products.find((p) => p.id === reqItem.productId && !p.isArchived && p.isVisible);
    if (!prod) {
      return { ok: false, error: 'একটি পণ্য বর্তমানে পাওয়া যাচ্ছে না।' };
    }
    const resolved = resolveProductPricing(prod, reqItem.packageId);
    const requiredPackets = reqItem.quantity * resolved.packCount;
    if (prod.stockQty < requiredPackets) {
      return { ok: false, error: `${prod.nameBn} এর পর্যাপ্ত স্টক নেই (অবশিষ্ট: ${prod.stockQty})।` };
    }
  }

  // Authoritative price recalculation
  const totals = calculateCartTotals({
    items: sanitizedPayload.items,
    products: state.products,
    district: sanitizedPayload.district,
    zones: state.deliveryZones,
    preferredZoneId: sanitizedPayload.deliveryZoneId,
    coupons: state.coupons,
    couponCode: sanitizedPayload.couponCode,
    couponSystemEnabled: masterCfg.checkout.couponSystemEnabled,
    globalFreeDeliveryThreshold: state.settings.freeDeliveryThreshold,
    nationwideDeliveryCharge: masterCfg.checkout.nationwideDeliveryCharge,
    freeDeliveryEnabled: masterCfg.checkout.freeDeliveryEnabled,
    deliveryServiceEnabled: masterCfg.checkout.deliveryServiceEnabled,
  });

  const zone = state.deliveryZones.find((z) => z.id === payload.deliveryZoneId) ?? state.deliveryZones[0];
  const now = new Date().toISOString();
  const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const datePart = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .split('/')
    .reverse()
    .join('');
  const orderNumber = `SHBD-${datePart}-${randomDigits}`;

  // Duplicate suspect detection (same phone + same total within 15 minutes)
  const fifteenMinsAgo = Date.now() - 15 * 60 * 1000;
  const isDuplicateSuspect = state.orders.some(
    (o) =>
      o.customerPhone === phoneCheck.normalized &&
      o.grandTotal === totals.grandTotal &&
      Date.parse(o.createdAt) >= fifteenMinsAgo
  );

  const orderItems = payload.items.map((reqItem, idx) => {
    const prod = state.products.find((p) => p.id === reqItem.productId)!;
    const resolved = resolveProductPricing(prod, reqItem.packageId);
    return {
      id: `oi_${orderId}_${idx}`,
      orderId,
      productId: prod.id,
      sku: prod.sku,
      nameBn: prod.nameBn,
      nameEn: prod.nameEn,
      packageId: resolved.packageOption?.id,
      packageLabelBn: resolved.packageOption?.labelBn,
      packageLabelEn: resolved.packageOption?.labelEn,
      unitPrice: resolved.unitPrice,
      quantity: reqItem.quantity,
      lineTotal: resolved.unitPrice * reqItem.quantity,
      image: prod.images[0],
    };
  });

  const paymentStatus: PaymentVerificationStatus =
    paymentMethod.code === 'cod' ? 'Unverified' : 'PendingVerification';

  const newOrder: Order = {
    id: orderId,
    orderNumber,
    idempotencyKey: payload.idempotencyKey,
    customerId: payload.customerId,
    customerName: cleanName,
    customerPhone: phoneCheck.normalized,
    district: payload.district,
    upazila: payload.upazila,
    addressDetail: cleanAddress,
    deliveryZoneId: zone?.id ?? '',
    deliveryOptionLabel: zone?.nameBn ?? 'Standard Delivery',
    paymentMethodId: paymentMethod.id,
    paymentMethodName: paymentMethod.nameBn,
    transactionId: sanitizeTextInput(payload.transactionId || '', 30),
    paymentStatus,
    status: 'Pending',
    subtotal: totals.subtotal,
    discountAmount: totals.couponDiscount,
    couponCode: totals.appliedCouponCode,
    deliveryCharge: totals.deliveryCharge,
    grandTotal: totals.grandTotal,
    customerNote: sanitizeTextInput(payload.customerNote || '', 300),
    adminNote: '',
    items: orderItems,
    isDuplicateSuspect,
    createdAt: now,
    updatedAt: now,
  };

  // Deduct stock and log movement
  const newStockHistory = [...state.stockHistory];
  const updatedProducts = state.products.map((p) => {
    const matching = payload.items.filter((i) => i.productId === p.id);
    if (matching.length === 0) return p;
    const totalDeduct = matching.reduce((sum, item) => {
      const resolved = resolveProductPricing(p, item.packageId);
      return sum + item.quantity * resolved.packCount;
    }, 0);
    const nextQty = Math.max(0, p.stockQty - totalDeduct);
    newStockHistory.unshift({
      id: `stk_${Date.now().toString(36)}_${p.id}`,
      productId: p.id,
      productName: p.nameBn,
      sku: p.sku,
      delta: -totalDeduct,
      previousQty: p.stockQty,
      newQty: nextQty,
      reason: 'OrderPlaced',
      referenceId: orderNumber,
      actor: 'customer',
      createdAt: now,
    });
    return { ...p, stockQty: nextQty, updatedAt: now };
  });

  // Update coupon usage
  const updatedCoupons = state.coupons.map((c) =>
    totals.appliedCouponCode && c.code.toUpperCase() === totals.appliedCouponCode.toUpperCase()
      ? { ...c, usedCount: c.usedCount + 1, updatedAt: now }
      : c
  );

  // Upsert customer record
  const existingCustIdx = state.customers.findIndex((c) => c.phone === phoneCheck.normalized);
  const updatedCustomers = [...state.customers];
  if (existingCustIdx >= 0) {
    const c = updatedCustomers[existingCustIdx];
    updatedCustomers[existingCustIdx] = {
      ...c,
      name: cleanName,
      totalOrders: c.totalOrders + 1,
      totalSpent: c.totalSpent + newOrder.grandTotal,
      updatedAt: now,
    };
  } else {
    updatedCustomers.unshift({
      id: payload.customerId || `cust_${Date.now().toString(36)}`,
      name: cleanName,
      phone: phoneCheck.normalized,
      totalOrders: 1,
      totalSpent: newOrder.grandTotal,
      createdAt: now,
      updatedAt: now,
    });
  }

  const nextState: StoreStateSnapshot = {
    ...state,
    products: updatedProducts,
    orders: [newOrder, ...state.orders],
    coupons: updatedCoupons,
    customers: updatedCustomers,
    stockHistory: newStockHistory,
    orderHistory: [
      {
        id: `oh_${Date.now().toString(36)}`,
        orderId,
        newStatus: 'Pending',
        note: 'অর্ডার গ্রহণ করা হয়েছে (Order received)',
        actor: 'customer',
        createdAt: now,
      },
      ...state.orderHistory,
    ],
  };

  saveLocalStoreState(nextState);
  return { ok: true, order: newOrder, nextState };
}

export function applyOrderStatusTransition(
  state: StoreStateSnapshot,
  orderId: string,
  nextStatus: OrderStatus,
  actorEmail: string,
  note?: string
): StoreStateSnapshot {
  const now = new Date().toISOString();
  const targetOrder = state.orders.find((o) => o.id === orderId);
  if (!targetOrder) return state;

  const prevStatus = targetOrder.status;
  const shouldRestoreStock =
    (nextStatus === 'Cancelled' || nextStatus === 'Returned') &&
    prevStatus !== 'Cancelled' &&
    prevStatus !== 'Returned';

  const shouldDeductAgain =
    (prevStatus === 'Cancelled' || prevStatus === 'Returned') &&
    nextStatus !== 'Cancelled' &&
    nextStatus !== 'Returned';

  let updatedProducts = state.products;
  const updatedStockHistory = [...state.stockHistory];

  if (shouldRestoreStock || shouldDeductAgain) {
    const sign = shouldRestoreStock ? 1 : -1;
    updatedProducts = state.products.map((p) => {
      const item = targetOrder.items.find((i) => i.productId === p.id);
      if (!item) return p;
      const nextQty = Math.max(0, p.stockQty + sign * item.quantity);
      updatedStockHistory.unshift({
        id: `stk_${Date.now().toString(36)}_${p.id}`,
        productId: p.id,
        productName: p.nameBn,
        sku: p.sku,
        delta: sign * item.quantity,
        previousQty: p.stockQty,
        newQty: nextQty,
        reason: nextStatus === 'Returned' ? 'OrderReturned' : 'OrderCancelled',
        referenceId: targetOrder.orderNumber,
        actor: actorEmail,
        createdAt: now,
      });
      return { ...p, stockQty: nextQty, updatedAt: now };
    });
  }

  const nextOrders = state.orders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          status: nextStatus,
          paymentStatus:
            nextStatus === 'Delivered' && o.paymentMethodId === 'pm_cod'
              ? ('Paid' as PaymentVerificationStatus)
              : o.paymentStatus,
          updatedAt: now,
        }
      : o
  );

  const nextState: StoreStateSnapshot = {
    ...state,
    products: updatedProducts,
    orders: nextOrders,
    stockHistory: updatedStockHistory,
    orderHistory: [
      {
        id: `oh_${Date.now().toString(36)}`,
        orderId,
        previousStatus: prevStatus,
        newStatus: nextStatus,
        note: note || `Status changed from ${prevStatus} to ${nextStatus}`,
        actor: actorEmail,
        createdAt: now,
      },
      ...state.orderHistory,
    ],
    auditLogs: [
      {
        id: `aud_${Date.now().toString(36)}`,
        actorEmail,
        action: 'ORDER_STATUS_CHANGE',
        entityType: 'Orders',
        entityId: targetOrder.orderNumber,
        summary: `${prevStatus} -> ${nextStatus}`,
        createdAt: now,
      },
      ...state.auditLogs,
    ],
  };

  saveLocalStoreState(nextState);
  return nextState;
}

export function createVerifiedReviewLocal(
  state: StoreStateSnapshot,
  params: { orderNumber: string; phone: string; productId: string; rating: number; comment: string }
): { ok: boolean; review?: Review; nextState?: StoreStateSnapshot; error?: string } {
  const norm = normalizeBangladeshPhone(params.phone);
  if (!norm.valid) {
    return { ok: false, error: 'সঠিক মোবাইল নম্বর দিন।' };
  }
  const order = state.orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === params.orderNumber.trim().toUpperCase() &&
      o.customerPhone === norm.normalized &&
      o.status === 'Delivered' &&
      o.items.some((i) => i.productId === params.productId)
  );
  if (!order) {
    return {
      ok: false,
      error: 'শুধুমাত্র ডেলিভার্ড (Delivered) অর্ডারের ক্রেতা ভেরিফায়েড রিভিউ দিতে পারবেন।',
    };
  }
  const now = new Date().toISOString();
  const review: Review = {
    id: `rev_${Date.now().toString(36)}`,
    productId: params.productId,
    orderId: order.id,
    customerName: order.customerName,
    customerPhoneMasked: maskPhone(order.customerPhone),
    rating: Math.min(5, Math.max(1, params.rating)),
    comment: sanitizeTextInput(params.comment, 500),
    isVerifiedPurchase: true,
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  };
  const nextState: StoreStateSnapshot = {
    ...state,
    reviews: [review, ...state.reviews],
  };
  saveLocalStoreState(nextState);
  return { ok: true, review, nextState };
}

export function createSupportMessageLocal(
  state: StoreStateSnapshot,
  params: { name: string; phone: string; email?: string; subject: string; message: string }
): { ok: boolean; nextState?: StoreStateSnapshot; error?: string } {
  const norm = normalizeBangladeshPhone(params.phone);
  if (!norm.valid) return { ok: false, error: 'সঠিক মোবাইল নম্বর দিন।' };
  const msg: SupportMessage = {
    id: `msg_${Date.now().toString(36)}`,
    name: sanitizeTextInput(params.name, 100),
    phone: norm.normalized,
    email: sanitizeTextInput(params.email || '', 120),
    subject: sanitizeTextInput(params.subject, 120),
    message: sanitizeTextInput(params.message, 800),
    status: 'New',
    createdAt: new Date().toISOString(),
  };
  const nextState: StoreStateSnapshot = {
    ...state,
    supportMessages: [msg, ...state.supportMessages],
  };
  saveLocalStoreState(nextState);
  return { ok: true, nextState };
}
