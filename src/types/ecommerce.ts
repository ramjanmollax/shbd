export type Lang = 'bn' | 'en';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentVerificationStatus = 'Unverified' | 'PendingVerification' | 'Verified' | 'Rejected' | 'Paid';

export type AdminRole =
  | 'owner'
  | 'super_admin'
  | 'manager'
  | 'order_manager'
  | 'product_manager'
  | 'content_manager'
  | 'staff';

export type CategoryColorKey = 'green' | 'orange' | 'pink' | 'purple' | 'teal' | 'amber';

export interface ProductInfoTimelineRow {
  id: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  isVisible: boolean;
  sortOrder: number;
}

export interface PackageSeedGuide {
  id: string;
  seedNameBn: string;
  seedNameEn: string;
  sortOrder: number;
  isVisible: boolean;
  rows: ProductInfoTimelineRow[];
}

export interface ProductInfoTabData {
  titleBn?: string;
  titleEn?: string;
  isVisible?: boolean;
  rows: ProductInfoTimelineRow[];
  packageSeedGuides?: PackageSeedGuide[];
}

export interface ProductInfoTabsConfig {
  details?: ProductInfoTabData;
  growing?: ProductInfoTabData;
  package?: ProductInfoTabData;
  reviewsEnabled?: boolean;
}

export interface ProductPackageOption {
  id: string;
  labelBn: string;
  labelEn: string;
  packCount: number;
  price: number;
  regularPrice?: number | null;
  freeDelivery?: boolean;
}

export interface FooterQuickLink {
  id: string;
  labelBn: string;
  labelEn: string;
  path: string;
  isVisible: boolean;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  previousSlugs?: string[];
  nameBn: string;
  nameEn: string;
  categoryId: string;
  subcategoryBn?: string;
  subcategoryEn?: string;
  regularPrice: number;
  salePrice?: number | null;
  stockQty: number;
  reservedQty: number;
  lowStockThreshold: number;
  images: string[];
  imagePublicIds?: string[];
  descriptionBn: string;
  descriptionEn: string;
  highlightsBn?: string[];
  highlightsEn?: string[];
  packages?: ProductPackageOption[];
  infoTabs?: ProductInfoTabsConfig;
  freeDelivery?: boolean;
  seedVarietyBn?: string;
  seedVarietyEn?: string;
  harvestTimeBn?: string;
  harvestTimeEn?: string;
  growingLocationBn?: string;
  growingLocationEn?: string;
  seedQuantityBn?: string;
  seedQuantityEn?: string;
  plantingSeasonBn?: string;
  plantingSeasonEn?: string;
  germinationRate?: string;
  germinationDays?: string;
  growingInstructionsBn?: string;
  growingInstructionsEn?: string;
  deliveryChargeOverride?: number | null;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isSeasonal: boolean;
  isVisible: boolean;
  isArchived: boolean;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  descriptionEn: string;
  image: string;
  imagePublicId?: string;
  parentId?: string | null;
  subcategories?: { bn: string; en: string }[];
  colorKey?: CategoryColorKey;
  isPopular?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  sortOrder: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  sku: string;
  nameBn: string;
  nameEn: string;
  packageId?: string;
  packageLabelBn?: string;
  packageLabelEn?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  image?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  district: string;
  upazila: string;
  addressDetail: string;
  deliveryZoneId: string;
  deliveryOptionLabel: string;
  paymentMethodId: string;
  paymentMethodName: string;
  transactionId?: string;
  paymentStatus: PaymentVerificationStatus;
  status: OrderStatus;
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryCharge: number;
  grandTotal: number;
  customerNote?: string;
  adminNote?: string;
  courierName?: string;
  courierTrackingNumber?: string;
  courierTrackingUrl?: string;
  items: OrderItem[];
  isDuplicateSuspect?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  email?: string;
  name: string;
  phone: string;
  googleSub?: string;
  totalOrders: number;
  totalSpent: number;
  notes?: string;
  status?: 'Active' | 'VIP' | 'Flagged';
  createdAt: string;
  updatedAt: string;
}

