import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STORE_STATE } from '../data/seedCatalog';
import {
  normalizeGasCategory,
  normalizeGasDeliveryZone,
  normalizeGasOrder,
  normalizeGasProduct,
  normalizeGasSettings,
  normalizeGasSnapshot,
  serializeCategoryForGas,
  serializeDeliveryZoneForGas,
  serializeProductForGas,
  serializeSettingsForGas,
} from './gasMapper';

test('normalizeGasProduct parses JSON array columns, booleans, and nullable numbers from Sheets', () => {
  const rawRow = {
    _rowIndex: 2,
    id: 'prod_1',
    sku: 'SHBD-01',
    slug: 'white-bitter-gourd',
    nameBn: 'সাদা করলা বীজ',
    nameEn: 'White Bitter Gourd',
    categoryId: 'cat_veg',
    regularPrice: '200',
    salePrice: '180',
    stockQty: '15',
    reservedQty: '0',
    lowStockThreshold: '5',
    imagesJson: '["https://cdn.example.com/a.jpg","https://cdn.example.com/b.jpg"]',
    imagePublicIdsJson: '["a_id"]',
    descriptionBn: 'দেশি করলা',
    descriptionEn: 'Local gourd',
    deliveryChargeOverride: '',
    isFeatured: 'true',
    isBestSeller: false,
    isNewArrival: 'false',
    isSeasonal: 'TRUE',
    isVisible: 'true',
    isArchived: 'false',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };

  const product = normalizeGasProduct(rawRow);
  assert.deepEqual(product.images, ['https://cdn.example.com/a.jpg', 'https://cdn.example.com/b.jpg']);
  assert.deepEqual(product.imagePublicIds, ['a_id']);
  assert.equal(product.regularPrice, 200);
  assert.equal(product.salePrice, 180);
  assert.equal(product.stockQty, 15);
  assert.equal(product.deliveryChargeOverride, null);
  assert.equal(product.isFeatured, true);
  assert.equal(product.isBestSeller, false);
  assert.equal(product.isNewArrival, false);
  assert.equal(product.isSeasonal, true);

  const serialized = serializeProductForGas(product);
  assert.equal(
    serialized.imagesJson,
    '["https://cdn.example.com/a.jpg","https://cdn.example.com/b.jpg"]'
  );
  assert.equal(serialized.deliveryChargeOverride, '');

  const withPackages = normalizeGasProduct({
    ...rawRow,
    previousSlugsJson: '["old-bitter-gourd","Old-White-Gourd"]',
    highlightsBnJson: '["উচ্চ ফলন","সহজ চাষ"]',
    packagesJson: '[{"id":"p1","labelBn":"১ প্যাকেট","labelEn":"1 Pack","packCount":1,"price":80,"regularPrice":100}]',
    seedVarietyBn: 'উচ্চ ফলনশীল',
    harvestTimeBn: '৬০-৭০ দিন',
  });
  assert.deepEqual(withPackages.previousSlugs, ['old-bitter-gourd', 'old-white-gourd']);
  assert.deepEqual(withPackages.highlightsBn, ['উচ্চ ফলন', 'সহজ চাষ']);
  assert.equal(withPackages.packages?.length, 1);
  assert.equal(withPackages.packages?.[0].price, 80);
  assert.equal(withPackages.seedVarietyBn, 'উচ্চ ফলনশীল');
  assert.equal(withPackages.harvestTimeBn, '৬০-৭০ দিন');
  assert.ok(String(serializeProductForGas(withPackages).packagesJson).includes('"price":80'));
  assert.equal(
    serializeProductForGas(withPackages).previousSlugsJson,
    '["old-bitter-gourd","old-white-gourd"]'
  );
});

