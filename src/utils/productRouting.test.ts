import assert from 'node:assert/strict';
import test from 'node:test';
import type { Product } from '../types/ecommerce';
import {
  buildCanonicalProductUrl,
  buildRedirectPathWithQuery,
  ensureUniqueProductSlug,
  getStorefrontBaseUrl,
  mergePreviousSlugs,
  normalizeProductSlugParam,
  resolveProductRoute,
  slugifyProductName,
} from './productRouting';

function makeProduct(overrides: Partial<Product>): Product {
  return {
    id: 'prod_1',
    sku: 'SHBD-01',
    slug: 'black-watermelon',
    nameBn: 'কালো তরমুজ বীজ',
    nameEn: 'Black Watermelon Seeds',
    categoryId: 'cat_fruit',
    regularPrice: 300,
    salePrice: 200,
    stockQty: 20,
    reservedQty: 0,
    lowStockThreshold: 5,
    images: ['https://example.com/a.webp'],
    descriptionBn: 'বিবরণ',
    descriptionEn: 'Description',
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    isSeasonal: false,
    isVisible: true,
    isArchived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('slugifyProductName generates clean lowercase SEO slugs with safe fallback', () => {
  assert.equal(slugifyProductName('Black Watermelon (Hybrid) #01!'), 'black-watermelon-hybrid-01');
  assert.equal(slugifyProductName('25 Seed Combo — Rooftop Pack'), '25-seed-combo-rooftop-pack');
  assert.equal(slugifyProductName('   ', 'SHBD-909'), 'shbd-909');
  assert.equal(slugifyProductName('কালো তরমুজ', 'prod-watermelon'), 'prod-watermelon');
});

test('ensureUniqueProductSlug prevents collisions across active slugs and previousSlugs', () => {
  const products = [
    makeProduct({ id: 'p1', slug: 'strawberry', previousSlugs: ['red-strawberry'] }),
    makeProduct({ id: 'p2', slug: 'strawberry-2' }),
  ];

  assert.equal(ensureUniqueProductSlug('strawberry', products), 'strawberry-3');
  assert.equal(ensureUniqueProductSlug('red-strawberry', products), 'red-strawberry-2');
  assert.equal(ensureUniqueProductSlug('strawberry', products, 'p1'), 'strawberry');
  assert.equal(ensureUniqueProductSlug('black-watermelon', products), 'black-watermelon');
});

test('mergePreviousSlugs records old slugs and avoids redirect loops', () => {
  const firstChange = mergePreviousSlugs('old-melon', 'black-watermelon', []);
  assert.deepEqual(firstChange, ['old-melon']);

  const secondChange = mergePreviousSlugs('black-watermelon', 'black-prince-watermelon', firstChange);
  assert.deepEqual(secondChange, ['old-melon', 'black-watermelon']);

  // Reverting back to old-melon must remove old-melon from previousSlugs to prevent loops
  const reverted = mergePreviousSlugs('black-prince-watermelon', 'old-melon', secondChange);
  assert.deepEqual(reverted, ['black-watermelon', 'black-prince-watermelon']);
});

test('resolveProductRoute matches active slugs, normalizes format, redirects old slugs, and rejects archived/missing', () => {
  const products = [
    makeProduct({
      id: 'p1',
      slug: 'black-watermelon',
      previousSlugs: ['foreign-watermelon-seeds-black-01'],
    }),
    makeProduct({
      id: 'p2',
      slug: 'archived-seed',
      isArchived: true,
    }),
  ];

  const exact = resolveProductRoute('black-watermelon', products);
  assert.equal(exact.product?.id, 'p1');
  assert.equal(exact.isRedirect, false);

  const upperTrailing = resolveProductRoute('Black-Watermelon/', products);
  assert.equal(upperTrailing.product?.id, 'p1');
  assert.equal(upperTrailing.isRedirect, true);
  assert.equal(upperTrailing.canonicalSlug, 'black-watermelon');

  const oldSlug = resolveProductRoute('foreign-watermelon-seeds-black-01', products);
  assert.equal(oldSlug.product?.id, 'p1');
  assert.equal(oldSlug.isRedirect, true);
  assert.equal(oldSlug.canonicalSlug, 'black-watermelon');

  const archived = resolveProductRoute('archived-seed', products);
  assert.equal(archived.product, null);

  const missing = resolveProductRoute('does-not-exist', products);
  assert.equal(missing.product, null);
});

test('canonical URL and redirect helpers preserve query strings and map admin subdomain to storefront domain', () => {
  assert.equal(
    getStorefrontBaseUrl('https://shbdshop.com', 'https://admin.shbdshop.com'),
    'https://shbdshop.com'
  );
  assert.equal(
    getStorefrontBaseUrl('https://shbdshop.com', 'http://localhost:3000'),
    'http://localhost:3000'
  );
  assert.equal(
    buildCanonicalProductUrl('black-watermelon', 'https://shbdshop.com', 'https://admin.shbdshop.com'),
    'https://shbdshop.com/product/black-watermelon'
  );
  assert.equal(
    normalizeProductSlugParam('/Black-Watermelon/?utm_source=fb'),
    'black-watermelon'
  );
  assert.equal(
    buildRedirectPathWithQuery('black-watermelon', '?utm_source=facebook&fbclid=abc123'),
    '/product/black-watermelon?utm_source=facebook&fbclid=abc123'
  );
});
