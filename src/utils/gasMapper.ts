import type {
  AdminUser,
  AuditLog,
  Banner,
  Category,
  CategoryColorKey,
  Coupon,
  Customer,
  DeliveryZone,
  FAQItem,
  FooterQuickLink,
  HomepageSectionConfig,
  Order,
  OrderHistoryEntry,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentVerificationStatus,
  PolicyPage,
  Product,
  ProductInfoTabsConfig,
  ProductPackageOption,
  Promotion,
  Review,
  StockHistoryEntry,
  StorefrontMasterConfig,
  StoreSettings,
  StoreStateSnapshot,
  SupportMessage,
} from '../types/ecommerce';
import { PRODUCT_GROWING_GUIDES, cloneGrowingTab } from '../data/productGrowingGuides';
import { mergeStorefrontConfig } from './storefrontConfig';

function parseJsonObject<T>(val: unknown): T | undefined {
  if (val && typeof val === 'object' && !Array.isArray(val)) return val as T;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as T)
        : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function toBool(val: unknown, defaultValue = false): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    if (s === 'true' || s === '1' || s === 'yes') return true;
    if (s === 'false' || s === '0' || s === 'no') return false;
  }
  return defaultValue;
}

export function toNum(val: unknown, defaultValue = 0): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : defaultValue;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val.trim());
    return Number.isFinite(n) ? n : defaultValue;
  }
  return defaultValue;
}

