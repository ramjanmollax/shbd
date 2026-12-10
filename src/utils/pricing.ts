import type {
  CartItem,
  Coupon,
  DeliveryZone,
  Product,
  ProductPackageOption,
} from '../types/ecommerce';

export interface PriceBreakdown {
  subtotal: number;
  productDiscountTotal: number;
  couponDiscount: number;
  deliveryCharge: number;
  grandTotal: number;
  appliedCouponCode?: string;
  couponError?: string;
  freeDeliveryApplied: boolean;
}

export interface ResolvedProductPricing {
  unitPrice: number;
  regularPrice: number;
  discountPct: number;
  packCount: number;
  packageOption?: ProductPackageOption;
}

export function getCartItemKey(productId: string, packageId?: string): string {
  return packageId ? `${productId}::${packageId}` : productId;
}

export function getEffectivePrice(product: Pick<Product, 'regularPrice' | 'salePrice'>): number {
  if (
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < product.regularPrice
  ) {
    return product.salePrice;
  }
  return product.regularPrice;
}

export function getDiscountPercent(product: Pick<Product, 'regularPrice' | 'salePrice'>): number {
  const effective = getEffectivePrice(product);
  if (effective >= product.regularPrice || product.regularPrice <= 0) return 0;
  return Math.round(((product.regularPrice - effective) / product.regularPrice) * 100);
}

export function resolveProductPricing(
  product: Pick<Product, 'regularPrice' | 'salePrice' | 'packages'>,
  packageId?: string
): ResolvedProductPricing {
  if (packageId && Array.isArray(product.packages) && product.packages.length > 0) {
    const pkg = product.packages.find((p) => p.id === packageId && p.price > 0);
    if (pkg) {
      const packCount = Math.max(1, Math.round(pkg.packCount || 1));
      const baseRegular =
        typeof pkg.regularPrice === 'number' && pkg.regularPrice > pkg.price
          ? pkg.regularPrice
          : product.regularPrice * packCount > pkg.price
            ? product.regularPrice * packCount
            : pkg.price;
      const discountPct =
        baseRegular > pkg.price && baseRegular > 0
          ? Math.round(((baseRegular - pkg.price) / baseRegular) * 100)
          : 0;
      return {
        unitPrice: pkg.price,
        regularPrice: baseRegular,
        discountPct,
        packCount,
        packageOption: pkg,
      };
    }
  }
  const unitPrice = getEffectivePrice(product);
  return {
    unitPrice,
    regularPrice: product.regularPrice,
    discountPct: getDiscountPercent(product),
    packCount: 1,
  };
}

export function resolveDeliveryZoneForDistrict(
  districtName: string,
  zones: DeliveryZone[],
  preferredZoneId?: string
): DeliveryZone | undefined {
  const activeZones = zones.filter((z) => z.isActive);
  if (preferredZoneId) {
    const match = activeZones.find((z) => z.id === preferredZoneId);
    if (match) return match;
  }
  const byDistrict = activeZones.find((z) =>
    z.districts.some((d) => d.toLowerCase() === districtName.trim().toLowerCase())
  );
  if (byDistrict) return byDistrict;
  return activeZones.find((z) => z.districts.includes('*')) ?? activeZones[0];
}

export function evaluateCoupon(
  couponCode: string | undefined,
  subtotal: number,
  coupons: Coupon[],
  nowMs: number = Date.now()
): { coupon?: Coupon; discount: number; grantsFreeDelivery: boolean; error?: string } {
  const normalizedCode = (couponCode ?? '').trim().toUpperCase();
  if (!normalizedCode) {
    return { discount: 0, grantsFreeDelivery: false };
  }

  const coupon = coupons.find((c) => c.code.toUpperCase() === normalizedCode);
  if (!coupon || !coupon.isActive) {
    return { discount: 0, grantsFreeDelivery: false, error: 'Invalid or inactive coupon code' };
  }

  const startMs = Date.parse(coupon.startDate);
  const endMs = Date.parse(coupon.endDate);
  if (!Number.isNaN(startMs) && nowMs < startMs) {
    return { discount: 0, grantsFreeDelivery: false, error: 'Coupon is not active yet' };
  }
  if (!Number.isNaN(endMs) && nowMs > endMs) {
    return { discount: 0, grantsFreeDelivery: false, error: 'Coupon has expired' };
  }

  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { discount: 0, grantsFreeDelivery: false, error: 'Coupon usage limit reached' };
  }

  if (subtotal < coupon.minOrderAmount) {
    return {
      discount: 0,
      grantsFreeDelivery: false,
      error: `Minimum order ৳${coupon.minOrderAmount} required`,
    };
  }

  if (coupon.type === 'free_delivery') {
    return { coupon, discount: 0, grantsFreeDelivery: true };
  }

  let discount =
    coupon.type === 'percentage'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.round(coupon.value);

  if (coupon.maxDiscountAmount && coupon.maxDiscountAmount > 0) {
    discount = Math.min(discount, coupon.maxDiscountAmount);
  }
  discount = Math.max(0, Math.min(discount, subtotal));

  return { coupon, discount, grantsFreeDelivery: false };
}

