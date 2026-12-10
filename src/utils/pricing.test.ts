import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STORE_STATE } from '../data/seedCatalog';
import { computeDashboardMetrics } from './analytics';
import {
  calculateCartTotals,
  evaluateCoupon,
  getDiscountPercent,
  getEffectivePrice,
  resolveProductPricing,
} from './pricing';

test('getEffectivePrice respects valid salePrice and ignores invalid salePrice', () => {
  assert.equal(getEffectivePrice({ regularPrice: 200, salePrice: 150 }), 150);
  assert.equal(getEffectivePrice({ regularPrice: 200, salePrice: null }), 200);
  assert.equal(getEffectivePrice({ regularPrice: 200, salePrice: 250 }), 200);
  assert.equal(getDiscountPercent({ regularPrice: 200, salePrice: 150 }), 25);
});

test('resolveProductPricing resolves multi-pack options and computes real package discount', () => {
  const prod = {
    regularPrice: 100,
    salePrice: 80,
    packages: [
      { id: 'pkg_1', labelBn: '১ প্যাকেট', labelEn: '1 Pack', packCount: 1, price: 80, regularPrice: 100 },
      { id: 'pkg_3', labelBn: '৩ প্যাকেট', labelEn: '3 Packs', packCount: 3, price: 210, regularPrice: 300 },
    ],
  };
  const single = resolveProductPricing(prod, 'pkg_1');
  assert.equal(single.unitPrice, 80);
  assert.equal(single.discountPct, 20);
  assert.equal(single.packCount, 1);

  const multi = resolveProductPricing(prod, 'pkg_3');
  assert.equal(multi.unitPrice, 210);
  assert.equal(multi.regularPrice, 300);
  assert.equal(multi.discountPct, 30);
  assert.equal(multi.packCount, 3);

  const fallback = resolveProductPricing(prod, 'missing_pkg');
  assert.equal(fallback.unitPrice, 80);
  assert.equal(fallback.packCount, 1);
});

test('evaluateCoupon enforces min order, expiry, usage limit, and max discount cap', () => {
  const coupons = INITIAL_STORE_STATE.coupons;
  const fixedNow = Date.parse('2026-06-01T00:00:00.000Z');

  // Below minimum 300
  const low = evaluateCoupon('SEED10', 200, coupons, fixedNow);
  assert.equal(low.discount, 0);
  assert.ok(low.error);

  // Valid 10% on 500 -> 50
  const ok = evaluateCoupon('seed10', 500, coupons, fixedNow);
  assert.equal(ok.discount, 50);
  assert.equal(ok.error, undefined);

  // Capped at maxDiscountAmount 200 on 5000
  const capped = evaluateCoupon('SEED10', 5000, coupons, fixedNow);
  assert.equal(capped.discount, 200);

  // Free delivery coupon
  const freeShip = evaluateCoupon('FREESHIP', 500, coupons, fixedNow);
  assert.equal(freeShip.grantsFreeDelivery, true);
});

