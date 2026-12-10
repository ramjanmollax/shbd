import type { Product } from '../types/ecommerce';

const DEFAULT_PUBLIC_SITE_URL = 'https://shbdshop.com';

/**
 * Converts a product title or custom slug string into a clean, permanent,
 * lowercase ASCII kebab-case URL slug suitable for SEO and social links.
 */
export function slugifyProductName(input: string, fallback = 'seed-product'): string {
  const cleaned = String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '');

  if (cleaned) return cleaned;

  const fallbackClean = String(fallback || 'seed-product')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return fallbackClean || 'seed-product';
}

/**
 * Safely decodes and normalizes an incoming URL path segment after `/product/`.
 */
export function normalizeProductSlugParam(rawSlug: string): string {
  const withoutQuery = String(rawSlug || '').split('?')[0].split('#')[0];
  const trimmed = withoutQuery.replace(/^\/+|\/+$/g, '');
  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    decoded = trimmed;
  }
  return decoded.trim().toLowerCase();
}

/**
 * Guarantees a slug is unique across all products' active slugs AND historical
 * redirect slugs (`previousSlugs`) so no link collision or ambiguous redirect occurs.
 */
export function ensureUniqueProductSlug(
  desiredSlug: string,
  existingProducts: Product[],
  excludeProductId?: string
): string {
  const base = slugifyProductName(desiredSlug);
  const taken = new Set<string>();

  for (const prod of existingProducts) {
    if (excludeProductId && prod.id === excludeProductId) continue;
    if (prod.slug) taken.add(prod.slug.trim().toLowerCase());
    if (Array.isArray(prod.previousSlugs)) {
      for (const oldSlug of prod.previousSlugs) {
        if (oldSlug) taken.add(oldSlug.trim().toLowerCase());
      }
    }
  }

  if (!taken.has(base)) return base;

  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

/**
 * Records an old slug into `previousSlugs` whenever a product's slug changes,
 * keeping entries normalized, unique, and free of redirect loops.
 */
export function mergePreviousSlugs(
  oldSlug: string,
  newSlug: string,
  existingPreviousSlugs?: string[]
): string[] {
  const normalizedOld = normalizeProductSlugParam(oldSlug);
  const normalizedNew = normalizeProductSlugParam(newSlug);
  const set = new Set<string>();

  for (const prev of existingPreviousSlugs || []) {
    const clean = normalizeProductSlugParam(prev);
    if (clean && clean !== normalizedNew) {
      set.add(clean);
    }
  }

  if (normalizedOld && normalizedOld !== normalizedNew) {
    set.add(normalizedOld);
  }

  return Array.from(set);
}

export interface ProductRouteResolution {
  product: Product | null;
  isRedirect: boolean;
  canonicalSlug?: string;
}

/**
 * Resolves a `/product/<slug>` route against active products:
 * 1. Exact active slug match (flags `isRedirect` if incoming case/trailing slash differs)
 * 2. Historical `previousSlugs` match -> triggers automatic redirect to `product.slug`
 * 3. Returns `product: null` for archived/hidden/unknown slugs
 */
export function resolveProductRoute(
  rawSlug: string,
  products: Product[]
): ProductRouteResolution {
  const rawTrimmed = String(rawSlug || '').split('?')[0].split('#')[0];
  const normalized = normalizeProductSlugParam(rawSlug);
  if (!normalized) {
    return { product: null, isRedirect: false };
  }

  const eligible = products.filter((p) => !p.isArchived && p.isVisible);

  const exactMatch = eligible.find((p) => p.slug.trim().toLowerCase() === normalized);
  if (exactMatch) {
    const needsCanonicalFormat = rawTrimmed !== exactMatch.slug;
    return {
      product: exactMatch,
      isRedirect: needsCanonicalFormat,
      canonicalSlug: exactMatch.slug,
    };
  }

  const historicalMatch = eligible.find((p) =>
    (p.previousSlugs || []).some((old) => old.trim().toLowerCase() === normalized)
  );
  if (historicalMatch) {
    return {
      product: historicalMatch,
      isRedirect: true,
      canonicalSlug: historicalMatch.slug,
    };
  }

  return { product: null, isRedirect: false };
}

/**
 * Returns the public storefront origin for generating shareable/canonical links.
 * When called from the dedicated `admin.*` subdomain, always points to the public storefront domain.
 */
export function getStorefrontBaseUrl(envSiteUrl?: string, runtimeOrigin?: string): string {
  const configured = (envSiteUrl || '').trim().replace(/\/+$/, '');
  const origin = (runtimeOrigin || '').trim().replace(/\/+$/, '');

  if (origin) {
    try {
      const host = new URL(origin).hostname.toLowerCase();
      if (host.startsWith('admin.')) {
        return configured || DEFAULT_PUBLIC_SITE_URL;
      }
      if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app')) {
        return origin;
      }
      return configured || origin;
    } catch {
      // Fallback below
    }
  }

  return configured || DEFAULT_PUBLIC_SITE_URL;
}

/**
 * Builds a clean canonical URL for a product (no tracking query params).
 */
export function buildCanonicalProductUrl(
  slug: string,
  siteUrl?: string,
  runtimeOrigin?: string
): string {
  const base = getStorefrontBaseUrl(siteUrl, runtimeOrigin);
  const cleanSlug = normalizeProductSlugParam(slug);
  return `${base}/product/${cleanSlug}`;
}

/**
 * Preserves any query string (e.g. UTM parameters, fbclid) when redirecting
 * an old or non-canonical product URL to its canonical slug.
 */
export function buildRedirectPathWithQuery(canonicalSlug: string, search = ''): string {
  const cleanSearch = search && !search.startsWith('?') ? `?${search}` : search;
  return `/product/${canonicalSlug}${cleanSearch}`;
}

/**
 * Copies text safely in both modern browsers and social in-app WebViews
 * (Facebook, Instagram, Messenger, WhatsApp) where navigator.clipboard may reject.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback to textarea selection below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