export function calculateCartTotals(params: {
  items: CartItem[];
  products: Product[];
  district: string;
  zones: DeliveryZone[];
  preferredZoneId?: string;
  coupons: Coupon[];
  couponCode?: string;
  couponSystemEnabled?: boolean;
  globalFreeDeliveryThreshold: number;
  nationwideDeliveryCharge?: number | null;
  freeDeliveryEnabled?: boolean;
  deliveryServiceEnabled?: boolean;
  nowMs?: number;
}): PriceBreakdown {
  const {
    items,
    products,
    district,
    zones,
    preferredZoneId,
    coupons,
    couponCode,
    couponSystemEnabled = true,
    globalFreeDeliveryThreshold,
    nationwideDeliveryCharge,
    freeDeliveryEnabled = true,
    deliveryServiceEnabled = true,
    nowMs = Date.now(),
  } = params;

  let subtotal = 0;
  let productDiscountTotal = 0;
  let productOverrideCharge: number | null = null;
  let hasItemFreeDelivery = false;

  for (const item of items) {
    if (item.quantity <= 0) continue;
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;

    const resolved = resolveProductPricing(product, item.packageId);
    subtotal += resolved.unitPrice * item.quantity;
    if (resolved.unitPrice < resolved.regularPrice) {
      productDiscountTotal += (resolved.regularPrice - resolved.unitPrice) * item.quantity;
    }
    if (product.freeDelivery || resolved.packageOption?.freeDelivery) {
      hasItemFreeDelivery = true;
    }
    if (typeof product.deliveryChargeOverride === 'number' && product.deliveryChargeOverride >= 0) {
      productOverrideCharge =
        productOverrideCharge === null
          ? product.deliveryChargeOverride
          : Math.min(productOverrideCharge, product.deliveryChargeOverride);
    }
  }

  const couponResult = couponSystemEnabled
    ? evaluateCoupon(couponCode, subtotal, coupons, nowMs)
    : { discount: 0, grantsFreeDelivery: false };

  const zone = resolveDeliveryZoneForDistrict(district, zones, preferredZoneId);

  let baseDelivery =
    typeof nationwideDeliveryCharge === 'number' && nationwideDeliveryCharge >= 0
      ? nationwideDeliveryCharge
      : zone
        ? zone.charge
        : 60;

  if (productOverrideCharge !== null) {
    baseDelivery = productOverrideCharge;
  }

  const zoneFreeThreshold = zone?.freeDeliveryMinOrder ?? null;
  const thresholdToUse =
    typeof nationwideDeliveryCharge === 'number'
      ? globalFreeDeliveryThreshold
      : zoneFreeThreshold && zoneFreeThreshold > 0
        ? zoneFreeThreshold
        : globalFreeDeliveryThreshold;

  const freeByThreshold =
    freeDeliveryEnabled && thresholdToUse > 0 && subtotal >= thresholdToUse;
  const freeByItem = freeDeliveryEnabled && hasItemFreeDelivery;
  const freeByCoupon = freeDeliveryEnabled && couponResult.grantsFreeDelivery;
  const freeDeliveryApplied =
    subtotal === 0 ||
    !deliveryServiceEnabled ||
    freeByThreshold ||
    freeByItem ||
    freeByCoupon;

  const deliveryCharge = freeDeliveryApplied ? 0 : baseDelivery;
  const grandTotal = Math.max(0, subtotal - couponResult.discount + deliveryCharge);

  return {
    subtotal,
    productDiscountTotal,
    couponDiscount: couponResult.discount,
    deliveryCharge,
    grandTotal,
    appliedCouponCode: couponResult.coupon?.code,
    couponError: couponResult.error,
    freeDeliveryApplied,
  };
}