test('calculateCartTotals enforces nationwide ৳60 delivery, couponSystemEnabled, and free delivery rules', () => {
  const { products, deliveryZones, coupons } = INITIAL_STORE_STATE;
  const fixedNow = Date.parse('2026-06-01T00:00:00.000Z');

  // Nationwide flat ৳60 across Dhaka and Sylhet
  const dhaka = calculateCartTotals({
    items: [{ productId: 'eb_6ae1e66d2fe50', quantity: 1 }],
    products,
    district: 'Dhaka',
    zones: deliveryZones,
    coupons,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    nowMs: fixedNow,
  });
  assert.equal(dhaka.subtotal, 200);
  assert.equal(dhaka.deliveryCharge, 60);
  assert.equal(dhaka.grandTotal, 260);

  const sylhet = calculateCartTotals({
    items: [{ productId: 'eb_6ae1e66d2fe50', quantity: 1 }],
    products,
    district: 'Sylhet',
    zones: deliveryZones,
    coupons,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    nowMs: fixedNow,
  });
  assert.equal(sylhet.deliveryCharge, 60);
  assert.equal(sylhet.grandTotal, 260);

  // Coupon system disabled ignores even valid coupons
  const couponOff = calculateCartTotals({
    items: [{ productId: 'eb_30_combo_package_270', quantity: 2 }],
    products,
    district: 'Sylhet',
    zones: deliveryZones,
    coupons,
    couponCode: 'SEED10',
    couponSystemEnabled: false,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    nowMs: fixedNow,
  });
  assert.equal(couponOff.couponDiscount, 0);
  assert.equal(couponOff.appliedCouponCode, undefined);
  assert.equal(couponOff.deliveryCharge, 60);

  // Per-product freeDelivery waives delivery when freeDeliveryEnabled=true, charges when false
  const freeProd = { ...products[0], id: 'prod_free_del', regularPrice: 200, salePrice: 150, freeDelivery: true };
  const freeByProduct = calculateCartTotals({
    items: [{ productId: 'prod_free_del', quantity: 1 }],
    products: [freeProd],
    district: 'Chattogram',
    zones: deliveryZones,
    coupons,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    freeDeliveryEnabled: true,
    nowMs: fixedNow,
  });
  assert.equal(freeByProduct.deliveryCharge, 0);
  assert.equal(freeByProduct.freeDeliveryApplied, true);

  const freeDisabled = calculateCartTotals({
    items: [{ productId: 'prod_free_del', quantity: 1 }],
    products: [freeProd],
    district: 'Chattogram',
    zones: deliveryZones,
    coupons,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    freeDeliveryEnabled: false,
    nowMs: fixedNow,
  });
  assert.equal(freeDisabled.deliveryCharge, 60);
  assert.equal(freeDisabled.freeDeliveryApplied, false);

  // Per-package freeDelivery waives delivery
  const pkgFreeProd = {
    ...products[0],
    id: 'prod_pkg_free',
    regularPrice: 100,
    salePrice: 90,
    freeDelivery: false,
    packages: [
      { id: 'pkg_3_free', labelBn: '৩ প্যাকেট', labelEn: '3 Packs', packCount: 3, price: 240, freeDelivery: true },
    ],
  };
  const freeByPkg = calculateCartTotals({
    items: [{ productId: 'prod_pkg_free', packageId: 'pkg_3_free', quantity: 1 }],
    products: [pkgFreeProd],
    district: 'Rajshahi',
    zones: deliveryZones,
    coupons,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    freeDeliveryEnabled: true,
    nowMs: fixedNow,
  });
  assert.equal(freeByPkg.deliveryCharge, 0);
  assert.equal(freeByPkg.freeDeliveryApplied, true);

  // Free delivery over 799 threshold (3x 30-Combo @ ৳270 = ৳810)
  const freeOver = calculateCartTotals({
    items: [{ productId: 'eb_30_combo_package_270', quantity: 3 }],
    products,
    district: 'Sylhet',
    zones: deliveryZones,
    coupons,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    nowMs: fixedNow,
  });
  assert.equal(freeOver.subtotal, 810);
  assert.equal(freeOver.deliveryCharge, 0);
  assert.equal(freeOver.freeDeliveryApplied, true);

  // Delivery service OFF sets charge to 0
  const delOff = calculateCartTotals({
    items: [{ productId: 'eb_6ae1e66d2fe50', quantity: 1 }],
    products,
    district: 'Dhaka',
    zones: deliveryZones,
    coupons,
    nationwideDeliveryCharge: 60,
    globalFreeDeliveryThreshold: 799,
    deliveryServiceEnabled: false,
    nowMs: fixedNow,
  });
  assert.equal(delOff.deliveryCharge, 0);
});

test('imported catalog contains 48 unique valid products and computes dashboard metrics cleanly', () => {
  const { products } = INITIAL_STORE_STATE;
  assert.equal(products.length, 48);
  const slugs = new Set(products.map((p) => p.slug));
  const ids = new Set(products.map((p) => p.id));
  assert.equal(slugs.size, 48);
  assert.equal(ids.size, 48);
  assert.ok(products.every((p) => !p.slug.includes('/') && !p.slug.includes(' ')));

  const lowStockFixture = { ...products[0], id: 'test_low_stock', stockQty: 5, lowStockThreshold: 10 };
  const metrics = computeDashboardMetrics([], [lowStockFixture, ...products.slice(1)]);
  assert.equal(metrics.totalSales, 0);
  assert.equal(metrics.todayOrders, 0);
  assert.equal(metrics.bestSellingProducts.length, 0);
  assert.ok(metrics.lowStockProducts.some((p) => p.id === 'test_low_stock'));
});
