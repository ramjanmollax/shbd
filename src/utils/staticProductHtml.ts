import type { Product } from '../types/ecommerce';
import { buildProductJsonLd, resolveAbsoluteAssetUrl } from './seo';

export interface RenderStaticProductHtmlParams {
  templateHtml: string;
  product: Product;
  siteUrl: string;
  brandName: string;
  fallbackImage?: string;
  categoryName?: string;
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonForScript(payload: unknown): string {
  return JSON.stringify(payload).replace(/<\/script/gi, '<\\/script');
}

function upsertHeadTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace(/<\/head>/i, `  ${replacement}\n</head>`);
}

export function renderStaticProductHtml(params: RenderStaticProductHtmlParams): string {
  const { templateHtml, product, siteUrl, brandName, fallbackImage, categoryName } = params;
  const cleanBase = siteUrl.replace(/\/+$/, '');
  const cleanSlug = encodeURIComponent(String(product.slug || '').trim());
  const canonicalUrl = `${cleanBase}/product/${cleanSlug}`;

  const rawTitle =
    (product.seoTitle || '').trim() ||
    `${product.nameBn || product.nameEn} | ${brandName}`;
  const rawDescription = String(
    product.seoDescription || product.descriptionBn || product.descriptionEn || rawTitle
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 165);

  const effectivePrice =
    typeof product.salePrice === 'number' && product.salePrice > 0
      ? product.salePrice
      : product.regularPrice;
  const availableStock = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
  const inStock = availableStock > 0;
  const ogImage = resolveAbsoluteAssetUrl(product.images?.[0] || fallbackImage, cleanBase);

  const safeTitle = escapeHtml(rawTitle);
  const safeDesc = escapeHtml(rawDescription);
  const safeCanonical = escapeHtml(canonicalUrl);
  const safeBrand = escapeHtml(brandName);
  const safeImage = escapeHtml(ogImage);
  const safeImageAlt = escapeHtml(product.nameBn || product.nameEn || brandName);

  let html = templateHtml;

  html = upsertHeadTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = upsertHeadTag(
    html,
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:type["'][^>]*>/i,
    `<meta property="og:type" content="product" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:site_name["'][^>]*>/i,
    `<meta property="og:site_name" content="${safeBrand}" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']twitter:card["'][^>]*>/i,
    `<meta name="twitter:card" content="summary_large_image" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  if (safeImage) {
    html = upsertHeadTag(
      html,
      /<meta\s+property=["']og:image["'][^>]*>/i,
      `<meta property="og:image" content="${safeImage}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+property=["']og:image:alt["'][^>]*>/i,
      `<meta property="og:image:alt" content="${safeImageAlt}" />`
    );
    html = upsertHeadTag(
      html,
      /<meta\s+name=["']twitter:image["'][^>]*>/i,
      `<meta name="twitter:image" content="${safeImage}" />`
    );
  }

  html = upsertHeadTag(
    html,
    /<meta\s+property=["']product:price:amount["'][^>]*>/i,
    `<meta property="product:price:amount" content="${escapeHtml(String(effectivePrice))}" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']product:price:currency["'][^>]*>/i,
    `<meta property="product:price:currency" content="BDT" />`
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']product:availability["'][^>]*>/i,
    `<meta property="product:availability" content="${inStock ? 'in stock' : 'out of stock'}" />`
  );

  const jsonLd = buildProductJsonLd({
    canonicalUrl,
    description: rawDescription,
    product: {
      name: product.nameBn || product.nameEn,
      sku: product.sku,
      price: effectivePrice,
      currency: 'BDT',
      inStock,
      image: ogImage || undefined,
      brand: brandName,
      category: categoryName,
    },
  });

  const jsonLdTag = `<script id="shbd-product-jsonld" type="application/ld+json">${escapeJsonForScript(jsonLd)}</script>`;
  html = upsertHeadTag(
    html,
    /<script\s+id=["']shbd-product-jsonld["'][^>]*>[\s\S]*?<\/script>/i,
    jsonLdTag
  );

  return html;
}