export function toNullableNum(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function toStr(val: unknown, defaultValue = ''): string {
  if (val === null || val === undefined) return defaultValue;
  return String(val);
}

export function parseJsonArray<T>(val: unknown, fallback: T[] = []): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return fallback;
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? (parsed as T[]) : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

type RawRow = Record<string, unknown>;

export function normalizeGasProduct(raw: RawRow): Product {
  const previousSlugs = parseJsonArray<string>(
    raw.previousSlugs ?? raw.previousSlugsJson,
    []
  )
    .map((s) => String(s || '').trim().toLowerCase())
    .filter(Boolean);
  const images = parseJsonArray<string>(raw.images ?? raw.imagesJson, []).filter(Boolean);
  const imagePublicIds = parseJsonArray<string>(
    raw.imagePublicIds ?? raw.imagePublicIdsJson,
    []
  ).filter(Boolean);
  const highlightsBn = parseJsonArray<string>(
    raw.highlightsBn ?? raw.highlightsBnJson,
    []
  ).filter(Boolean);
  const highlightsEn = parseJsonArray<string>(
    raw.highlightsEn ?? raw.highlightsEnJson,
    []
  ).filter(Boolean);
  const packages = parseJsonArray<ProductPackageOption>(
    raw.packages ?? raw.packagesJson,
    []
  )
    .filter((pkg) => pkg && typeof pkg === 'object' && toNum(pkg.price, 0) > 0)
    .map((pkg, idx) => ({
      id: toStr(pkg.id) || `pkg_${idx + 1}`,
      labelBn: toStr(pkg.labelBn || pkg.labelEn),
      labelEn: toStr(pkg.labelEn || pkg.labelBn),
      packCount: Math.max(1, toNum(pkg.packCount, 1)),
      price: toNum(pkg.price, 0),
      regularPrice: toNullableNum(pkg.regularPrice),
      freeDelivery: toBool(pkg.freeDelivery, false),
    }));
  const rawInfoTabs = parseJsonObject<ProductInfoTabsConfig>(raw.infoTabs ?? raw.infoTabsJson);
  const productId = toStr(raw.id);
  const curatedGrowing = !rawInfoTabs?.growing ? PRODUCT_GROWING_GUIDES[productId] : undefined;
  const infoTabs: ProductInfoTabsConfig | undefined = curatedGrowing
    ? { ...(rawInfoTabs || {}), growing: cloneGrowingTab(curatedGrowing) }
    : rawInfoTabs;

  return {
    id: productId,
    sku: toStr(raw.sku),
    slug: toStr(raw.slug),
    previousSlugs: previousSlugs.length ? Array.from(new Set(previousSlugs)) : undefined,
    nameBn: toStr(raw.nameBn),
    nameEn: toStr(raw.nameEn),
    categoryId: toStr(raw.categoryId),
    subcategoryBn: toStr(raw.subcategoryBn) || undefined,
    subcategoryEn: toStr(raw.subcategoryEn) || undefined,
    regularPrice: toNum(raw.regularPrice, 0),
    salePrice: toNullableNum(raw.salePrice),
    stockQty: toNum(raw.stockQty, 0),
    reservedQty: toNum(raw.reservedQty, 0),
    lowStockThreshold: toNum(raw.lowStockThreshold, 5),
    images,
    imagePublicIds: imagePublicIds.length ? imagePublicIds : undefined,
    descriptionBn: toStr(raw.descriptionBn),
    descriptionEn: toStr(raw.descriptionEn),
    highlightsBn: highlightsBn.length ? highlightsBn : undefined,
    highlightsEn: highlightsEn.length ? highlightsEn : undefined,
    packages: packages.length ? packages : undefined,
    infoTabs,
    freeDelivery: toBool(raw.freeDelivery, false),
    seedVarietyBn: toStr(raw.seedVarietyBn) || undefined,
    seedVarietyEn: toStr(raw.seedVarietyEn) || undefined,
    harvestTimeBn: toStr(raw.harvestTimeBn) || undefined,
    harvestTimeEn: toStr(raw.harvestTimeEn) || undefined,
    growingLocationBn: toStr(raw.growingLocationBn) || undefined,
    growingLocationEn: toStr(raw.growingLocationEn) || undefined,
    seedQuantityBn: toStr(raw.seedQuantityBn) || undefined,
    seedQuantityEn: toStr(raw.seedQuantityEn) || undefined,
    plantingSeasonBn: toStr(raw.plantingSeasonBn) || undefined,
    plantingSeasonEn: toStr(raw.plantingSeasonEn) || undefined,
    germinationRate: toStr(raw.germinationRate) || undefined,
    germinationDays: toStr(raw.germinationDays) || undefined,
    growingInstructionsBn: toStr(raw.growingInstructionsBn) || undefined,
    growingInstructionsEn: toStr(raw.growingInstructionsEn) || undefined,
    deliveryChargeOverride: toNullableNum(raw.deliveryChargeOverride),
    isFeatured: toBool(raw.isFeatured, false),
    isBestSeller: toBool(raw.isBestSeller, false),
    isNewArrival: toBool(raw.isNewArrival, false),
    isSeasonal: toBool(raw.isSeasonal, false),
    isVisible: toBool(raw.isVisible, true),
    isArchived: toBool(raw.isArchived, false),
    seoTitle: toStr(raw.seoTitle) || undefined,
    seoDescription: toStr(raw.seoDescription) || undefined,
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function serializeProductForGas(product: Product): RawRow {
  return {
    ...product,
    salePrice: product.salePrice ?? '',
    freeDelivery: Boolean(product.freeDelivery),
    deliveryChargeOverride: product.deliveryChargeOverride ?? '',
    previousSlugsJson: JSON.stringify(product.previousSlugs || []),
    imagesJson: JSON.stringify(product.images || []),
    imagePublicIdsJson: JSON.stringify(product.imagePublicIds || []),
    highlightsBnJson: JSON.stringify(product.highlightsBn || []),
    highlightsEnJson: JSON.stringify(product.highlightsEn || []),
    packagesJson: JSON.stringify(product.packages || []),
    infoTabsJson: product.infoTabs ? JSON.stringify(product.infoTabs) : '',
  };
}

export function normalizeGasCategory(raw: RawRow): Category {
  const subs = parseJsonArray<{ bn: string; en: string }>(
    raw.subcategories ?? raw.subcategoriesJson,
    []
  );
  const colorRaw = toStr(raw.colorKey || raw.colorTheme);
  const validColors: CategoryColorKey[] = ['green', 'orange', 'pink', 'purple', 'teal', 'amber'];
  return {
    id: toStr(raw.id),
    slug: toStr(raw.slug),
    nameBn: toStr(raw.nameBn),
    nameEn: toStr(raw.nameEn),
    descriptionBn: toStr(raw.descriptionBn),
    descriptionEn: toStr(raw.descriptionEn),
    image: toStr(raw.image),
    imagePublicId: toStr(raw.imagePublicId) || undefined,
    parentId: raw.parentId ? toStr(raw.parentId) : null,
    subcategories: subs.length ? subs : undefined,
    colorKey: validColors.includes(colorRaw as CategoryColorKey)
      ? (colorRaw as CategoryColorKey)
      : undefined,
    isPopular: raw.isPopular !== undefined && raw.isPopular !== '' ? toBool(raw.isPopular, false) : undefined,
    seoTitle: toStr(raw.seoTitle) || undefined,
    seoDescription: toStr(raw.seoDescription) || undefined,
    sortOrder: toNum(raw.sortOrder, 0),
    isVisible: toBool(raw.isVisible, true),
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function serializeCategoryForGas(category: Category): RawRow {
  return {
    ...category,
    parentId: category.parentId ?? '',
    colorTheme: category.colorKey ?? '',
    isPopular: Boolean(category.isPopular),
    seoTitle: category.seoTitle ?? '',
    seoDescription: category.seoDescription ?? '',
    subcategoriesJson: JSON.stringify(category.subcategories || []),
  };
}

export function normalizeGasOrderItem(raw: RawRow): OrderItem {
  return {
    id: toStr(raw.id),
    orderId: toStr(raw.orderId),
    productId: toStr(raw.productId),
    sku: toStr(raw.sku),
    nameBn: toStr(raw.nameBn),
    nameEn: toStr(raw.nameEn),
    packageId: toStr(raw.packageId) || undefined,
    packageLabelBn: toStr(raw.packageLabelBn) || undefined,
    packageLabelEn: toStr(raw.packageLabelEn) || undefined,
    unitPrice: toNum(raw.unitPrice, 0),
    quantity: toNum(raw.quantity, 1),
    lineTotal: toNum(raw.lineTotal, 0),
    image: toStr(raw.image) || undefined,
  };
}

export function normalizeGasOrder(raw: RawRow, allOrderItems?: OrderItem[]): Order {
  const inlineItems = Array.isArray(raw.items)
    ? (raw.items as RawRow[]).map(normalizeGasOrderItem)
    : [];
  const orderId = toStr(raw.id);
  const joinedItems =
    inlineItems.length > 0
      ? inlineItems
      : (allOrderItems || []).filter((item) => item.orderId === orderId);

  return {
    id: orderId,
    orderNumber: toStr(raw.orderNumber),
    idempotencyKey: toStr(raw.idempotencyKey),
    customerId: toStr(raw.customerId) || undefined,
    customerName: toStr(raw.customerName),
    customerPhone: toStr(raw.customerPhone),
    district: toStr(raw.district),
    upazila: toStr(raw.upazila),
    addressDetail: toStr(raw.addressDetail),
    deliveryZoneId: toStr(raw.deliveryZoneId),
    deliveryOptionLabel: toStr(raw.deliveryOptionLabel),
    paymentMethodId: toStr(raw.paymentMethodId),
    paymentMethodName: toStr(raw.paymentMethodName),
    transactionId: toStr(raw.transactionId) || undefined,
    paymentStatus: (toStr(raw.paymentStatus, 'Unverified') as PaymentVerificationStatus),
    status: (toStr(raw.status, 'Pending') as OrderStatus),
    subtotal: toNum(raw.subtotal, 0),
    discountAmount: toNum(raw.discountAmount, 0),
    couponCode: toStr(raw.couponCode) || undefined,
    deliveryCharge: toNum(raw.deliveryCharge, 0),
    grandTotal: toNum(raw.grandTotal, 0),
    customerNote: toStr(raw.customerNote) || undefined,
    adminNote: toStr(raw.adminNote) || undefined,
    courierName: toStr(raw.courierName) || undefined,
    courierTrackingNumber: toStr(raw.courierTrackingNumber) || undefined,
    courierTrackingUrl: toStr(raw.courierTrackingUrl) || undefined,
    items: joinedItems,
    isDuplicateSuspect: toBool(raw.isDuplicateSuspect, false),
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function normalizeGasDeliveryZone(raw: RawRow): DeliveryZone {
  return {
    id: toStr(raw.id),
    nameBn: toStr(raw.nameBn),
    nameEn: toStr(raw.nameEn),
    districts: parseJsonArray<string>(raw.districts ?? raw.districtsJson, []),
    charge: toNum(raw.charge, 0),
    estimatedDaysBn: toStr(raw.estimatedDaysBn),
    estimatedDaysEn: toStr(raw.estimatedDaysEn),
    freeDeliveryMinOrder: toNullableNum(raw.freeDeliveryMinOrder),
    isActive: toBool(raw.isActive, true),
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function serializeDeliveryZoneForGas(zone: DeliveryZone): RawRow {
  return {
    ...zone,
    freeDeliveryMinOrder: zone.freeDeliveryMinOrder ?? '',
    districtsJson: JSON.stringify(zone.districts || []),
  };
}

export function normalizeGasPaymentMethod(raw: RawRow): PaymentMethod {
  return {
    id: toStr(raw.id),
    code: toStr(raw.code, 'cod') as PaymentMethod['code'],
    nameBn: toStr(raw.nameBn),
    nameEn: toStr(raw.nameEn),
    accountNumber: toStr(raw.accountNumber) || undefined,
    accountType: toStr(raw.accountType) || undefined,
    instructionsBn: toStr(raw.instructionsBn),
    instructionsEn: toStr(raw.instructionsEn),
    icon: toStr(raw.icon) || undefined,
    requiresTransactionId: toBool(raw.requiresTransactionId, false),
    isEnabled: toBool(raw.isEnabled, true),
    sortOrder: toNum(raw.sortOrder, 0),
  };
}

export function normalizeGasCoupon(raw: RawRow): Coupon {
  return {
    id: toStr(raw.id),
    code: toStr(raw.code).toUpperCase(),
    type: toStr(raw.type, 'percentage') as Coupon['type'],
    value: toNum(raw.value, 0),
    minOrderAmount: toNum(raw.minOrderAmount, 0),
    maxDiscountAmount: toNullableNum(raw.maxDiscountAmount),
    usageLimit: toNum(raw.usageLimit, 0),
    usedCount: toNum(raw.usedCount, 0),
    startDate: toStr(raw.startDate),
    endDate: toStr(raw.endDate),
    isActive: toBool(raw.isActive, true),
    descriptionBn: toStr(raw.descriptionBn),
    descriptionEn: toStr(raw.descriptionEn),
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function normalizeGasBanner(raw: RawRow): Banner {
  return {
    id: toStr(raw.id),
    placement: toStr(raw.placement, 'hero') as Banner['placement'],
    titleBn: toStr(raw.titleBn),
    titleEn: toStr(raw.titleEn),
    subtitleBn: toStr(raw.subtitleBn),
    subtitleEn: toStr(raw.subtitleEn),
    ctaTextBn: toStr(raw.ctaTextBn),
    ctaTextEn: toStr(raw.ctaTextEn),
    ctaLink: toStr(raw.ctaLink),
    image: toStr(raw.image),
    mobileImage: toStr(raw.mobileImage) || undefined,
    imagePublicId: toStr(raw.imagePublicId) || undefined,
    startDate: toStr(raw.startDate) || undefined,
    endDate: toStr(raw.endDate) || undefined,
    sortOrder: toNum(raw.sortOrder, 0),
    isVisible: toBool(raw.isVisible, true),
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function normalizeGasSection(raw: RawRow): HomepageSectionConfig {
  return {
    id: toStr(raw.id),
    key: toStr(raw.key) as HomepageSectionConfig['key'],
    titleBn: toStr(raw.titleBn),
    titleEn: toStr(raw.titleEn),
    subtitleBn: toStr(raw.subtitleBn) || undefined,
    subtitleEn: toStr(raw.subtitleEn) || undefined,
    bgColor: toStr(raw.bgColor) || undefined,
    textColor: toStr(raw.textColor) || undefined,
    cardLimit: toNullableNum(raw.cardLimit) ?? undefined,
    showViewAll: raw.showViewAll !== undefined && raw.showViewAll !== '' ? toBool(raw.showViewAll, true) : undefined,
    sortOrder: toNum(raw.sortOrder, 0),
    isVisible: toBool(raw.isVisible, true),
  };
}

export function normalizeGasFaq(raw: RawRow): FAQItem {
  return {
    id: toStr(raw.id),
    questionBn: toStr(raw.questionBn),
    questionEn: toStr(raw.questionEn),
    answerBn: toStr(raw.answerBn),
    answerEn: toStr(raw.answerEn),
    sortOrder: toNum(raw.sortOrder, 0),
    isVisible: toBool(raw.isVisible, true),
  };
}

export function normalizeGasReview(raw: RawRow): Review {
  return {
    id: toStr(raw.id),
    productId: toStr(raw.productId),
    orderId: toStr(raw.orderId),
    customerName: toStr(raw.customerName),
    customerPhoneMasked: toStr(raw.customerPhoneMasked),
    rating: toNum(raw.rating, 5),
    comment: toStr(raw.comment),
    adminReply: toStr(raw.adminReply) || undefined,
    isVerifiedPurchase: toBool(raw.isVerifiedPurchase, true),
    status: toStr(raw.status, 'Pending') as Review['status'],
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function normalizeGasCustomer(raw: RawRow): Customer {
  return {
    id: toStr(raw.id),
    email: toStr(raw.email) || undefined,
    name: toStr(raw.name),
    phone: toStr(raw.phone),
    googleSub: toStr(raw.googleSub) || undefined,
    totalOrders: toNum(raw.totalOrders, 0),
    totalSpent: toNum(raw.totalSpent, 0),
    notes: toStr(raw.notes) || undefined,
    status: (toStr(raw.status) || undefined) as Customer['status'],
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function normalizeGasStockHistory(raw: RawRow): StockHistoryEntry {
  return {
    id: toStr(raw.id),
    productId: toStr(raw.productId),
    productName: toStr(raw.productName),
    sku: toStr(raw.sku),
    delta: toNum(raw.delta, 0),
    previousQty: toNum(raw.previousQty, 0),
    newQty: toNum(raw.newQty, 0),
    reason: toStr(raw.reason, 'ManualAdjustment') as StockHistoryEntry['reason'],
    referenceId: toStr(raw.referenceId) || undefined,
    actor: toStr(raw.actor),
    createdAt: toStr(raw.createdAt),
  };
}

export function normalizeGasOrderHistory(raw: RawRow): OrderHistoryEntry {
  return {
    id: toStr(raw.id),
    orderId: toStr(raw.orderId),
    previousStatus: (toStr(raw.previousStatus) || undefined) as OrderStatus | undefined,
    newStatus: toStr(raw.newStatus, 'Pending') as OrderStatus,
    note: toStr(raw.note),
    actor: toStr(raw.actor),
    createdAt: toStr(raw.createdAt),
  };
}

export function normalizeGasAuditLog(raw: RawRow): AuditLog {
  return {
    id: toStr(raw.id),
    actorEmail: toStr(raw.actorEmail),
    action: toStr(raw.action),
    entityType: toStr(raw.entityType),
    entityId: toStr(raw.entityId),
    summary: toStr(raw.summary),
    createdAt: toStr(raw.createdAt),
  };
}

export function normalizeGasSupportMessage(raw: RawRow): SupportMessage {
  return {
    id: toStr(raw.id),
    name: toStr(raw.name),
    phone: toStr(raw.phone),
    email: toStr(raw.email) || undefined,
    subject: toStr(raw.subject),
    message: toStr(raw.message),
    status: toStr(raw.status, 'New') as SupportMessage['status'],
    createdAt: toStr(raw.createdAt),
  };
}

export function normalizeGasPolicy(raw: RawRow): PolicyPage {
  return {
    id: toStr(raw.id),
    slug: toStr(raw.slug) as PolicyPage['slug'],
    titleBn: toStr(raw.titleBn),
    titleEn: toStr(raw.titleEn),
    contentBn: toStr(raw.contentBn),
    contentEn: toStr(raw.contentEn),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function normalizeGasPromotion(raw: RawRow): Promotion {
  return {
    id: toStr(raw.id),
    titleBn: toStr(raw.titleBn),
    titleEn: toStr(raw.titleEn),
    subtitleBn: toStr(raw.subtitleBn),
    subtitleEn: toStr(raw.subtitleEn),
    type: toStr(raw.type, 'seasonal_offer') as Promotion['type'],
    discountType: toStr(raw.discountType, 'percentage') as Promotion['discountType'],
    discountValue: toNum(raw.discountValue, 0),
    minOrderAmount: toNum(raw.minOrderAmount, 0),
    startDate: toStr(raw.startDate),
    endDate: toStr(raw.endDate),
    isActive: toBool(raw.isActive, true),
    targetCategoryId: toStr(raw.targetCategoryId) || undefined,
    createdAt: toStr(raw.createdAt),
    updatedAt: toStr(raw.updatedAt),
  };
}

export function normalizeGasAdminUser(raw: RawRow): AdminUser {
  return {
    id: toStr(raw.id),
    email: toStr(raw.email).toLowerCase(),
    name: toStr(raw.name),
    role: toStr(raw.role, 'staff') as AdminUser['role'],
    isActive: toBool(raw.isActive, true),
    lastLoginAt: toStr(raw.lastLoginAt) || undefined,
  };
}

export function normalizeGasSettings(
  raw: RawRow | undefined,
  fallback: StoreSettings
): StoreSettings {
  if (!raw) return fallback;
  const safeRaw: RawRow = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!/secret|token|password|private|apiKey/i.test(k)) {
      safeRaw[k] = v;
    }
  }
  const merged = { ...fallback, ...safeRaw } as StoreSettings;
  const parsedQuickLinks = parseJsonArray<FooterQuickLink>(
    safeRaw.footerQuickLinks ?? safeRaw.footerQuickLinksJson,
    fallback.footerQuickLinks || []
  );
  const parsedMasterConfig = parseJsonObject<Partial<StorefrontMasterConfig>>(
    safeRaw.storefrontConfig ?? safeRaw.storefrontConfigJson
  );

  return {
    ...merged,
    announcementEnabled: toBool(safeRaw.announcementEnabled, fallback.announcementEnabled),
    popupEnabled: toBool(safeRaw.popupEnabled, fallback.popupEnabled),
    maintenanceMode: toBool(safeRaw.maintenanceMode, fallback.maintenanceMode),
    metaPixelEnabled: toBool(safeRaw.metaPixelEnabled, fallback.metaPixelEnabled),
    ga4Enabled: toBool(safeRaw.ga4Enabled, fallback.ga4Enabled),
    gtmEnabled: toBool(safeRaw.gtmEnabled, fallback.gtmEnabled),
    footerShowBrand: toBool(safeRaw.footerShowBrand, fallback.footerShowBrand ?? true),
    footerShowQuickLinks: toBool(safeRaw.footerShowQuickLinks, fallback.footerShowQuickLinks ?? true),
    footerShowSocial: toBool(safeRaw.footerShowSocial, fallback.footerShowSocial ?? true),
    footerShowTrust: toBool(safeRaw.footerShowTrust, fallback.footerShowTrust ?? true),
    footerShowCopyright: toBool(safeRaw.footerShowCopyright, fallback.footerShowCopyright ?? true),
    footerQuickLinks: parsedQuickLinks.length ? parsedQuickLinks : fallback.footerQuickLinks,
    freeDeliveryThreshold: toNum(safeRaw.freeDeliveryThreshold, fallback.freeDeliveryThreshold),
    // Never wipe a working client-configured gasApiUrl with empty string from sheet
    gasApiUrl: toStr(safeRaw.gasApiUrl) || fallback.gasApiUrl,
    storefrontConfig: mergeStorefrontConfig(parsedMasterConfig ?? fallback.storefrontConfig),
  };
}

export function serializeSettingsForGas(settings: StoreSettings): RawRow {
  const safe: RawRow = {};
  for (const [k, v] of Object.entries(settings)) {
    if (/secret|token|password|private|apiKey/i.test(k)) continue;
    if (k === 'footerQuickLinks' && Array.isArray(v)) {
      safe.footerQuickLinks = JSON.stringify(v);
    } else if (k === 'storefrontConfig' && v && typeof v === 'object') {
      safe.storefrontConfigJson = JSON.stringify(v);
    } else if (v !== undefined) {
      safe[k] = v;
    }
  }
  return safe;
}

export interface RawGasSnapshot extends RawRow {
  products?: RawRow[];
  categories?: RawRow[];
  orders?: RawRow[];
  orderItems?: RawRow[];
  customers?: RawRow[];
  stockHistory?: RawRow[];
  coupons?: RawRow[];
  promotions?: RawRow[];
  banners?: RawRow[];
  reviews?: RawRow[];
  deliveryZones?: RawRow[];
  paymentMethods?: RawRow[];
  homepageSections?: RawRow[];
  policies?: RawRow[];
  faqs?: RawRow[];
  adminUsers?: RawRow[];
  auditLogs?: RawRow[];
  orderHistory?: RawRow[];
  supportMessages?: RawRow[];
  settings?: RawRow;
}

/**
 * Normalizes publicBootstrap or adminBootstrap payloads returned by Google Apps Script
 * into strictly typed StoreStateSnapshot fields. Empty arrays are skipped on publicBootstrap
 * only when the sheet hasn't been initialized/seeded yet if `preserveWhenEmpty` is passed,
 * whereas adminBootstrap replaces transactional tables authoritatively.
 */
export function normalizeGasSnapshot(
  raw: RawGasSnapshot,
  prevState: StoreStateSnapshot,
  isAdminBootstrap: boolean
): Partial<StoreStateSnapshot> {
  const result: Partial<StoreStateSnapshot> = {};

  if (Array.isArray(raw.products) && (isAdminBootstrap || raw.products.length > 0)) {
    result.products = raw.products.map(normalizeGasProduct);
  }
  if (Array.isArray(raw.categories) && (isAdminBootstrap || raw.categories.length > 0)) {
    result.categories = raw.categories.map(normalizeGasCategory);
  }
  if (Array.isArray(raw.deliveryZones) && (isAdminBootstrap || raw.deliveryZones.length > 0)) {
    result.deliveryZones = raw.deliveryZones.map(normalizeGasDeliveryZone);
  }
  if (Array.isArray(raw.paymentMethods) && (isAdminBootstrap || raw.paymentMethods.length > 0)) {
    result.paymentMethods = raw.paymentMethods.map(normalizeGasPaymentMethod);
  }
  if (Array.isArray(raw.coupons) && (isAdminBootstrap || raw.coupons.length > 0)) {
    result.coupons = raw.coupons.map(normalizeGasCoupon);
  }
  if (Array.isArray(raw.promotions) && (isAdminBootstrap || raw.promotions.length > 0)) {
    result.promotions = raw.promotions.map(normalizeGasPromotion);
  }
  if (Array.isArray(raw.banners) && (isAdminBootstrap || raw.banners.length > 0)) {
    result.banners = raw.banners.map(normalizeGasBanner);
  }
  if (Array.isArray(raw.homepageSections) && (isAdminBootstrap || raw.homepageSections.length > 0)) {
    result.homepageSections = raw.homepageSections.map(normalizeGasSection);
  }
  if (Array.isArray(raw.policies) && (isAdminBootstrap || raw.policies.length > 0)) {
    result.policies = raw.policies.map(normalizeGasPolicy);
  }
  if (Array.isArray(raw.faqs) && (isAdminBootstrap || raw.faqs.length > 0)) {
    result.faqs = raw.faqs.map(normalizeGasFaq);
  }
  if (Array.isArray(raw.reviews)) {
    result.reviews = raw.reviews.map(normalizeGasReview);
  }

  if (isAdminBootstrap) {
    const normalizedItems = Array.isArray(raw.orderItems)
      ? raw.orderItems.map(normalizeGasOrderItem)
      : [];
    if (Array.isArray(raw.orders)) {
      result.orders = raw.orders
        .map((o) => normalizeGasOrder(o, normalizedItems))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    if (Array.isArray(raw.customers)) {
      result.customers = raw.customers.map(normalizeGasCustomer);
    }
    if (Array.isArray(raw.stockHistory)) {
      result.stockHistory = raw.stockHistory
        .map(normalizeGasStockHistory)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    if (Array.isArray(raw.orderHistory)) {
      result.orderHistory = raw.orderHistory
        .map(normalizeGasOrderHistory)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    if (Array.isArray(raw.auditLogs)) {
      result.auditLogs = raw.auditLogs
        .map(normalizeGasAuditLog)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    if (Array.isArray(raw.supportMessages)) {
      result.supportMessages = raw.supportMessages
        .map(normalizeGasSupportMessage)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    if (Array.isArray(raw.adminUsers)) {
      result.adminUsers = raw.adminUsers.map(normalizeGasAdminUser);
    }
  }

  if (raw.settings && typeof raw.settings === 'object') {
    result.settings = normalizeGasSettings(raw.settings, prevState.settings);
  }

  return result;
}