test('normalizeGasCategory and normalizeGasDeliveryZone round-trip JSON columns cleanly', () => {
  const cat = normalizeGasCategory({
    id: 'cat_veg',
    slug: 'vegetable-seeds',
    nameBn: 'সবজির বীজ',
    nameEn: 'Vegetable Seeds',
    descriptionBn: '',
    descriptionEn: '',
    image: 'https://cdn.example.com/cat.jpg',
    subcategoriesJson: '[{"bn":"শীতকালীন","en":"Winter"}]',
    sortOrder: '2',
    isVisible: 'true',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
  assert.equal(cat.sortOrder, 2);
  assert.equal(cat.subcategories?.[0]?.en, 'Winter');
  assert.equal(serializeCategoryForGas(cat).subcategoriesJson, '[{"bn":"শীতকালীন","en":"Winter"}]');

  const zone = normalizeGasDeliveryZone({
    id: 'zone_dhaka',
    nameBn: 'ঢাকা',
    nameEn: 'Dhaka',
    districtsJson: '["Dhaka","Gazipur"]',
    charge: '60',
    freeDeliveryMinOrder: '799',
    isActive: 'true',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
  assert.deepEqual(zone.districts, ['Dhaka', 'Gazipur']);
  assert.equal(zone.charge, 60);
  assert.equal(zone.freeDeliveryMinOrder, 799);
  assert.equal(serializeDeliveryZoneForGas(zone).districtsJson, '["Dhaka","Gazipur"]');
});

test('normalizeGasOrder joins separate OrderItems rows from GAS bootstrap', () => {
  const order = normalizeGasOrder(
    {
      id: 'ord_100',
      orderNumber: 'SHBD-261207-1234',
      customerName: 'Rahim',
      customerPhone: '01711111111',
      district: 'Dhaka',
      upazila: 'Mirpur',
      addressDetail: 'House 10',
      deliveryZoneId: 'zone_dhaka',
      deliveryOptionLabel: 'ঢাকা',
      paymentMethodId: 'pm_cod',
      paymentMethodName: 'Cash on Delivery',
      paymentStatus: 'Unverified',
      status: 'Pending',
      subtotal: '200',
      discountAmount: '0',
      deliveryCharge: '60',
      grandTotal: '260',
      isDuplicateSuspect: 'false',
      createdAt: '2026-12-07T01:00:00.000Z',
      updatedAt: '2026-12-07T01:00:00.000Z',
    },
    [
      {
        id: 'oi_1',
        orderId: 'ord_100',
        productId: 'p1',
        sku: 'SKU-1',
        nameBn: 'করলা',
        nameEn: 'Bitter Gourd',
        unitPrice: 200,
        quantity: 1,
        lineTotal: 200,
      },
      {
        id: 'oi_other',
        orderId: 'ord_999',
        productId: 'p2',
        sku: 'SKU-2',
        nameBn: 'টমেটো',
        nameEn: 'Tomato',
        unitPrice: 100,
        quantity: 1,
        lineTotal: 100,
      },
    ]
  );

  assert.equal(order.grandTotal, 260);
  assert.equal(order.items.length, 1);
  assert.equal(order.items[0].sku, 'SKU-1');
});

test('normalizeGasSettings coerces primitives and strips secrets while preserving gasApiUrl', () => {
  const base = { ...INITIAL_STORE_STATE.settings, gasApiUrl: 'https://script.google.com/macros/s/demo/exec' };
  const normalized = normalizeGasSettings(
    {
      brandNameEn: 'Seed Haven Bd',
      announcementEnabled: 'false',
      freeDeliveryThreshold: '999',
      footerShowTrust: 'false',
      telegramUrl: 'https://t.me/seedhavenbd',
      footerQuickLinks: '[{"id":"f1","labelBn":"যোগাযোগ","labelEn":"Contact","path":"/contact","isVisible":true}]',
      cloudinaryApiSecret: 'SHOULD_BE_STRIPPED',
      gasApiUrl: '',
    },
    base
  );

  assert.equal(normalized.announcementEnabled, false);
  assert.equal(normalized.freeDeliveryThreshold, 999);
  assert.equal(normalized.footerShowTrust, false);
  assert.equal(normalized.telegramUrl, 'https://t.me/seedhavenbd');
  assert.equal(normalized.footerQuickLinks?.length, 1);
  assert.equal(normalized.gasApiUrl, 'https://script.google.com/macros/s/demo/exec');
  assert.equal((normalized as unknown as Record<string, unknown>).cloudinaryApiSecret, undefined);

  const serializedSettings = serializeSettingsForGas(normalized);
  assert.equal(typeof serializedSettings.footerQuickLinks, 'string');
});

test('normalizeGasSnapshot attaches OrderItems and sorts orders newest-first in adminBootstrap', () => {
  const partial = normalizeGasSnapshot(
    {
      orders: [
        {
          id: 'ord_old',
          orderNumber: 'SHBD-261206-0001',
          customerName: 'Older',
          customerPhone: '01700000001',
          grandTotal: '300',
          createdAt: '2026-12-06T10:00:00.000Z',
        },
        {
          id: 'ord_new',
          orderNumber: 'SHBD-261207-0002',
          customerName: 'Newer',
          customerPhone: '01700000002',
          grandTotal: '500',
          createdAt: '2026-12-07T10:00:00.000Z',
        },
      ],
      orderItems: [
        { id: 'oi_n1', orderId: 'ord_new', productId: 'p1', sku: 'S1', nameBn: 'ক', nameEn: 'A', unitPrice: '250', quantity: '2', lineTotal: '500' },
      ],
    },
    INITIAL_STORE_STATE,
    true
  );

  assert.equal(partial.orders?.length, 2);
  assert.equal(partial.orders?.[0].id, 'ord_new');
  assert.equal(partial.orders?.[0].items.length, 1);
  assert.equal(partial.orders?.[0].items[0].lineTotal, 500);
});

test('Master Update GAS columns round-trip cleanly (storefrontConfigJson, infoTabsJson, freeDelivery, category colors)', () => {
  const prod = normalizeGasProduct({
    id: 'prod_tl',
    sku: 'SHBD-TL',
    slug: 'timeline-seed',
    nameBn: 'টাইমলাইন বীজ',
    nameEn: 'Timeline Seed',
    categoryId: 'cat_veg',
    regularPrice: '150',
    salePrice: '120',
    stockQty: '25',
    freeDelivery: 'true',
    infoTabsJson: JSON.stringify({
      details: {
        rows: [
          { id: 'r1', titleBn: 'ধাপ ১', titleEn: 'Step 1', descriptionBn: 'বিবরণ', descriptionEn: 'Desc', sortOrder: 1, isVisible: true },
        ],
      },
    }),
  });
  assert.equal(prod.freeDelivery, true);
  assert.equal(prod.infoTabs?.details?.rows.length, 1);
  const prodSer = serializeProductForGas(prod);
  assert.equal(prodSer.freeDelivery, true);
  assert.ok(String(prodSer.infoTabsJson).includes('ধাপ ১'));

  const cat = normalizeGasCategory({
    id: 'cat_pop',
    slug: 'popular-cat',
    nameBn: 'সবজির বীজ',
    nameEn: 'Vegetable Seeds',
    colorKey: 'orange',
    isPopular: 'true',
    sortOrder: '1',
    isVisible: 'true',
  });
  assert.equal(cat.colorKey, 'orange');
  assert.equal(cat.isPopular, true);
  const catSer = serializeCategoryForGas(cat);
  assert.equal(catSer.colorKey, 'orange');
  assert.equal(catSer.isPopular, true);

  const settings = normalizeGasSettings(
    {
      storefrontConfigJson: JSON.stringify({
        checkout: { couponSystemEnabled: true, nationwideDeliveryCharge: 80 },
        productDetails: { showRelatedProducts: true, showTrustBadges: false },
      }),
    },
    INITIAL_STORE_STATE.settings
  );
  assert.equal(settings.storefrontConfig?.checkout.couponSystemEnabled, true);
  assert.equal(settings.storefrontConfig?.checkout.nationwideDeliveryCharge, 80);
  assert.equal(settings.storefrontConfig?.productDetails.showRelatedProducts, true);
  assert.equal(settings.storefrontConfig?.productDetails.showTrustBadges, false);
  const settingsSer = serializeSettingsForGas(settings);
  assert.ok(String(settingsSer.storefrontConfigJson).includes('"nationwideDeliveryCharge":80'));
});