export interface SavedAddress {
  id: string;
  customerId: string;
  label: string;
  recipientName: string;
  phone: string;
  district: string;
  upazila: string;
  addressDetail: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockHistoryEntry {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  delta: number;
  previousQty: number;
  newQty: number;
  reason: 'Initial' | 'OrderPlaced' | 'OrderCancelled' | 'OrderReturned' | 'ManualAdjustment' | 'Restock';
  referenceId?: string;
  actor: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed' | 'free_delivery';
  value: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  usageLimit: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  descriptionBn: string;
  descriptionEn: string;
  createdAt: string;
  updatedAt: string;
}

export interface Promotion {
  id: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  type: 'flash_sale' | 'seasonal_offer' | 'combo_deal' | 'free_delivery';
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  targetCategoryId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Banner {
  id: string;
  placement: 'hero' | 'promo';
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  ctaTextBn: string;
  ctaTextEn: string;
  ctaLink: string;
  image: string;
  mobileImage?: string;
  imagePublicId?: string;
  startDate?: string;
  endDate?: string;
  sortOrder: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  orderId: string;
  customerName: string;
  customerPhoneMasked: string;
  rating: number;
  comment: string;
  adminReply?: string;
  isVerifiedPurchase: boolean;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryZone {
  id: string;
  nameBn: string;
  nameEn: string;
  districts: string[];
  charge: number;
  estimatedDaysBn: string;
  estimatedDaysEn: string;
  freeDeliveryMinOrder?: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentMethod {
  id: string;
  code: 'cod' | 'bkash' | 'nagad' | 'rocket' | 'gateway';
  nameBn: string;
  nameEn: string;
  accountNumber?: string;
  accountType?: string;
  instructionsBn: string;
  instructionsEn: string;
  icon?: string;
  requiresTransactionId: boolean;
  isEnabled: boolean;
  sortOrder: number;
}

export interface HomepageSectionConfig {
  id: string;
  key:
    | 'hero_slider'
    | 'benefits_strip'
    | 'popular_categories'
    | 'featured_combos'
    | 'best_sellers'
    | 'promo_banners'
    | 'vegetable_seeds'
    | 'fruit_seeds'
    | 'flower_seeds'
    | 'new_arrivals'
    | 'seasonal_recommendations'
    | 'customer_reviews'
    | 'gardening_guides'
    | 'faq_section'
    | 'contact_support';
  titleBn: string;
  titleEn: string;
  subtitleBn?: string;
  subtitleEn?: string;
  bgColor?: string;
  textColor?: string;
  cardLimit?: number;
  showViewAll?: boolean;
  sortOrder: number;
  isVisible: boolean;
}

export interface PolicyPage {
  id: string;
  slug: 'return-refund' | 'privacy' | 'terms';
  titleBn: string;
  titleEn: string;
  contentBn: string;
  contentEn: string;
  updatedAt: string;
}

export interface FAQItem {
  id: string;
  questionBn: string;
  questionEn: string;
  answerBn: string;
  answerEn: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface GardeningGuide {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  contentBn: string;
  contentEn: string;
  readTimeMinutes: number;
  seasonBn: string;
  seasonEn: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface OrderHistoryEntry {
  id: string;
  orderId: string;
  previousStatus?: OrderStatus;
  newStatus: OrderStatus;
  note: string;
  actor: string;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied' | 'Closed';
  createdAt: string;
}

export interface HeaderNavItem {
  id: string;
  labelBn: string;
  labelEn: string;
  path: string;
  isVisible: boolean;
}

export interface StorefrontMasterConfig {
  orderForm: {
    headerTitleBn: string;
    headerTitleEn: string;
    headerSubtitleBn: string;
    headerSubtitleEn: string;
    codBadgeBn: string;
    codBadgeEn: string;
    headerGradientFrom: string;
    headerGradientTo: string;
    confirmButtonTextBn: string;
    confirmButtonTextEn: string;
    confirmButtonGradientFrom: string;
    confirmButtonGradientTo: string;
    confirmButtonShimmer: boolean;
    showOrderNote: boolean;
    showCallToOrder: boolean;
    deliveryAssuranceBn: string;
    deliveryAssuranceEn: string;
    instructionsBn: string;
    instructionsEn: string;
    confirmationMessageBn: string;
    confirmationMessageEn: string;
  };
  productDetails: {
    showRelatedProducts: boolean;
    showTrustBadges: boolean;
    showInfoTabs: boolean;
    timelineAccentColor: string;
    detailsTabTitleBn: string;
    detailsTabTitleEn: string;
    detailsTabVisible: boolean;
    growingTabTitleBn: string;
    growingTabTitleEn: string;
    growingTabVisible: boolean;
    packageTabTitleBn: string;
    packageTabTitleEn: string;
    packageTabVisible: boolean;
    reviewsTabTitleBn: string;
    reviewsTabTitleEn: string;
    reviewsTabVisible: boolean;
  };
  checkout: {
    couponSystemEnabled: boolean;
    deliveryServiceEnabled: boolean;
    nationwideDeliveryCharge: number;
    nationwideDeliveryLabelBn: string;
    nationwideDeliveryLabelEn: string;
    estimatedDeliveryTimeBn: string;
    estimatedDeliveryTimeEn: string;
    deliveryInstructionsBn: string;
    deliveryInstructionsEn: string;
    freeDeliveryEnabled: boolean;
  };
  productListing: {
    showCategoryFilter: boolean;
    showSorting: boolean;
    showStockFilter: boolean;
    showPriceFilter: boolean;
    showProductCount: boolean;
    showInPageSearch: boolean;
    filterBgColor: string;
  };
  productCard: {
    showDiscountBadge: boolean;
    showWishlist: boolean;
    showCategoryName: boolean;
    showStockLabel: boolean;
    showPreviousPrice: boolean;
    showDuplicateDiscountBadge: boolean;
    cartButtonTextBn: string;
    cartButtonTextEn: string;
    buyNowButtonTextBn: string;
    buyNowButtonTextEn: string;
    buyNowGradientFrom: string;
    buyNowGradientTo: string;
    shimmerEnabled: boolean;
    imageRatio: '1:1' | '4:3' | '4:5';
    cardRadius: 'sm' | 'md' | 'lg' | 'xl';
    gridColumnsDesktop: number;
    gridColumnsTablet: number;
    gridColumnsMobile: number;
  };
  popularCategories: {
    enabled: boolean;
    sectionTitleBn: string;
    sectionTitleEn: string;
    showViewAll: boolean;
    viewAllTextBn: string;
    viewAllTextEn: string;
    categoryIds: string[];
    sectionBg: string;
  };
  categoryTabs: {
    enabled: boolean;
    categoryIds: string[];
    activeBgColor: string;
    inactiveBgColor: string;
    textColor: string;
    borderColor: string;
    borderRadius: number;
    fontSize: number;
    tabSpacing: number;
  };
  appearance: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    canvasBg: string;
    cardBg: string;
    pastelBg: string;
    textColor: string;
    headingColor: string;
    borderColor: string;
    borderRadius: 'sm' | 'md' | 'lg' | 'xl';
    shadowLevel: 'none' | 'soft' | 'elevated';
    fontScale: number;
    headingScale: number;
    buttonSize: 'sm' | 'md' | 'lg';
    sectionSpacing: 'compact' | 'normal' | 'relaxed';
    cardGap: 'compact' | 'normal' | 'relaxed';
    animationsEnabled: boolean;
    shimmerEnabled: boolean;
  };
  header: {
    showSearchBar: boolean;
    showLanguageSwitcher: boolean;
    showWishlist: boolean;
    showCart: boolean;
    showAccount: boolean;
    stickyHeader: boolean;
    headerBg: string;
    navItems: HeaderNavItem[];
  };
  popup: {
    image: string;
    buttonTextBn: string;
    buttonTextEn: string;
    buttonLink: string;
    bgColor: string;
    delaySeconds: number;
    frequency: 'once_session' | 'once_day' | 'always';
    showMobile: boolean;
    showDesktop: boolean;
    startDate: string;
    endDate: string;
  };
  marketing: {
    consentRequired: boolean;
    dedupePurchaseEvents: boolean;
  };
}

export interface StoreSettings {
  brandNameBn: string;
  brandNameEn: string;
  taglineBn: string;
  taglineEn: string;
  logoUrl: string;
  faviconUrl: string;
  announcementEnabled: boolean;
  announcementBn: string;
  announcementEn: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  buyNowLabelBn: string;
  buyNowLabelEn: string;
  addToCartLabelBn: string;
  addToCartLabelEn: string;
  freeDeliveryThreshold: number;
  supportPhone: string;
  whatsappNumber: string;
  messengerUrl: string;
  supportEmail: string;
  businessAddressBn: string;
  businessAddressEn: string;
  businessHoursBn: string;
  businessHoursEn: string;
  facebookUrl: string;
  youtubeUrl: string;
  telegramUrl?: string;
  tiktokUrl?: string;
  footerTaglineBn?: string;
  footerTaglineEn?: string;
  footerAboutBn: string;
  footerAboutEn: string;
  footerShowBrand?: boolean;
  footerShowQuickLinks?: boolean;
  footerShowSocial?: boolean;
  footerShowTrust?: boolean;
  footerShowCopyright?: boolean;
  footerReturnLabelBn?: string;
  footerReturnLabelEn?: string;
  footerCopyrightBn?: string;
  footerCopyrightEn?: string;
  footerQuickLinks?: FooterQuickLink[];
  popupEnabled: boolean;
  popupTitleBn: string;
  popupTitleEn: string;
  popupBodyBn: string;
  popupBodyEn: string;
  popupCouponCode: string;
  maintenanceMode: boolean;
  maintenanceMessageBn: string;
  maintenanceMessageEn: string;
  metaPixelId: string;
  metaPixelEnabled: boolean;
  ga4Id: string;
  ga4Enabled: boolean;
  gtmId: string;
  gtmEnabled: boolean;
  searchConsoleVerification: string;
  gasApiUrl: string;
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
  googleClientId: string;
  schemaVersion: string;
  lastBackupAt?: string;
  storefrontConfig?: StorefrontMasterConfig;
}

export interface CartItem {
  productId: string;
  quantity: number;
  packageId?: string;
}

export interface CheckoutPayload {
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  district: string;
  upazila: string;
  addressDetail: string;
  deliveryZoneId: string;
  paymentMethodId: string;
  transactionId?: string;
  couponCode?: string;
  customerNote?: string;
  customerId?: string;
  items: { productId: string; quantity: number; packageId?: string }[];
}

export interface ApiResponse<T> {
  ok: boolean;
  version: string;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  timestamp: string;
}

export interface StoreStateSnapshot {
  products: Product[];
  categories: Category[];
  orders: Order[];
  customers: Customer[];
  addresses: SavedAddress[];
  stockHistory: StockHistoryEntry[];
  coupons: Coupon[];
  promotions: Promotion[];
  banners: Banner[];
  reviews: Review[];
  deliveryZones: DeliveryZone[];
  paymentMethods: PaymentMethod[];
  homepageSections: HomepageSectionConfig[];
  policies: PolicyPage[];
  faqs: FAQItem[];
  guides: GardeningGuide[];
  adminUsers: AdminUser[];
  auditLogs: AuditLog[];
  orderHistory: OrderHistoryEntry[];
  supportMessages: SupportMessage[];
  settings: StoreSettings;
}
