import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STORE_STATE } from '../seedCatalog';
import { PRODUCT_GROWING_GUIDES, attachDefaultGrowingGuide } from '../productGrowingGuides';
import { normalizeGasProduct, serializeProductForGas } from '../../utils/gasMapper';
import { buildProductTimelineRows } from '../../utils/storefrontConfig';

test('every single product in INITIAL_STORE_STATE has a complete 12-point Bangla growing guide', () => {
  const products = INITIAL_STORE_STATE.products;
  assert.equal(products.length, 48, 'Expected all 48 catalog products');

  const guideFingerprints = new Set<string>();

  for (const product of products) {
    assert.ok(PRODUCT_GROWING_GUIDES[product.id], `Missing growing guide for ${product.id} (${product.nameBn})`);
    const rows = buildProductTimelineRows(product, 'growing', 'bn');
    assert.equal(rows.length, 12, `Expected 12 rows for ${product.id}, got ${rows.length}`);

    for (let i = 0; i < 12; i++) {
      assert.ok(rows[i].title.trim().length > 0, `Empty title on step ${i + 1} for ${product.id}`);
      assert.ok(rows[i].description.trim().length > 20, `Too short description on step ${i + 1} for ${product.id}`);
    }

    // Step 11 heading matches flower vs vegetable/fruit
    const expectedStep11 =
      product.categoryId === 'cat_flower'
        ? 'ফুল সংগ্রহের সম্ভাব্য সময়'
        : 'ফলন সংগ্রহের সম্ভাব্য সময়';
    assert.equal(rows[10].title, expectedStep11, `Step 11 title mismatch for ${product.id}`);

    const fingerprint = rows.map((r) => r.description).join('||');
    assert.ok(
      !guideFingerprints.has(fingerprint),
      `Duplicate boilerplate guide detected for ${product.id} (${product.nameBn})`
    );
    guideFingerprints.add(fingerprint);
  }
});

test('combo package has separate 12-point guides per seed and fits within Google Sheets 50k cell limit', () => {
  const combo = INITIAL_STORE_STATE.products.find((p) => p.id === 'eb_30_combo_package_270');
  assert.ok(combo, 'Combo package product must exist');

  const pkgGuides = combo.infoTabs?.growing?.packageSeedGuides || [];
  assert.equal(pkgGuides.length, 10, 'Expected 10 separate per-seed guides in combo package');

  const seedNames = new Set<string>();
  for (const g of pkgGuides) {
    assert.ok(g.seedNameBn.trim().length > 0);
    assert.equal(g.rows.length, 12, `Expected 12 rows for package seed ${g.seedNameBn}`);
    assert.ok(!seedNames.has(g.seedNameBn), `Duplicate seed name ${g.seedNameBn}`);
    seedNames.add(g.seedNameBn);
  }

  const serialized = serializeProductForGas(combo);
  const infoTabsJson = String(serialized.infoTabsJson || '');
  assert.ok(infoTabsJson.length > 5000, 'Serialized infoTabsJson should contain all package guides');
  assert.ok(
    infoTabsJson.length < 48000,
    `Combo infoTabsJson (${infoTabsJson.length} chars) must stay safely below Google Sheets 50,000-char limit`
  );
});

test('Google Sheets gasMapper round-trip preserves growing guides, package seed guides, and admin edits', () => {
  const combo = INITIAL_STORE_STATE.products.find((p) => p.id === 'eb_30_combo_package_270')!;
  const serialized = serializeProductForGas(combo);
  const restored = normalizeGasProduct(serialized);

  assert.equal(restored.infoTabs?.growing?.rows?.length, 12);
  assert.equal(restored.infoTabs?.growing?.packageSeedGuides?.length, 10);
  assert.equal(restored.infoTabs?.growing?.packageSeedGuides?.[0]?.seedNameBn, 'লাউ');

  // Legacy GAS row with empty infoTabsJson automatically hydrates curated guide
  const legacyHydrated = normalizeGasProduct({ ...serialized, infoTabs: undefined, infoTabsJson: '' });
  assert.equal(legacyHydrated.infoTabs?.growing?.rows?.length, 12);
  assert.equal(legacyHydrated.infoTabs?.growing?.packageSeedGuides?.length, 10);

  // Admin-edited custom growing tab (even reduced to 1 step) is never overwritten
  const adminEdited = attachDefaultGrowingGuide({
    ...combo,
    infoTabs: {
      growing: {
        titleBn: 'চাষ পদ্ধতি',
        rows: [
          {
            id: 'custom_1',
            titleBn: 'কাস্টম ধাপ',
            titleEn: 'Custom Step',
            descriptionBn: 'অ্যাডমিন থেকে আপডেট করা হয়েছে।',
            descriptionEn: 'Updated by Admin.',
            sortOrder: 1,
            isVisible: true,
          },
        ],
      },
    },
  });
  assert.equal(adminEdited.infoTabs?.growing?.rows?.length, 1);
  assert.equal(adminEdited.infoTabs?.growing?.rows?.[0]?.titleBn, 'কাস্টম ধাপ');
});
