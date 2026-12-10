export interface MarketingAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  utm_id?: string;
  fbclid?: string;
  fbc?: string;
  fbp?: string;
  gclid?: string;
  ttclid?: string;
  landingPath?: string;
  referrer?: string;
  inAppBrowser?: string;
  capturedAt: string;
}

const ATTRIBUTION_STORAGE_KEY = 'shbd_attribution_v1';
const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const TRACKED_QUERY_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'utm_id',
  'fbclid',
  'gclid',
  'ttclid',
] as const;

export type InAppBrowserType = 'facebook' | 'instagram' | 'messenger' | 'whatsapp' | 'other' | null;

/**
 * Detects major social in-app WebView browsers (Facebook, Instagram, Messenger, WhatsApp)
 * so sharing and clipboard actions gracefully use WebView-compatible behavior.
 */
export function detectInAppBrowser(userAgent = ''): InAppBrowserType {
  const ua = String(userAgent || '');
  if (!ua) return null;
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/Messenger|FB_IAB.*Orca/i.test(ua)) return 'messenger';
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) return 'facebook';
  if (/WhatsApp/i.test(ua)) return 'whatsapp';
  return null;
}

/**
 * Formats a Meta Click ID (`fbclid`) into the standard `_fbc` value (`fb.1.<ts>.<fbclid>`).
 */
export function formatMetaFbc(fbclid: string, timestampMs: number = Date.now()): string {
  const clean = String(fbclid || '').trim();
  if (!clean) return '';
  return `fb.1.${timestampMs}.${clean}`;
}

/**
 * Extracts UTM parameters and click IDs (`fbclid`, `gclid`, `ttclid`) from a URL search string.
 */
export function extractAttributionFromSearch(
  search: string,
  pathname = '/',
  referrer = '',
  userAgent = '',
  nowMs: number = Date.now()
): MarketingAttribution | null {
  const params = new URLSearchParams(search || '');
  const extracted: Partial<MarketingAttribution> = {};
  let hasMarketingSignal = false;

  for (const key of TRACKED_QUERY_KEYS) {
    const val = params.get(key)?.trim();
    if (val) {
      extracted[key] = val.slice(0, 200);
      hasMarketingSignal = true;
    }
  }

  if (extracted.fbclid) {
    extracted.fbc = formatMetaFbc(extracted.fbclid, nowMs);
  }

  const inApp = detectInAppBrowser(userAgent);
  const cleanRef = String(referrer || '').trim();
  const isSocialReferrer = /facebook\.com|fb\.com|instagram\.com|messenger\.com|whatsapp\.com|t\.co/i.test(
    cleanRef
  );

  if (!hasMarketingSignal && !inApp && !isSocialReferrer) {
    return null;
  }

  return {
    ...extracted,
    landingPath: pathname || '/',
    referrer: cleanRef ? cleanRef.slice(0, 300) : undefined,
    inAppBrowser: inApp || undefined,
    capturedAt: new Date(nowMs).toISOString(),
  };
}

function readCookieValue(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

/**
 * Reads persisted attribution from storage, expiring records older than 30 days.
 */
export function loadStoredAttribution(): MarketingAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY) ||
      window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarketingAttribution;
    const age = Date.now() - Date.parse(parsed.capturedAt || '');
    if (!Number.isFinite(age) || age > ATTRIBUTION_TTL_MS) {
      window.sessionStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
      window.localStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
      return null;
    }
    const fbp = readCookieValue('_fbp');
    const fbcCookie = readCookieValue('_fbc');
    return {
      ...parsed,
      fbp: fbp || parsed.fbp,
      fbc: parsed.fbc || fbcCookie,
    };
  } catch {
    return null;
  }
}

/**
 * Captures UTM / fbclid / social referrer parameters from the current browser URL
 * and merges them into session + 30-day local attribution storage.
 */
export function captureCurrentUrlAttribution(): MarketingAttribution | null {
  if (typeof window === 'undefined') return null;
  const fresh = extractAttributionFromSearch(
    window.location.search,
    window.location.pathname,
    document.referrer || '',
    navigator.userAgent || ''
  );

  const existing = loadStoredAttribution();
  if (!fresh) return existing;

  const merged: MarketingAttribution = {
    ...(existing || {}),
    ...fresh,
    fbp: readCookieValue('_fbp') || fresh.fbp || existing?.fbp,
    fbc: fresh.fbc || readCookieValue('_fbc') || existing?.fbc,
  };

  try {
    const serialized = JSON.stringify(merged);
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }
  return merged;
}

/**
 * Returns compact attribution fields suitable for attaching to Meta Pixel / GA4 events.
 */
export function getAnalyticsAttributionParams(): Record<string, string> {
  const attr = loadStoredAttribution();
  if (!attr) return {};
  const out: Record<string, string> = {};
  if (attr.utm_source) out.utm_source = attr.utm_source;
  if (attr.utm_medium) out.utm_medium = attr.utm_medium;
  if (attr.utm_campaign) out.utm_campaign = attr.utm_campaign;
  if (attr.utm_content) out.utm_content = attr.utm_content;
  if (attr.utm_term) out.utm_term = attr.utm_term;
  if (attr.fbclid) out.fbclid = attr.fbclid;
  if (attr.fbc) out.fbc = attr.fbc;
  if (attr.inAppBrowser) out.in_app_browser = attr.inAppBrowser;
  return out;
}
