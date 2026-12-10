import type {
  AdminRole,
  Category,
  CategoryColorKey,
  Lang,
  Product,
  ProductInfoTimelineRow,
  StorefrontMasterConfig,
} from '../types/ecommerce';

export const DEFAULT_STOREFRONT_CONFIG: StorefrontMasterConfig = {
  orderForm: {
    headerTitleBn: 'দ্রুত অর্ডার ফর্ম',
    headerTitleEn: 'Quick Order Form',
    headerSubtitleBn: 'মাত্র ৩০ সেকেন্ডে আপনার অর্ডার কনফার্ম করুন',
    headerSubtitleEn: 'Confirm your order in just 30 seconds',
    codBadgeBn: 'ক্যাশ অন ডেলিভারি',
    codBadgeEn: 'Cash on Delivery',
    headerGradientFrom: '#166534',
    headerGradientTo: '#0F766E',
    confirmButtonTextBn: 'অর্ডার কনফার্ম করুন',
    confirmButtonTextEn: 'Confirm Order',
    confirmButtonGradientFrom: '#FACC15',
    confirmButtonGradientTo: '#F97316',
    confirmButtonShimmer: true,
    showOrderNote: true,
    showCallToOrder: true,
    deliveryAssuranceBn: 'পণ্য হাতে পেয়ে টাকা পরিশোধের সুবিধা (Cash on Delivery)',
    deliveryAssuranceEn: 'Pay cash safely upon receiving your parcel (Cash on Delivery)',
    instructionsBn: '',
    instructionsEn: '',
    confirmationMessageBn: 'আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে। শীঘ্রই আমাদের প্রতিনিধি কনফার্মেশনের জন্য যোগাযোগ করবেন।',
    confirmationMessageEn: 'Your order has been received. Our team will reach out shortly to confirm dispatch.',
  },
  productDetails: {
    showRelatedProducts: false,
    showTrustBadges: false,
    showInfoTabs: true,
    timelineAccentColor: '#15803D',
    detailsTabTitleBn: 'বিস্তারিত',
    detailsTabTitleEn: 'Details',
    detailsTabVisible: true,
    growingTabTitleBn: 'চাষ পদ্ধতি',
    growingTabTitleEn: 'Growing Guide',
    growingTabVisible: true,
    packageTabTitleBn: 'প্যাকেজ তথ্য',
    packageTabTitleEn: 'Package Info',
    packageTabVisible: true,
    reviewsTabTitleBn: 'রিভিউ',
    reviewsTabTitleEn: 'Reviews',
    reviewsTabVisible: true,
  },
  checkout: {
    couponSystemEnabled: false,
    deliveryServiceEnabled: true,
    nationwideDeliveryCharge: 60,
    nationwideDeliveryLabelBn: 'সারা বাংলাদেশ',
    nationwideDeliveryLabelEn: 'All Bangladesh',
    estimatedDeliveryTimeBn: '২–৩ কর্মদিবস',
    estimatedDeliveryTimeEn: '2–3 Business Days',
    deliveryInstructionsBn: 'সারাদেশে ক্যাশ অন ডেলিভারি ও হোম ডেলিভারি সুবিধা।',
    deliveryInstructionsEn: 'Home delivery with Cash on Delivery across all 64 districts.',
    freeDeliveryEnabled: true,
  },
  productListing: {
    showCategoryFilter: true,
    showSorting: true,
    showStockFilter: true,
    showPriceFilter: true,
    showProductCount: false,
    showInPageSearch: false,
    filterBgColor: '#F0FDF4',
  },
  productCard: {
    showDiscountBadge: true,
    showWishlist: true,
    showCategoryName: false,
    showStockLabel: false,
    showPreviousPrice: true,
    showDuplicateDiscountBadge: false,
    cartButtonTextBn: 'কার্টে যোগ',
    cartButtonTextEn: 'Add Cart',
    buyNowButtonTextBn: 'এখনই কিনুন',
    buyNowButtonTextEn: 'Buy Now',
    buyNowGradientFrom: '#166534',
    buyNowGradientTo: '#15803D',
    shimmerEnabled: true,
    imageRatio: '4:3',
    cardRadius: 'lg',
    gridColumnsDesktop: 4,
    gridColumnsTablet: 3,
    gridColumnsMobile: 2,
  },
  popularCategories: {
    enabled: false,
    sectionTitleBn: 'জনপ্রিয় ক্যাটাগরি',
    sectionTitleEn: 'Popular Categories',
    showViewAll: true,
    viewAllTextBn: 'সব দেখুন',
    viewAllTextEn: 'View All',
    categoryIds: ['cat_veg', 'cat_fruit', 'cat_flower', 'cat_combo'],
    sectionBg: '#F4FAF6',
  },
  categoryTabs: {
    enabled: true,
    categoryIds: [],
    activeBgColor: '#145B2F',
    inactiveBgColor: '#FFFFFF',
    textColor: '#1E293B',
    borderColor: '#DDE5E0',
    borderRadius: 999,
    fontSize: 13,
    tabSpacing: 7,
  },
  appearance: {
    primaryColor: '#166534',
    secondaryColor: '#0F766E',
    accentColor: '#EA580C',
    canvasBg: '#F4F9F6',
    cardBg: '#FFFFFF',
    pastelBg: '#ECFDF5',
    textColor: '#1C2B24',
    headingColor: '#0F2E1D',
    borderColor: '#D1E7DA',
    borderRadius: 'md',
    shadowLevel: 'soft',
    fontScale: 1,
    headingScale: 1,
    buttonSize: 'md',
    sectionSpacing: 'normal',
    cardGap: 'compact',
    animationsEnabled: true,
    shimmerEnabled: true,
  },
  header: {
    showSearchBar: true,
    showLanguageSwitcher: true,
    showWishlist: true,
    showCart: true,
    showAccount: true,
    stickyHeader: true,
    headerBg: '#FFFFFF',
    navItems: [
      { id: 'nav_home', labelBn: 'হোম', labelEn: 'Home', path: '/', isVisible: true },
      { id: 'nav_catalog', labelBn: 'সব বীজ', labelEn: 'All Seeds', path: '/catalog', isVisible: true },
      { id: 'nav_veg', labelBn: 'সবজির বীজ', labelEn: 'Vegetable', path: '/category/vegetable-seeds', isVisible: true },
      { id: 'nav_fruit', labelBn: 'ফলের বীজ', labelEn: 'Fruit', path: '/category/fruit-seeds', isVisible: true },
      { id: 'nav_flower', labelBn: 'ফুলের বীজ', labelEn: 'Flower', path: '/category/flower-seeds', isVisible: true },
      { id: 'nav_combo', labelBn: 'বীজ প্যাকেজ', labelEn: 'Packages', path: '/category/seed-combo-packages', isVisible: true },
      { id: 'nav_track', labelBn: 'অর্ডার ট্র্যাক', labelEn: 'Track Order', path: '/track-order', isVisible: true },
    ],
  },
  popup: {
    image: '',
    buttonTextBn: 'অফার দেখুন',
    buttonTextEn: 'Explore Offer',
    buttonLink: '/catalog',
    bgColor: '#FFFFFF',
    delaySeconds: 8,
    frequency: 'once_session',
    showMobile: true,
    showDesktop: true,
    startDate: '',
    endDate: '',
  },
  marketing: {
    consentRequired: false,
    dedupePurchaseEvents: true,
  },
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function safeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function clampAppearanceConfig(
  raw?: Partial<StorefrontMasterConfig['appearance']>
): StorefrontMasterConfig['appearance'] {
  const d = DEFAULT_STOREFRONT_CONFIG.appearance;
  if (!raw) return { ...d };
  const validRadii = ['sm', 'md', 'lg', 'xl'] as const;
  const validShadows = ['none', 'soft', 'elevated'] as const;
  const validSizes = ['sm', 'md', 'lg'] as const;
  const validSpacings = ['compact', 'normal', 'relaxed'] as const;
  return {
    primaryColor: safeHex(raw.primaryColor, d.primaryColor),
    secondaryColor: safeHex(raw.secondaryColor, d.secondaryColor),
    accentColor: safeHex(raw.accentColor, d.accentColor),
    canvasBg: safeHex(raw.canvasBg, d.canvasBg),
    cardBg: safeHex(raw.cardBg, d.cardBg),
    pastelBg: safeHex(raw.pastelBg, d.pastelBg),
    textColor: safeHex(raw.textColor, d.textColor),
    headingColor: safeHex(raw.headingColor, d.headingColor),
    borderColor: safeHex(raw.borderColor, d.borderColor),
    borderRadius: validRadii.includes(raw.borderRadius as (typeof validRadii)[number])
      ? (raw.borderRadius as StorefrontMasterConfig['appearance']['borderRadius'])
      : d.borderRadius,
    shadowLevel: validShadows.includes(raw.shadowLevel as (typeof validShadows)[number])
      ? (raw.shadowLevel as StorefrontMasterConfig['appearance']['shadowLevel'])
      : d.shadowLevel,
    fontScale: clampNumber(raw.fontScale, 0.9, 1.15, d.fontScale),
    headingScale: clampNumber(raw.headingScale, 0.9, 1.2, d.headingScale),
    buttonSize: validSizes.includes(raw.buttonSize as (typeof validSizes)[number])
      ? (raw.buttonSize as StorefrontMasterConfig['appearance']['buttonSize'])
      : d.buttonSize,
    sectionSpacing: validSpacings.includes(raw.sectionSpacing as (typeof validSpacings)[number])
      ? (raw.sectionSpacing as StorefrontMasterConfig['appearance']['sectionSpacing'])
      : d.sectionSpacing,
    cardGap: validSpacings.includes(raw.cardGap as (typeof validSpacings)[number])
      ? (raw.cardGap as StorefrontMasterConfig['appearance']['cardGap'])
      : d.cardGap,
    animationsEnabled:
      typeof raw.animationsEnabled === 'boolean' ? raw.animationsEnabled : d.animationsEnabled,
    shimmerEnabled:
      typeof raw.shimmerEnabled === 'boolean' ? raw.shimmerEnabled : d.shimmerEnabled,
  };
}

export function mergeStorefrontConfig(
  partial?: Partial<StorefrontMasterConfig> | null
): StorefrontMasterConfig {
  const d = DEFAULT_STOREFRONT_CONFIG;
  if (!partial || typeof partial !== 'object') {
    return structuredClone(d);
  }
  const mergedCheckout = {
    ...d.checkout,
    ...(partial.checkout || {}),
    nationwideDeliveryCharge: clampNumber(
      partial.checkout?.nationwideDeliveryCharge,
      0,
      2000,
      d.checkout.nationwideDeliveryCharge
    ),
  };
  return {
    orderForm: {
      ...d.orderForm,
      ...(partial.orderForm || {}),
      headerGradientFrom: safeHex(
        partial.orderForm?.headerGradientFrom,
        d.orderForm.headerGradientFrom
      ),
      headerGradientTo: safeHex(
        partial.orderForm?.headerGradientTo,
        d.orderForm.headerGradientTo
      ),
      confirmButtonGradientFrom: safeHex(
        partial.orderForm?.confirmButtonGradientFrom,
        d.orderForm.confirmButtonGradientFrom
      ),
      confirmButtonGradientTo: safeHex(
        partial.orderForm?.confirmButtonGradientTo,
        d.orderForm.confirmButtonGradientTo
      ),
    },
    productDetails: {
      ...d.productDetails,
      ...(partial.productDetails || {}),
      timelineAccentColor: safeHex(
        partial.productDetails?.timelineAccentColor,
        d.productDetails.timelineAccentColor
      ),
    },
    checkout: mergedCheckout,
    productListing: {
      ...d.productListing,
      ...(partial.productListing || {}),
      filterBgColor: safeHex(partial.productListing?.filterBgColor, d.productListing.filterBgColor),
    },
    productCard: {
      ...d.productCard,
      ...(partial.productCard || {}),
      buyNowGradientFrom: safeHex(
        partial.productCard?.buyNowGradientFrom,
        d.productCard.buyNowGradientFrom
      ),
      buyNowGradientTo: safeHex(
        partial.productCard?.buyNowGradientTo,
        d.productCard.buyNowGradientTo
      ),
      gridColumnsDesktop: clampNumber(partial.productCard?.gridColumnsDesktop, 2, 5, d.productCard.gridColumnsDesktop),
      gridColumnsTablet: clampNumber(partial.productCard?.gridColumnsTablet, 2, 4, d.productCard.gridColumnsTablet),
      gridColumnsMobile: clampNumber(partial.productCard?.gridColumnsMobile, 1, 2, d.productCard.gridColumnsMobile),
    },
    popularCategories: {
      ...d.popularCategories,
      ...(partial.popularCategories || {}),
      categoryIds:
        Array.isArray(partial.popularCategories?.categoryIds) &&
        partial.popularCategories!.categoryIds.length > 0
          ? partial.popularCategories!.categoryIds.slice(0, 4)
          : [...d.popularCategories.categoryIds],
    },
    categoryTabs: {
      enabled:
        typeof partial.categoryTabs?.enabled === 'boolean'
          ? partial.categoryTabs.enabled
          : d.categoryTabs.enabled,
      categoryIds: Array.isArray(partial.categoryTabs?.categoryIds)
        ? partial.categoryTabs!.categoryIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : [...d.categoryTabs.categoryIds],
      activeBgColor: safeHex(partial.categoryTabs?.activeBgColor, d.categoryTabs.activeBgColor),
      inactiveBgColor: safeHex(partial.categoryTabs?.inactiveBgColor, d.categoryTabs.inactiveBgColor),
      textColor: safeHex(partial.categoryTabs?.textColor, d.categoryTabs.textColor),
      borderColor: safeHex(partial.categoryTabs?.borderColor, d.categoryTabs.borderColor),
      borderRadius: clampNumber(partial.categoryTabs?.borderRadius, 6, 999, d.categoryTabs.borderRadius),
      fontSize: clampNumber(partial.categoryTabs?.fontSize, 11, 16, d.categoryTabs.fontSize),
      tabSpacing: clampNumber(partial.categoryTabs?.tabSpacing, 4, 16, d.categoryTabs.tabSpacing),
    },
    appearance: clampAppearanceConfig(partial.appearance),
    header: {
      ...d.header,
      ...(partial.header || {}),
      headerBg: safeHex(partial.header?.headerBg, d.header.headerBg),
      navItems:
        Array.isArray(partial.header?.navItems) && partial.header!.navItems.length > 0
          ? partial.header!.navItems
          : structuredClone(d.header.navItems),
    },
    popup: {
      ...d.popup,
      ...(partial.popup || {}),
      delaySeconds: clampNumber(partial.popup?.delaySeconds, 0, 120, d.popup.delaySeconds),
    },
    marketing: {
      ...d.marketing,
      ...(partial.marketing || {}),
    },
  };
}

export function resolveCategoryTabItems(
  categories: Category[],
  selectedCategoryIds?: string[]
): Category[] {
  const visible = categories
    .filter((c) => c.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (!Array.isArray(selectedCategoryIds) || selectedCategoryIds.length === 0) {
    return visible;
  }

  const byId = new Map(visible.map((c) => [c.id, c]));
  const ordered: Category[] = [];
  const seen = new Set<string>();
  for (const id of selectedCategoryIds) {
    if (seen.has(id)) continue;
    const match = byId.get(id);
    if (match) {
      ordered.push(match);
      seen.add(id);
    }
  }
  return ordered.length > 0 ? ordered : visible;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function formatStepNumber(index: number, lang: Lang): string {
  const numStr = String(index);
  if (lang !== 'bn') return numStr;
  return numStr.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function isWithinSchedule(
  startDate?: string,
  endDate?: string,
  nowMs: number = Date.now()
): boolean {
  if (startDate && startDate.trim()) {
    const startMs = Date.parse(startDate);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (endDate && endDate.trim()) {
    const endMs = Date.parse(endDate);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export const CATEGORY_COLOR_PALETTE: Record<
  CategoryColorKey,
  { barBg: string; ring: string; tintBg: string; text: string; labelBn: string; labelEn: string }
> = {
  green: {
    barBg: 'bg-emerald-700',
    ring: 'border-emerald-200',
    tintBg: 'bg-emerald-50',
    text: 'text-emerald-800',
    labelBn: 'সবুজ',
    labelEn: 'Green',
  },
  orange: {
    barBg: 'bg-orange-600',
    ring: 'border-orange-200',
    tintBg: 'bg-orange-50',
    text: 'text-orange-800',
    labelBn: 'কমলা',
    labelEn: 'Orange',
  },
  pink: {
    barBg: 'bg-pink-600',
    ring: 'border-pink-200',
    tintBg: 'bg-pink-50',
    text: 'text-pink-800',
    labelBn: 'গোলাপি',
    labelEn: 'Pink',
  },
  purple: {
    barBg: 'bg-purple-700',
    ring: 'border-purple-200',
    tintBg: 'bg-purple-50',
    text: 'text-purple-800',
    labelBn: 'বেগুনি',
    labelEn: 'Purple',
  },
  teal: {
    barBg: 'bg-teal-700',
    ring: 'border-teal-200',
    tintBg: 'bg-teal-50',
    text: 'text-teal-800',
    labelBn: 'টিল',
    labelEn: 'Teal',
  },
  amber: {
    barBg: 'bg-amber-600',
    ring: 'border-amber-200',
    tintBg: 'bg-amber-50',
    text: 'text-amber-800',
    labelBn: 'অ্যাম্বার',
    labelEn: 'Amber',
  },
};

export interface TimelineRenderRow {
  id: string;
  title: string;
  description: string;
}

/**
 * Builds clean vertical numbered timeline steps for PDP tabs (`details`, `growing`, `package`).
 * Priority:
 * 1) Admin-authored rows saved on `product.infoTabs[tabKey].rows`
 * 2) Structured real fields on that specific product (never generic hardcoded cross-product filler)
 */
export function buildProductTimelineRows(
  product: Product,
  tabKey: 'details' | 'growing' | 'package',
  lang: Lang
): TimelineRenderRow[] {
  const customTab = product.infoTabs?.[tabKey];
  if (customTab && Array.isArray(customTab.rows) && customTab.rows.length > 0) {
    return [...customTab.rows]
      .filter((r) => r.isVisible !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((r) => ({
        id: r.id,
        title: (lang === 'bn' ? r.titleBn || r.titleEn : r.titleEn || r.titleBn).trim(),
        description: (
          lang === 'bn' ? r.descriptionBn || r.descriptionEn : r.descriptionEn || r.descriptionBn
        ).trim(),
      }))
      .filter((r) => r.title || r.description);
  }

  const rows: TimelineRenderRow[] = [];
  const pushRow = (id: string, titleBn: string, titleEn: string, descBn?: string, descEn?: string) => {
    const desc = (lang === 'bn' ? descBn || descEn : descEn || descBn)?.trim();
    if (!desc) return;
    rows.push({
      id,
      title: lang === 'bn' ? titleBn : titleEn,
      description: desc,
    });
  };

  if (tabKey === 'details') {
    const desc = (lang === 'bn' ? product.descriptionBn : product.descriptionEn)?.trim();
    if (desc) {
      const paragraphs = desc
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (paragraphs.length > 1) {
        paragraphs.forEach((para, idx) => {
          const colonSplit = para.split(/[:ঃ-]\s+/);
          if (colonSplit.length >= 2 && colonSplit[0].length <= 45) {
            rows.push({
              id: `desc_${idx}`,
              title: colonSplit[0].trim(),
              description: colonSplit.slice(1).join(': ').trim(),
            });
          } else {
            rows.push({
              id: `desc_${idx}`,
              title:
                idx === 0
                  ? lang === 'bn'
                    ? 'পণ্যের পরিচিতি'
                    : 'Product Overview'
                  : lang === 'bn'
                    ? `মূল বৈশিষ্ট্য (${formatStepNumber(idx + 1, 'bn')})`
                    : `Key Feature ${idx + 1}`,
              description: para,
            });
          }
        });
      } else {
        pushRow('overview', 'পণ্যের পরিচিতি', 'Product Overview', desc, desc);
      }
    }

    const highlights = lang === 'bn' ? product.highlightsBn : product.highlightsEn;
    if (Array.isArray(highlights) && highlights.length > 0) {
      pushRow(
        'highlights',
        'বিশেষ বৈশিষ্ট্য',
        'Key Highlights',
        highlights.join(' • '),
        highlights.join(' • ')
      );
    }

    pushRow('variety', 'বীজের জাত', 'Seed Variety', product.seedVarietyBn, product.seedVarietyEn);
    pushRow('season', 'বপনের মৌসুম', 'Planting Season', product.plantingSeasonBn, product.plantingSeasonEn);
    pushRow('location', 'চাষের উপযোগী স্থান', 'Suitable Growing Space', product.growingLocationBn, product.growingLocationEn);
    pushRow('harvest', 'ফলনের সময়কাল', 'Expected Harvest Time', product.harvestTimeBn, product.harvestTimeEn);
  } else if (tabKey === 'growing') {
    const rawInstructions = (
      lang === 'bn'
        ? product.growingInstructionsBn || product.growingInstructionsEn
        : product.growingInstructionsEn || product.growingInstructionsBn
    )?.trim();

    if (rawInstructions) {
      const parts = rawInstructions
        .split(/\n+|(?:\s*[।.]\s+(?=\S))/)
        .map((s) => s.replace(/^\d+[.)]\s*/, '').trim())
        .filter((s) => s.length > 4);
      const stepLabelsBn = ['বীজ প্রস্তুতি ও বপন', 'মাটি ও পাত্র নির্বাচন', 'পানি ও রোদ ব্যবস্থাপনা', 'চারা পরিচর্যা ও ফলন'];
      const stepLabelsEn = ['Seed Prep & Sowing', 'Soil & Container Setup', 'Watering & Sunlight', 'Care & Harvest'];
      if (parts.length > 1) {
        parts.slice(0, 6).forEach((part, idx) => {
          const splitTitle = part.split(/[:ঃ]\s+/);
          if (splitTitle.length >= 2 && splitTitle[0].length <= 40) {
            rows.push({
              id: `grow_${idx}`,
              title: splitTitle[0].trim(),
              description: splitTitle.slice(1).join(': ').trim(),
            });
          } else {
            rows.push({
              id: `grow_${idx}`,
              title:
                lang === 'bn'
                  ? stepLabelsBn[idx] || `ধাপ ${formatStepNumber(idx + 1, 'bn')}`
                  : stepLabelsEn[idx] || `Step ${idx + 1}`,
              description: part,
            });
          }
        });
      } else {
        pushRow('grow_main', 'বপন ও পরিচর্যা নির্দেশিকা', 'Sowing & Care Guide', rawInstructions, rawInstructions);
      }
    }

    if (product.germinationRate || product.germinationDays) {
      const germParts: string[] = [];
      if (product.germinationRate) {
        germParts.push(
          lang === 'bn'
            ? `অঙ্কুরোদগম হার: ${product.germinationRate}`
            : `Germination rate: ${product.germinationRate}`
        );
      }
      if (product.germinationDays) {
        germParts.push(
          lang === 'bn'
            ? `অঙ্কুরোদগম সময়: ${product.germinationDays}`
            : `Germination days: ${product.germinationDays}`
        );
      }
      pushRow('germination', 'অঙ্কুরোদগম তথ্য', 'Germination Info', germParts.join(' | '), germParts.join(' | '));
    }
    pushRow('grow_season', 'উপযুক্ত মৌসুম', 'Best Season', product.plantingSeasonBn, product.plantingSeasonEn);
    pushRow('grow_place', 'কোথায় চাষ করবেন', 'Where to Grow', product.growingLocationBn, product.growingLocationEn);
  } else if (tabKey === 'package') {
    pushRow('pack_qty', 'প্যাকেটে বীজের পরিমাণ', 'Seeds Per Packet', product.seedQuantityBn, product.seedQuantityEn);
    if (Array.isArray(product.packages) && product.packages.length > 0) {
      product.packages.forEach((pkg, idx) => {
        const label = lang === 'bn' ? pkg.labelBn || pkg.labelEn : pkg.labelEn || pkg.labelBn;
        const freeTag = pkg.freeDelivery
          ? lang === 'bn'
            ? ' • ফ্রি ডেলিভারি'
            : ' • Free Delivery'
          : '';
        rows.push({
          id: `pkg_${pkg.id || idx}`,
          title: label,
          description:
            lang === 'bn'
              ? `প্যাকেট সংখ্যা: ${pkg.packCount}টি | বিশেষ মূল্য: ৳${pkg.price}${freeTag}`
              : `Packet count: ${pkg.packCount} | Price: ৳${pkg.price}${freeTag}`,
        });
      });
    }
    if (product.freeDelivery) {
      pushRow(
        'pkg_free_del',
        'ডেলিভারি সুবিধা',
        'Delivery Offer',
        'এই পণ্যটিতে সারাদেশে ফ্রি হোম ডেলিভারি প্রযোজ্য।',
        'Free nationwide home delivery is included with this product.'
      );
    }
    pushRow(
      'pkg_sku',
      'পণ্য কোড (SKU)',
      'Product SKU',
      `${product.sku}${product.seedVarietyBn ? ` — ${product.seedVarietyBn}` : ''}`,
      `${product.sku}${product.seedVarietyEn ? ` — ${product.seedVarietyEn}` : ''}`
    );
  }

  return rows;
}

export type AdminModulePermission =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'customers'
  | 'storefront'
  | 'appearance'
  | 'marketing'
  | 'content'
  | 'media'
  | 'reports'
  | 'settings'
  | 'security'
  | 'backup';

const ROLE_PERMISSIONS: Record<AdminRole, AdminModulePermission[] | 'ALL'> = {
  owner: 'ALL',
  super_admin: 'ALL',
  manager: [
    'dashboard',
    'orders',
    'products',
    'inventory',
    'customers',
    'storefront',
    'marketing',
    'content',
    'media',
    'reports',
  ],
  order_manager: ['dashboard', 'orders', 'customers', 'reports'],
  product_manager: ['dashboard', 'products', 'inventory', 'media'],
  content_manager: ['dashboard', 'storefront', 'appearance', 'content', 'marketing', 'media'],
  staff: ['dashboard', 'orders', 'products', 'inventory', 'customers', 'content'],
};

export function hasAdminPermission(
  role: AdminRole | undefined,
  permission: AdminModulePermission
): boolean {
  if (!role) return false;
  const allowed = ROLE_PERMISSIONS[role];
  if (!allowed) return false;
  if (allowed === 'ALL') return true;
  return allowed.includes(permission);
}

export function isOwnerRole(role: AdminRole | undefined): boolean {
  return role === 'owner' || role === 'super_admin';
}

export function getRoleLabel(role: AdminRole, lang: Lang): string {
  const map: Record<AdminRole, { bn: string; en: string }> = {
    owner: { bn: 'সুপার অ্যাডমিন', en: 'Owner / Super Admin' },
    super_admin: { bn: 'সুপার অ্যাডমিন', en: 'Super Admin' },
    manager: { bn: 'ম্যানেজার', en: 'Manager' },
    order_manager: { bn: 'অর্ডার ম্যানেজার', en: 'Order Manager' },
    product_manager: { bn: 'পণ্য ম্যানেজার', en: 'Product Manager' },
    content_manager: { bn: 'কনটেন্ট ম্যানেজার', en: 'Content Manager' },
    staff: { bn: 'স্টাফ', en: 'Staff' },
  };
  return lang === 'bn' ? map[role]?.bn || role : map[role]?.en || role;
}
