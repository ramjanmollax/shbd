import type { Category, Product } from '../types/ecommerce';
import { getStorefrontBaseUrl } from './productRouting';

const PRODUCT_JSONLD_ID = 'shbd-product-jsonld';

export interface ProductSeoSchemaInput {
  name: string;
  sku: string;
  price: number;
  currency?: string;
  inStock: boolean;
  image?: string;
  brand?: string;
  category?: string;
  ratingValue?: number;
  reviewCount?: number;
}

export function resolveAbsoluteAssetUrl(url: string | undefined, baseUrl: string): string {
  const clean = String(url || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:')) return clean;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = clean.startsWith('/') ? clean : `/${clean}`;
  return `${cleanBase}${cleanPath}`;
}

export function buildProductJsonLd(params: {
  canonicalUrl: string;
  description: string;
  product: ProductSeoSchemaInput;
}): Record<string, unknown> {
  const { canonicalUrl, description, product } = params;
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description,
    url: canonicalUrl,
    brand: {
      '@type': 'Brand',
      name: product.brand || 'Seed Haven Bd',
    },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: product.currency || 'BDT',
      price: String(product.price),
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  if (product.image) {
    schema.image = [product.image];
  }
  if (product.category) {
    schema.category = product.category;
  }
  if (product.ratingValue && product.reviewCount && product.reviewCount > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(product.ratingValue.toFixed(1)),
      reviewCount: product.reviewCount,
    };
  }
  return schema;
}

export function updateDocumentSeo(params: {
  title: string;
  description: string;
  canonicalPath: string;
  siteName?: string;
  logoUrl?: string;
  faviconUrl?: string;
  noIndex?: boolean;
  ogType?: 'website' | 'product';
  ogImage?: string;
  ogImageAlt?: string;
  productSchema?: ProductSeoSchemaInput;
}) {
  if (typeof document === 'undefined') return;
  document.title = params.title;

  const setMeta = (selector: string, attrName: string, attrValue: string, content: string) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  const removeMeta = (selector: string) => {
    const el = document.querySelector(selector);
    if (el) el.remove();
  };

  const envSiteUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_SITE_URL as string | undefined)
      : undefined;
  const baseUrl = getStorefrontBaseUrl(
    envSiteUrl,
    typeof window !== 'undefined' ? window.location.origin : ''
  );
  const cleanCanonicalPath = (params.canonicalPath || '/').split('?')[0].split('#')[0] || '/';
  const normalizedPath = cleanCanonicalPath.startsWith('/')
    ? cleanCanonicalPath
    : `/${cleanCanonicalPath}`;
  const canonicalUrl = `${baseUrl}${normalizedPath === '/' ? '/' : normalizedPath}`;

  const cleanDescription = String(params.description || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 165);

  const resolvedOgImage = resolveAbsoluteAssetUrl(params.ogImage || params.logoUrl, baseUrl);
  const ogType = params.ogType || 'website';

  setMeta('meta[name="description"]', 'name', 'description', cleanDescription);
  setMeta('meta[property="og:type"]', 'property', 'og:type', ogType);
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMeta('meta[property="og:title"]', 'property', 'og:title', params.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', cleanDescription);
  setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', params.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', cleanDescription);

  if (resolvedOgImage) {
    setMeta('meta[property="og:image"]', 'property', 'og:image', resolvedOgImage);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', resolvedOgImage);
    if (params.ogImageAlt) {
      setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', params.ogImageAlt);
    }
  }

  if (params.siteName) {
    setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', params.siteName);
    setMeta('meta[name="apple-mobile-web-app-title"]', 'name', 'apple-mobile-web-app-title', params.siteName);
  }

  const activeIcon = params.faviconUrl || params.logoUrl;
  if (activeIcon) {
    const iconLink = document.querySelector('link[rel="icon"]');
    if (iconLink) {
      iconLink.setAttribute('href', activeIcon);
      if (activeIcon.endsWith('.svg')) iconLink.setAttribute('type', 'image/svg+xml');
      else if (activeIcon.endsWith('.png') || activeIcon.startsWith('data:image/png'))
        iconLink.setAttribute('type', 'image/png');
      else if (activeIcon.startsWith('data:image/webp') || activeIcon.endsWith('.webp'))
        iconLink.setAttribute('type', 'image/webp');
      else iconLink.setAttribute('type', 'image/jpeg');
    }
    const appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
    if (appleIcon) appleIcon.setAttribute('href', activeIcon);
  }

  if (params.siteName || params.logoUrl) {
    const orgScripts = document.querySelectorAll(
      `script[type="application/ld+json"]:not(#${PRODUCT_JSONLD_ID})`
    );
    orgScripts.forEach((ldJsonEl) => {
      if (!ldJsonEl.textContent) return;
      try {
        const parsed = JSON.parse(ldJsonEl.textContent) as Record<string, unknown>;
        if (parsed['@type'] === 'Organization') {
          if (params.siteName) parsed.name = params.siteName;
          if (params.logoUrl) {
            parsed.logo = resolveAbsoluteAssetUrl(params.logoUrl, baseUrl);
          }
          ldJsonEl.textContent = JSON.stringify(parsed);
        }
      } catch {
        // Ignore malformed JSON-LD
      }
    });
  }

  if (params.productSchema) {
    const ps = params.productSchema;
    const currency = ps.currency || 'BDT';
    setMeta('meta[property="product:price:amount"]', 'property', 'product:price:amount', String(ps.price));
    setMeta('meta[property="product:price:currency"]', 'property', 'product:price:currency', currency);
    setMeta(
      'meta[property="product:availability"]',
      'property',
      'product:availability',
      ps.inStock ? 'in stock' : 'out of stock'
    );

    const jsonLdPayload = buildProductJsonLd({
      canonicalUrl,
      description: cleanDescription,
      product: {
        ...ps,
        image: resolveAbsoluteAssetUrl(ps.image || params.ogImage, baseUrl),
      },
    });

    let scriptEl = document.getElementById(PRODUCT_JSONLD_ID) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = PRODUCT_JSONLD_ID;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(jsonLdPayload);
  } else {
    removeMeta('meta[property="product:price:amount"]');
    removeMeta('meta[property="product:price:currency"]');
    removeMeta('meta[property="product:availability"]');
    const existingScript = document.getElementById(PRODUCT_JSONLD_ID);
    if (existingScript) existingScript.remove();
  }

  setMeta(
    'meta[name="robots"]',
    'name',
    'robots',
    params.noIndex ? 'noindex, nofollow' : 'index, follow'
  );

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);
}

export function generateDynamicSitemapXml(
  siteUrl: string,
  categories: Category[],
  products: Product[]
): string {
  const base = siteUrl.replace(/\/$/, '');
  const urls: string[] = [
    `${base}/`,
    `${base}/catalog`,
    `${base}/guides`,
    `${base}/track-order`,
    `${base}/contact`,
  ];
  categories
    .filter((c) => c.isVisible)
    .forEach((c) => urls.push(`${base}/category/${c.slug}`));
  products
    .filter((p) => p.isVisible && !p.isArchived)
    .forEach((p) => urls.push(`${base}/product/${p.slug}`));

  const entries = urls
    .map(
      (loc) => `  <url>
    <loc>${loc}</loc>
    <changefreq>weekly</changefreq>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>`;
}
