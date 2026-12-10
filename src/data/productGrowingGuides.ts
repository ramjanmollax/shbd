import type { Product, ProductInfoTabData } from '../types/ecommerce';
import { VEGETABLES_PART_1_GUIDES } from './growingGuides/vegetablesPart1';
import { VEGETABLES_PART_2_GUIDES } from './growingGuides/vegetablesPart2';
import { FRUITS_AND_FLOWERS_GUIDES } from './growingGuides/fruitsAndFlowers';
import { COMBO_PACKAGE_GUIDES } from './growingGuides/comboPackages';

/**
 * Master lookup table of tailored, verified Bangladesh-specific 12-point cultivation guides
 * mapped by Product ID for all 48 Seed Haven BD catalog products.
 *
 * Stored statically in the catalog seed & synced into Google Sheets `Products.infoTabsJson`,
 * and fully Add / Edit / Delete / Reorder capable from the Admin Panel (zero runtime AI calls).
 */
export const PRODUCT_GROWING_GUIDES: Record<string, ProductInfoTabData> = {
  ...VEGETABLES_PART_1_GUIDES,
  ...VEGETABLES_PART_2_GUIDES,
  ...FRUITS_AND_FLOWERS_GUIDES,
  ...COMBO_PACKAGE_GUIDES,
};

export function cloneGrowingTab(tab: ProductInfoTabData): ProductInfoTabData {
  return {
    ...tab,
    rows: (tab.rows || []).map((r) => ({ ...r })),
    ...(tab.packageSeedGuides
      ? {
          packageSeedGuides: tab.packageSeedGuides.map((g) => ({
            ...g,
            rows: (g.rows || []).map((r) => ({ ...r })),
          })),
        }
      : {}),
  };
}

/**
 * Non-destructively attaches the curated 12-point growing guide for a product
 * only when `infoTabs.growing` has not been configured or edited by an Admin yet.
 */
export function attachDefaultGrowingGuide(product: Product): Product {
  if (product.infoTabs?.growing) return product;
  const curated = PRODUCT_GROWING_GUIDES[product.id];
  if (!curated) return product;
  return {
    ...product,
    infoTabs: {
      ...(product.infoTabs || {}),
      growing: cloneGrowingTab(curated),
    },
  };
}
