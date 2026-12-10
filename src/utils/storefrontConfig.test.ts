import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STORE_STATE } from '../data/seedCatalog';
import {
  buildProductTimelineRows,
  clampAppearanceConfig,
  DEFAULT_STOREFRONT_CONFIG,
  formatStepNumber,
  hasAdminPermission,
  isWithinSchedule,
  mergeStorefrontConfig,
} from './storefrontConfig';

test('DEFAULT_STOREFRONT_CONFIG enforces Master Update defaults', () => {
  assert.equal(DEFAULT_STOREFRONT_CONFIG.productDetails.showRelatedProducts, false);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.productDetails.showTrustBadges, false);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.checkout.couponSystemEnabled, false);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.checkout.nationwideDeliveryCharge, 60);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.productListing.showInPageSearch, false);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.productListing.showProductCount, false);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.productCard.showCategoryName, false);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.productCard.showStockLabel, false);
  assert.equal(DEFAULT_STOREFRONT_CONFIG.productCard.showDuplicateDiscountBadge, false);
  assert.deepEqual(DEFAULT_STOREFRONT_CONFIG.popularCategories.categoryIds, [
    'cat_veg',
    'cat_fruit',
    'cat_flower',
    'cat_combo',
  ]);
  // Default payment methods: only COD enabled
  const enabledPm = INITIAL_STORE_STATE.paymentMethods.filter((m) => m.isEnabled);
  assert.equal(enabledPm.length, 1);
  assert.equal(enabledPm[0].code, 'cod');
});

test('clampAppearanceConfig sanitizes invalid hex colors and clamps font/heading scales', () => {
  const clamped = clampAppearanceConfig({
    primaryColor: 'javascript:alert(1)',
    secondaryColor: '#123456',
    fontScale: 9.5,
    headingScale: 0.2,
    borderRadius: 'invalid' as 'md',
  });
  assert.equal(clamped.primaryColor, DEFAULT_STOREFRONT_CONFIG.appearance.primaryColor);
  assert.equal(clamped.secondaryColor, '#123456');
  assert.equal(clamped.fontScale, 1.15);
  assert.equal(clamped.headingScale, 0.9);
  assert.equal(clamped.borderRadius, DEFAULT_STOREFRONT_CONFIG.appearance.borderRadius);
});

test('mergeStorefrontConfig clamps nationwide delivery charge and caps popularCategories to 4', () => {
  const merged = mergeStorefrontConfig({
    checkout: {
      ...DEFAULT_STOREFRONT_CONFIG.checkout,
      nationwideDeliveryCharge: -50,
    },
    popularCategories: {
      ...DEFAULT_STOREFRONT_CONFIG.popularCategories,
      categoryIds: ['a', 'b', 'c', 'd', 'e', 'f'],
    },
  });
  assert.equal(merged.checkout.nationwideDeliveryCharge, 0);
  assert.deepEqual(merged.popularCategories.categoryIds, ['a', 'b', 'c', 'd']);
});

test('buildProductTimelineRows prefers admin custom rows and falls back to real product fields only', () => {
  const baseProd = INITIAL_STORE_STATE.products[0];
  const customProd = {
    ...baseProd,
    infoTabs: {
      details: {
        rows: [
          {
            id: 'r2',
            titleBn: 'দ্বিতীয় ধাপ',
            titleEn: 'Second Step',
            descriptionBn: 'দ্বিতীয় বিবরণ',
            descriptionEn: 'Second desc',
            sortOrder: 2,
            isVisible: true,
          },
          {
            id: 'r1',
            titleBn: 'প্রথম ধাপ',
            titleEn: 'First Step',
            descriptionBn: 'প্রথম বিবরণ',
            descriptionEn: 'First desc',
            sortOrder: 1,
            isVisible: true,
          },
          {
            id: 'r_hidden',
            titleBn: 'লুকানো',
            titleEn: 'Hidden',
            descriptionBn: 'লুকানো বিবরণ',
            descriptionEn: 'Hidden desc',
            sortOrder: 3,
            isVisible: false,
          },
        ],
      },
    },
  };

  const customRows = buildProductTimelineRows(customProd, 'details', 'bn');
  assert.equal(customRows.length, 2);
  assert.equal(customRows[0].title, 'প্রথম ধাপ');
  assert.equal(customRows[1].title, 'দ্বিতীয় ধাপ');

  // Empty product produces zero fake filler for growing tab
  const bareProd = {
    ...baseProd,
    infoTabs: undefined,
    growingInstructionsBn: '',
    growingInstructionsEn: '',
    germinationRate: '',
    germinationDays: '',
    plantingSeasonBn: '',
    plantingSeasonEn: '',
    growingLocationBn: '',
    growingLocationEn: '',
  };
  assert.equal(buildProductTimelineRows(bareProd, 'growing', 'bn').length, 0);
});

test('formatStepNumber, isWithinSchedule, and RBAC hasAdminPermission behave accurately', () => {
  assert.equal(formatStepNumber(1, 'bn'), '১');
  assert.equal(formatStepNumber(12, 'bn'), '১২');
  assert.equal(formatStepNumber(3, 'en'), '3');

  const now = Date.parse('2026-06-15T12:00:00.000Z');
  assert.equal(isWithinSchedule('2026-06-01T00:00:00Z', '2026-06-30T23:59:59Z', now), true);
  assert.equal(isWithinSchedule('2026-07-01T00:00:00Z', '', now), false);
  assert.equal(isWithinSchedule('', '2026-06-01T00:00:00Z', now), false);

  assert.equal(hasAdminPermission('owner', 'security'), true);
  assert.equal(hasAdminPermission('super_admin', 'backup'), true);
  assert.equal(hasAdminPermission('order_manager', 'orders'), true);
  assert.equal(hasAdminPermission('order_manager', 'security'), false);
  assert.equal(hasAdminPermission('product_manager', 'products'), true);
  assert.equal(hasAdminPermission('product_manager', 'orders'), false);
  assert.equal(hasAdminPermission('content_manager', 'appearance'), true);
  assert.equal(hasAdminPermission('content_manager', 'backup'), false);
});
