import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Minus,
  Navigation,
  Phone,
  PhoneCall,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  User,
  Zap,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BANGLADESH_DISTRICTS } from '../../data/bangladeshGeo';
import { trackStoreEvent } from '../../utils/analytics';
import { formatBDT, formatCount, t } from '../../utils/formatters';
import {
  calculateCartTotals,
  getCartItemKey,
  resolveProductPricing,
} from '../../utils/pricing';
import { isValidTransactionId, normalizeBangladeshPhone } from '../../utils/validation';
import { PremiumSelect } from '../common/PremiumSelect';
import { SafeImage } from '../common/SafeImage';

export const CheckoutPage: React.FC = () => {
  const {
    state,
    storefrontConfig,
    lang,
    cart,
    updateCartQty,
    navigate,
    appliedCouponCode,
    setAppliedCouponCode,
    selectedDistrict,
    setSelectedDistrict,
    placeOrder,
    customerSession,
    lastConfirmedOrder,
  } = useStore();

  const orderFormCfg = storefrontConfig.orderForm;
  const checkoutCfg = storefrontConfig.checkout;
  const couponEnabled = checkoutCfg.couponSystemEnabled === true;
  const deliveryServiceEnabled = checkoutCfg.deliveryServiceEnabled !== false;

  const [customerName, setCustomerName] = useState(customerSession?.name || '');
  const [customerPhone, setCustomerPhone] = useState(customerSession?.phone || '');
  const [district, setDistrict] = useState(selectedDistrict || 'Dhaka');
  const [upazila, setUpazila] = useState('Mirpur');
  const [addressDetail, setAddressDetail] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [couponInput, setCouponInput] = useState(appliedCouponCode);
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    address?: string;
    trxId?: string;
  }>({});
  const [idempotencyKey] = useState(
    () => `idem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );

  const enabledPayments = useMemo(
    () => state.paymentMethods.filter((m) => m.isEnabled).sort((a, b) => a.sortOrder - b.sortOrder),
    [state.paymentMethods]
  );

  const [paymentMethodId, setPaymentMethodId] = useState<string>(enabledPayments[0]?.id || '');

  // Keep selected payment method always valid against enabled list
  useEffect(() => {
    if (enabledPayments.length === 0) {
      setPaymentMethodId('');
      return;
    }
    if (!enabledPayments.some((m) => m.id === paymentMethodId)) {
      setPaymentMethodId(enabledPayments[0].id);
    }
  }, [enabledPayments, paymentMethodId]);

  const districtObj = useMemo(
    () => BANGLADESH_DISTRICTS.find((d) => d.nameEn === district) || BANGLADESH_DISTRICTS[0],
    [district]
  );

  // Single nationwide zone ID (no customer zone radio selector)
  const nationwideZoneId = useMemo(() => {
    const activeNationwide =
      state.deliveryZones.find((z) => z.id === 'zone_nationwide' && z.isActive) ||
      state.deliveryZones.find((z) => z.isActive);
    return activeNationwide?.id || 'zone_nationwide';
  }, [state.deliveryZones]);

  useEffect(() => {
    setSelectedDistrict(district);
    if (!districtObj.upazilas.includes(upazila)) {
      setUpazila(districtObj.upazilas[0] || '');
    }
  }, [district, districtObj, setSelectedDistrict, upazila]);

  useEffect(() => {
    if (cart.length === 0) return;
    const contents = cart
      .map((item) => {
        const prod = state.products.find((p) => p.id === item.productId);
        if (!prod) return null;
        const pricing = resolveProductPricing(prod, item.packageId);
        return {
          id: prod.id,
          quantity: item.quantity,
          item_price: pricing.unitPrice,
        };
      })
      .filter((x): x is { id: string; quantity: number; item_price: number } => Boolean(x));

    const contentIds = Array.from(new Set(contents.map((c) => c.id)));
    const totalValue = contents.reduce((sum, c) => sum + c.item_price * c.quantity, 0);
    const totalQty = contents.reduce((sum, c) => sum + c.quantity, 0);

    trackStoreEvent(
      'InitiateCheckout',
      {
        content_type: 'product',
        content_ids: contentIds,
        contents,
        num_items: totalQty,
        value: totalValue,
        currency: 'BDT',
      },
      state.settings
    );
  }, [cart, state.products, state.settings]);

  const totals = useMemo(
    () =>
      calculateCartTotals({
        items: cart,
        products: state.products,
        district,
        zones: state.deliveryZones,
        preferredZoneId: nationwideZoneId,
        coupons: state.coupons,
        couponCode: couponEnabled ? appliedCouponCode : '',
        couponSystemEnabled: couponEnabled,
        globalFreeDeliveryThreshold: state.settings.freeDeliveryThreshold,
        nationwideDeliveryCharge: checkoutCfg.nationwideDeliveryCharge,
        freeDeliveryEnabled: checkoutCfg.freeDeliveryEnabled,
        deliveryServiceEnabled,
      }),
    [
      cart,
      state.products,
      district,
      state.deliveryZones,
      nationwideZoneId,
      state.coupons,
      couponEnabled,
      appliedCouponCode,
      state.settings.freeDeliveryThreshold,
      checkoutCfg.nationwideDeliveryCharge,
      checkoutCfg.freeDeliveryEnabled,
      deliveryServiceEnabled,
    ]
  );

  const selectedPayment = enabledPayments.find((m) => m.id === paymentMethodId) || enabledPayments[0];
  const isSingleCodOnly = enabledPayments.length === 1 && enabledPayments[0].code === 'cod';
  const canSubmit = deliveryServiceEnabled && enabledPayments.length > 0 && !submitting;

  // Saved addresses quick fill
  const savedAddresses = useMemo(
    () => (customerSession ? state.addresses.filter((a) => a.customerId === customerSession.id) : []),
    [customerSession, state.addresses]
  );

  if (lastConfirmedOrder && cart.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-3 py-5 sm:py-8 pb-16">
        <div className="shbd-card rounded-2xl overflow-hidden">
          <div
            className="px-5 py-5 text-center text-white"
            style={{
              background: `linear-gradient(135deg, ${orderFormCfg.headerGradientFrom} 0%, ${orderFormCfg.headerGradientTo} 100%)`,
            }}
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-white/18 backdrop-blur-xs text-amber-300 flex items-center justify-center mb-2.5 shadow-sm">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold text-white">
              {lang === 'bn' ? 'আপনার অর্ডার সফলভাবে গৃহীত হয়েছে!' : 'Order Confirmed Successfully!'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-50/95 mt-1 max-w-md mx-auto">
              {t(orderFormCfg.confirmationMessageBn, orderFormCfg.confirmationMessageEn, lang)}
            </p>
          </div>

          <div className="p-4 sm:p-6 text-center">
            <p className="text-xs sm:text-sm text-slate-600">
              {lang === 'bn' ? 'অর্ডার নম্বর:' : 'Order ID:'}{' '}
              <strong className="font-mono-num text-[#0B5B2A] bg-[#E8F8EE] px-2.5 py-0.5 rounded-lg border border-emerald-200">
                {lastConfirmedOrder.orderNumber}
              </strong>
            </p>

            <div className="mt-4 shbd-band-sun rounded-xl p-3.5 sm:p-4 text-left text-xs sm:text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-600">{lang === 'bn' ? 'গ্রাহকের নাম' : 'Customer'}</span>
                <span className="font-bold text-slate-900">{lastConfirmedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{lang === 'bn' ? 'মোবাইল' : 'Phone'}</span>
                <span className="font-mono-num font-semibold">{lastConfirmedOrder.customerPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{lang === 'bn' ? 'ডেলিভারি এলাকা' : 'Delivery Area'}</span>
                <span className="font-semibold">
                  {lastConfirmedOrder.upazila}, {lastConfirmedOrder.district}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}</span>
                <span className="font-semibold">{lastConfirmedOrder.paymentMethodName}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-amber-300/60 font-extrabold text-slate-900 tabular-nums">
                <span>{lang === 'bn' ? 'সর্বমোট বিল' : 'Grand Total'}</span>
                <span className="text-[#0B5B2A]">{formatBDT(lastConfirmedOrder.grandTotal, lang)}</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  navigate(`/track-order?order=${encodeURIComponent(lastConfirmedOrder.orderNumber)}`)
                }
                className="btn-shimmer-emerald h-10 px-5 rounded-xl text-xs sm:text-sm font-bold"
              >
                {lang === 'bn' ? 'অর্ডার ট্র্যাক করুন' : 'Track This Order'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/catalog')}
                className="btn-cart-outline h-10 px-5 rounded-xl text-xs sm:text-sm font-bold"
              >
                {lang === 'bn' ? 'আরও কেনাকাটা করুন' : 'Continue Shopping'}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-3 py-8 sm:py-12 text-center">
        <div className="shbd-band-sun rounded-2xl p-6 sm:p-8">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#0B5B2A] text-white flex items-center justify-center mb-3 shadow-sm">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#78350F]">
            {lang === 'bn' ? 'অর্ডারের জন্য কার্টে কোনো পণ্য নেই' : 'Your cart is empty'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {lang === 'bn'
              ? 'পছন্দের বীজ কার্টে যোগ করে ৩০ সেকেন্ডে অর্ডার করুন।'
              : 'Add your favorite seeds to the cart and order in 30 seconds.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/catalog')}
            className="btn-shimmer-emerald mt-4 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold"
          >
            {lang === 'bn' ? 'বীজ দেখুন' : 'Browse Seeds'}
          </button>
        </div>
      </main>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !selectedPayment) return;
    setErrorMsg(null);

    const nextFieldErrors: typeof fieldErrors = {};
    if (customerName.trim().length < 2) {
      nextFieldErrors.name =
        lang === 'bn' ? 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' : 'Please enter your full name.';
    }

    const phoneCheck = normalizeBangladeshPhone(customerPhone);
    if (!phoneCheck.valid) {
      nextFieldErrors.phone =
        lang === 'bn'
          ? 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
          : 'Enter a valid 11-digit BD mobile number (e.g. 017XXXXXXXX).';
    }

    if (addressDetail.trim().length < 5) {
      nextFieldErrors.address =
        lang === 'bn'
          ? 'ডেলিভারির জন্য বিস্তারিত ঠিকানা লিখুন।'
          : 'Please provide your detailed delivery address.';
    }

    if (selectedPayment.requiresTransactionId && !isValidTransactionId(transactionId)) {
      nextFieldErrors.trxId =
        lang === 'bn'
          ? 'সঠিক Transaction ID (৬–২৪ অক্ষর/সংখ্যা) লিখুন।'
          : 'Enter a valid Transaction ID (6–24 characters).';
    }

    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) {
      setErrorMsg(
        nextFieldErrors.phone ||
          nextFieldErrors.name ||
          nextFieldErrors.address ||
          nextFieldErrors.trxId ||
          null
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await placeOrder({
        idempotencyKey,
        customerName: customerName.trim(),
        customerPhone: phoneCheck.normalized,
        district,
        upazila,
        addressDetail: addressDetail.trim(),
        deliveryZoneId: nationwideZoneId,
        paymentMethodId: selectedPayment.id,
        transactionId: selectedPayment.requiresTransactionId ? transactionId.trim() : undefined,
        couponCode: couponEnabled && appliedCouponCode ? appliedCouponCode : undefined,
        customerNote: customerNote.trim() || undefined,
      });

      if (!res.ok) {
        setErrorMsg(res.error || (lang === 'bn' ? 'অর্ডার সম্পন্ন করা যায়নি।' : 'Order could not be placed.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getPaymentTone = (pmId: string, selected: boolean) => {
    const id = pmId.toLowerCase();
    if (id.includes('bkash')) {
      return selected
        ? 'border-[#E2136E] bg-[#FFF0F6] ring-1 ring-[#E2136E]/20'
        : 'border-emerald-900/12 bg-white hover:border-[#E2136E]/50';
    }
    if (id.includes('nagad')) {
      return selected
        ? 'border-[#F05A22] bg-[#FFF4EE] ring-1 ring-[#F05A22]/20'
        : 'border-emerald-900/12 bg-white hover:border-[#F05A22]/50';
    }
    if (id.includes('rocket')) {
      return selected
        ? 'border-[#8C3494] bg-[#FBF2FC] ring-1 ring-[#8C3494]/20'
        : 'border-emerald-900/12 bg-white hover:border-[#8C3494]/50';
    }
    return selected
      ? 'border-[#15803D] bg-[#EAF8EE] ring-1 ring-[#15803D]/20'
      : 'border-emerald-900/12 bg-white hover:border-[#15803D]/50';
  };

  const supportPhoneDigits = (state.settings.supportPhone || '').replace(/[^\d+]/g, '');
  const confirmBtnText = t(
    orderFormCfg.confirmButtonTextBn,
    orderFormCfg.confirmButtonTextEn,
    lang
  );
  const customInstructions = t(orderFormCfg.instructionsBn, orderFormCfg.instructionsEn, lang).trim();

  return (
    <main className="w-full max-w-5xl mx-auto px-1.5 sm:px-5 py-2 sm:py-4 pb-16 md:pb-10 overflow-x-clip">
      {/* Main Unified Premium Order Form Shell */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-emerald-900/12 shadow-[0_10px_28px_-14px_rgba(6,59,31,0.22)]"
      >
        {/* Dark Green-to-Teal Gradient Header */}
        <div
          className="px-3 py-2.5 sm:px-5 sm:py-3.5 text-white relative overflow-hidden"
          style={{
            background: `linear-gradient(125deg, ${orderFormCfg.headerGradientFrom} 0%, ${orderFormCfg.headerGradientTo} 100%)`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[15px] sm:text-lg font-extrabold tracking-tight text-white leading-tight truncate">
                  {t(orderFormCfg.headerTitleBn, orderFormCfg.headerTitleEn, lang)}
                </h1>
                <p className="text-[10.5px] sm:text-xs text-emerald-50/90 mt-0.5 leading-snug line-clamp-1">
                  {t(orderFormCfg.headerSubtitleBn, orderFormCfg.headerSubtitleEn, lang)}
                </p>
              </div>
            </div>

            {enabledPayments.some((m) => m.code === 'cod') && (
              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] sm:text-[11px] font-bold text-amber-200 whitespace-nowrap">
                <Banknote className="w-3 h-3 shrink-0" />
                {t(orderFormCfg.codBadgeBn, orderFormCfg.codBadgeEn, lang)}
              </span>
            )}
          </div>

          {/* Compact 3-Step Indicator Strip */}
          <div className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between sm:justify-start sm:gap-5 text-[10.5px] sm:text-xs font-semibold text-emerald-50/95">
            <span className="inline-flex items-center gap-1 min-w-0">
              <span className="w-4.5 h-4.5 rounded-full bg-amber-300 text-[#083E1E] text-[10px] font-extrabold inline-flex items-center justify-center shrink-0">
                {lang === 'bn' ? '১' : '1'}
              </span>
              <span className="truncate">{lang === 'bn' ? 'নাম' : 'Name'}</span>
            </span>
            <span className="text-white/35 shrink-0" aria-hidden="true">
              •
            </span>
            <span className="inline-flex items-center gap-1 min-w-0">
              <span className="w-4.5 h-4.5 rounded-full bg-amber-300 text-[#083E1E] text-[10px] font-extrabold inline-flex items-center justify-center shrink-0">
                {lang === 'bn' ? '২' : '2'}
              </span>
              <span className="truncate">{lang === 'bn' ? 'ফোন' : 'Phone'}</span>
            </span>
            <span className="text-white/35 shrink-0" aria-hidden="true">
              •
            </span>
            <span className="inline-flex items-center gap-1 min-w-0">
              <span className="w-4.5 h-4.5 rounded-full bg-amber-300 text-[#083E1E] text-[10px] font-extrabold inline-flex items-center justify-center shrink-0">
                {lang === 'bn' ? '৩' : '3'}
              </span>
              <span className="truncate">{lang === 'bn' ? 'ঠিকানা' : 'Address'}</span>
            </span>
          </div>
        </div>

        {/* Service Alerts if Admin disabled Delivery or all Payments */}
        {(!deliveryServiceEnabled || enabledPayments.length === 0) && (
          <div
            role="alert"
            className="mx-2.5 sm:mx-5 mt-2.5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <div className="min-w-0">
              {!deliveryServiceEnabled
                ? lang === 'bn'
                  ? 'দুঃখিত, এই মুহূর্তে ডেলিভারি সার্ভিস সাময়িকভাবে বন্ধ রয়েছে। অনুগ্রহ করে পরে চেষ্টা করুন অথবা আমাদের হটলাইনে যোগাযোগ করুন।'
                  : 'Delivery service is temporarily paused. Please try again later or contact our support hotline.'
                : lang === 'bn'
                  ? 'দুঃখিত, বর্তমানে কোনো পেমেন্ট মেথড সক্রিয় নেই। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।'
                  : 'No payment methods are currently enabled. Please contact store support.'}
            </div>
          </div>
        )}

        {/* Saved Addresses Quick Fill */}
        {savedAddresses.length > 0 && (
          <div className="mx-2.5 sm:mx-5 mt-2.5 shbd-band-sun rounded-xl p-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#78350F]">
              {lang === 'bn' ? 'সংরক্ষিত ঠিকানা:' : 'Saved Addresses:'}
            </span>
            {savedAddresses.map((addr) => (
              <button
                key={addr.id}
                type="button"
                onClick={() => {
                  setCustomerName(addr.recipientName);
                  setCustomerPhone(addr.phone);
                  setDistrict(addr.district);
                  setUpazila(addr.upazila);
                  setAddressDetail(addr.addressDetail);
                  setFieldErrors({});
                }}
                className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 text-[11px] font-semibold text-slate-800 hover:border-[#15803D]"
              >
                {addr.label} ({addr.district})
              </button>
            ))}
          </div>
        )}

        {customInstructions && (
          <div className="mx-2.5 sm:mx-5 mt-2.5 px-2.5 py-1.5 rounded-xl bg-[#ECFDF5] border border-emerald-200/80 text-xs text-[#065F46] font-medium">
            {customInstructions}
          </div>
        )}

        {/* Body Grid: Left Inputs + Right Order Summary & CTA */}
        <div className="p-2.5 sm:p-5 bg-gradient-to-b from-[#F5FBF7] via-[#F9FDFA] to-[#FFFFFF] grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-4 items-start">
          {/* Left Column: Customer Info, Address, Optional Multi-Payment */}
          <div className="min-w-0 w-full lg:col-span-7 space-y-2.5">
            {/* Customer & Delivery Address Inputs */}
            <div className="w-full min-w-0 rounded-xl sm:rounded-2xl bg-white border border-emerald-900/10 p-2.5 sm:p-4 shadow-2xs space-y-2.5">
              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="min-w-0">
                  <label
                    htmlFor="checkout-name"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#0F2E1D] mb-1"
                  >
                    <User className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    <span className="truncate">{lang === 'bn' ? 'আপনার নাম' : 'Your Full Name'}</span>
                    <span className="text-rose-500 shrink-0">*</span>
                  </label>
                  <div className="relative min-w-0">
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                      }}
                      placeholder={lang === 'bn' ? 'যেমন: মো. রাশেদ হাসান' : 'e.g. Rashed Hasan'}
                      className={`w-full h-10 px-3 rounded-xl border text-xs sm:text-sm transition-colors focus:outline-none focus:bg-white ${
                        fieldErrors.name
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                          : 'border-emerald-900/15 bg-[#F2FAF5] focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15'
                      }`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.name}</p>
                  )}
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="checkout-phone"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#0F2E1D] mb-1"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    <span className="truncate">{lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}</span>
                    <span className="text-rose-500 shrink-0">*</span>
                  </label>
                  <div
                    className={`w-full min-w-0 flex items-center rounded-xl border overflow-hidden transition-colors ${
                      fieldErrors.phone
                        ? 'border-rose-400 bg-rose-50/40 focus-within:border-rose-500 focus-within:ring-2 focus-within:ring-rose-200'
                        : 'border-emerald-900/15 bg-[#F2FAF5] focus-within:bg-white focus-within:border-[#15803D] focus-within:ring-2 focus-within:ring-[#15803D]/15'
                    }`}
                  >
                    <span className="px-2.5 h-10 inline-flex items-center text-xs font-extrabold font-mono-num text-[#0B5B2A] bg-[#E3F5EA] border-r border-emerald-900/10 select-none shrink-0">
                      +88
                    </span>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      placeholder="017XXXXXXXX"
                      className="flex-1 min-w-0 w-full h-10 px-2.5 bg-transparent text-xs sm:text-sm font-mono-num focus:outline-none"
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>

              {/* District & Upazila */}
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="checkout-district"
                    className="flex items-center gap-1 text-xs font-bold text-[#0F2E1D] mb-1"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                    <span className="truncate">{lang === 'bn' ? 'জেলা' : 'District'}</span>
                    <span className="text-rose-500 shrink-0">*</span>
                  </label>
                  <PremiumSelect
                    id="checkout-district"
                    ariaLabel={lang === 'bn' ? 'জেলা নির্বাচন করুন' : 'Select district'}
                    value={district}
                    onChange={setDistrict}
                    searchable
                    size="sm"
                    searchPlaceholder={lang === 'bn' ? 'জেলার নাম খুঁজুন...' : 'Search district...'}
                    options={BANGLADESH_DISTRICTS.map((d) => ({
                      value: d.nameEn,
                      label: lang === 'bn' ? `${d.nameBn} (${d.nameEn})` : d.nameEn,
                    }))}
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="checkout-upazila"
                    className="flex items-center gap-1 text-xs font-bold text-[#0F2E1D] mb-1"
                  >
                    <Navigation className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                    <span className="truncate">{lang === 'bn' ? 'উপজেলা / থানা' : 'Upazila'}</span>
                    <span className="text-rose-500 shrink-0">*</span>
                  </label>
                  <PremiumSelect
                    id="checkout-upazila"
                    ariaLabel={lang === 'bn' ? 'উপজেলা নির্বাচন করুন' : 'Select upazila'}
                    value={upazila}
                    onChange={setUpazila}
                    searchable={districtObj.upazilas.length > 6}
                    size="sm"
                    searchPlaceholder={lang === 'bn' ? 'উপজেলা খুঁজুন...' : 'Search upazila...'}
                    options={districtObj.upazilas.map((u) => ({
                      value: u,
                      label: u,
                    }))}
                  />
                </div>
              </div>

              {/* Full Address */}
              <div className="min-w-0">
                <label
                  htmlFor="checkout-address"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#0F2E1D] mb-1"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>{lang === 'bn' ? 'সম্পূর্ণ ঠিকানা (বাসা/রোড/গ্রাম/বাজার)' : 'Full Delivery Address'}</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  value={addressDetail}
                  onChange={(e) => {
                    setAddressDetail(e.target.value);
                    if (fieldErrors.address) setFieldErrors((p) => ({ ...p, address: undefined }));
                  }}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: বাসা-১২, রোড-৫, মিরপুর ১০ / গ্রাম ও বাজারের নাম'
                      : 'House, Road, Village or Nearby Landmark'
                  }
                  className={`w-full h-10 px-3 rounded-xl border text-xs sm:text-sm transition-colors focus:outline-none focus:bg-white ${
                    fieldErrors.address
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                      : 'border-emerald-900/15 bg-[#F2FAF5] focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15'
                  }`}
                />
                {fieldErrors.address && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">
                    {fieldErrors.address}
                  </p>
                )}
              </div>

              {/* Collapsible Optional Order Note */}
              {orderFormCfg.showOrderNote !== false && (
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => setNoteOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] hover:text-[#0B5B2A] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'bn'
                        ? 'অতিরিক্ত নোট যোগ করুন (ঐচ্ছিক)'
                        : 'Add Delivery Note (Optional)'}
                    </span>
                    {noteOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {noteOpen && (
                    <input
                      id="checkout-note"
                      type="text"
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'যেমন: ডেলিভারির আগে কল দিবেন / বিকেলের পর পাঠান'
                          : 'e.g. Call before delivery'
                      }
                      className="mt-2 w-full h-9 px-3 rounded-xl border border-teal-700/20 bg-[#F0FDFA] focus:bg-white text-xs sm:text-sm focus:outline-none focus:border-[#0F766E]"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Payment Method Selector — Hidden when only Cash on Delivery is enabled (COD auto-selected seamlessly) */}
            {enabledPayments.length > 0 && !isSingleCodOnly && (
              <div className="w-full min-w-0 rounded-xl sm:rounded-2xl bg-white border border-emerald-900/10 p-2.5 sm:p-4 shadow-2xs space-y-2">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#0F2E1D]">
                  <ShieldCheck className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>{lang === 'bn' ? 'পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Select Payment Method'}</span>
                </div>
                <div className="space-y-2">
                  {enabledPayments.map((pm) => {
                    const selected = selectedPayment?.id === pm.id;
                    return (
                      <div
                        key={pm.id}
                        className={`rounded-xl border p-2.5 transition-all ${getPaymentTone(
                          pm.id,
                          selected
                        )}`}
                      >
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={selected}
                            onChange={() => setPaymentMethodId(pm.id)}
                            className="w-4 h-4 accent-[#0B5B2A] shrink-0"
                          />
                          <span className="text-xs sm:text-sm font-bold text-slate-900">
                            {t(pm.nameBn, pm.nameEn, lang)}
                          </span>
                        </label>

                        {selected && (
                          <div className="mt-1.5 pl-6 space-y-1.5 text-xs text-slate-700">
                            <p>{t(pm.instructionsBn, pm.instructionsEn, lang)}</p>
                            {pm.accountNumber && (
                              <p className="font-bold text-slate-900 bg-white/90 inline-block px-2 py-0.5 rounded-lg border border-black/10 break-all">
                                {lang === 'bn' ? 'নম্বর:' : 'Account:'}{' '}
                                <span className="font-mono-num">{pm.accountNumber}</span> (
                                {pm.accountType})
                              </p>
                            )}
                            {pm.requiresTransactionId && (
                              <div>
                                <label
                                  htmlFor="checkout-trxid"
                                  className="block font-bold text-slate-800 mb-1"
                                >
                                  Transaction ID (TrxID) *
                                </label>
                                <input
                                  id="checkout-trxid"
                                  type="text"
                                  required
                                  value={transactionId}
                                  onChange={(e) => {
                                    setTransactionId(e.target.value);
                                    if (fieldErrors.trxId) {
                                      setFieldErrors((p) => ({ ...p, trxId: undefined }));
                                    }
                                  }}
                                  placeholder="e.g. BL9A2X7K90"
                                  className="w-full sm:w-72 h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-mono-num uppercase focus:outline-none focus:border-[#15803D]"
                                />
                                {fieldErrors.trxId && (
                                  <p className="text-[11px] font-semibold text-rose-600 mt-1">
                                    {fieldErrors.trxId}
                                  </p>
                                )}
                                <p className="text-[11px] text-slate-600 mt-1">
                                  {lang === 'bn'
                                    ? 'কখনোই পিন বা ওটিপি শেয়ার করবেন না। অ্যাডমিন যাচাইয়ের পর পেমেন্ট কনফার্ম হবে।'
                                    : 'Never share your PIN or OTP. Admin verifies manual TrxID before dispatch.'}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Compact Warm Order Summary & Yellow-Orange Shimmer Confirm Button */}
          <aside className="min-w-0 w-full lg:col-span-5 rounded-xl sm:rounded-2xl shbd-band-sun p-2.5 sm:p-4 space-y-2.5 lg:sticky lg:top-24 shadow-[0_6px_20px_-10px_rgba(180,83,9,0.22)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[13.5px] sm:text-[15px] font-extrabold text-[#78350F] flex items-center gap-1.5 min-w-0">
                <ShoppingBag className="w-4 h-4 text-[#D97706] shrink-0" />
                <span className="truncate">{lang === 'bn' ? 'অর্ডার সারাংশ' : 'Order Summary'}</span>
              </h2>
              <span className="text-[11px] font-bold text-[#92400E] bg-amber-100/90 px-2 py-0.5 rounded-md tabular-nums shrink-0 whitespace-nowrap">
                {formatCount(
                  cart.reduce((s, i) => s + i.quantity, 0),
                  lang
                )}{' '}
                {lang === 'bn' ? 'আইটেম' : 'items'}
              </span>
            </div>

            {/* Compact Product List with quick qty adjust */}
            <div className="bg-white/95 rounded-xl border border-amber-200/80 px-2 divide-y divide-amber-100 max-h-52 overflow-y-auto">
              {cart.map((item) => {
                const p = state.products.find((prod) => prod.id === item.productId);
                if (!p) return null;
                const resolved = resolveProductPricing(p, item.packageId);
                const lineKey = getCartItemKey(item.productId, item.packageId);
                const isItemFreeDel = Boolean(p.freeDelivery || resolved.packageOption?.freeDelivery);
                return (
                  <div key={lineKey} className="py-2 flex items-center gap-2 text-xs">
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-emerald-900/10 shrink-0 bg-[#EEF7F1]">
                      <SafeImage src={p.images[0]} alt={t(p.nameBn, p.nameEn, lang)} width={96} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 truncate leading-snug">
                        {t(p.nameBn, p.nameEn, lang)}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        {resolved.packageOption && (
                          <span className="text-[10px] font-bold text-[#0B5B2A] bg-[#E8F8EE] px-1.5 py-0.5 rounded">
                            {t(resolved.packageOption.labelBn, resolved.packageOption.labelEn, lang)}
                          </span>
                        )}
                        {isItemFreeDel && checkoutCfg.freeDeliveryEnabled && (
                          <span className="text-[10px] font-bold text-[#0F766E] bg-[#CCFBF1] px-1.5 py-0.5 rounded">
                            {lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-emerald-900/15 rounded-md bg-[#F7FBF8]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateCartQty(p.id, item.quantity - 1, item.packageId)}
                            className="w-5 h-5 flex items-center justify-center text-[#0B5B2A] hover:bg-emerald-100"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-1.5 text-[11px] font-extrabold tabular-nums">
                            {formatCount(item.quantity, lang)}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateCartQty(p.id, item.quantity + 1, item.packageId)}
                            className="w-5 h-5 flex items-center justify-center text-[#0B5B2A] hover:bg-emerald-100"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-extrabold text-[#0B5B2A] tabular-nums">
                          {formatBDT(resolved.unitPrice * item.quantity, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Coupon Code Section — Strictly hidden by default when couponSystemEnabled === false */}
            {couponEnabled && (
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#D97706] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={lang === 'bn' ? 'কুপন কোড লিখুন' : 'Coupon Code'}
                      className="w-full h-9 pl-8 pr-2.5 rounded-xl border border-amber-300 bg-white text-xs uppercase focus:outline-none focus:border-[#D97706]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppliedCouponCode(couponInput.trim().toUpperCase())}
                    className="h-9 px-3.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-400 text-[#92400E] text-xs font-bold transition-colors"
                  >
                    {lang === 'bn' ? 'প্রয়োগ' : 'Apply'}
                  </button>
                </div>
                {totals.couponError && (
                  <p className="text-xs font-medium text-rose-600">{totals.couponError}</p>
                )}
              </div>
            )}

            {/* Price Breakdown */}
            <div className="rounded-xl bg-white/90 border border-amber-200/80 p-2.5 space-y-1.5 text-xs sm:text-[13px] tabular-nums">
              <div className="flex items-center justify-between gap-2 text-slate-700">
                <span className="truncate">{lang === 'bn' ? 'পণ্যের মূল্য' : 'Subtotal'}</span>
                <span className="font-bold text-slate-900 shrink-0">{formatBDT(totals.subtotal, lang)}</span>
              </div>
              {couponEnabled && totals.couponDiscount > 0 && (
                <div className="flex items-center justify-between gap-2 text-[#15803D] font-bold">
                  <span className="truncate">{lang === 'bn' ? 'কুপন ছাড়' : 'Discount'}</span>
                  <span className="shrink-0">-{formatBDT(totals.couponDiscount, lang)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-slate-700">
                <span className="truncate">
                  {lang === 'bn'
                    ? `ডেলিভারি চার্জ (${checkoutCfg.nationwideDeliveryLabelBn})`
                    : `Delivery (${checkoutCfg.nationwideDeliveryLabelEn})`}
                </span>
                <span className="font-bold text-slate-900 shrink-0">
                  {totals.freeDeliveryApplied ? (
                    <span className="text-[#15803D] font-extrabold">
                      {lang === 'bn' ? 'ফ্রি' : 'Free'}
                    </span>
                  ) : (
                    formatBDT(totals.deliveryCharge, lang)
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm sm:text-base font-extrabold text-slate-900 pt-1.5 border-t border-amber-300/70">
                <span className="truncate">{lang === 'bn' ? 'সর্বমোট পরিশোধযোগ্য' : 'Grand Total'}</span>
                <span className="text-[#0B5B2A] text-[15px] sm:text-lg shrink-0">
                  {formatBDT(totals.grandTotal, lang)}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold"
              >
                {errorMsg}
              </div>
            )}

            {/* Premium Yellow-to-Orange Shimmer Confirm Order Button */}
            <button
              type="submit"
              disabled={!canSubmit}
              style={{
                background: `linear-gradient(90deg, ${orderFormCfg.confirmButtonGradientFrom} 0%, ${orderFormCfg.confirmButtonGradientTo} 100%)`,
              }}
              className={`btn-order-confirm-gold ${
                orderFormCfg.confirmButtonShimmer === false ? 'no-shimmer' : ''
              } w-full h-11 sm:h-12 px-3 rounded-xl text-[13px] sm:text-[15px] font-extrabold text-[#1C1917] disabled:opacity-55 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-center`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{lang === 'bn' ? 'অর্ডার প্রসেস হচ্ছে...' : 'Confirming Order...'}</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-current shrink-0" />
                  <span className="truncate">
                    {confirmBtnText} — {formatBDT(totals.grandTotal, lang)}
                  </span>
                </>
              )}
            </button>

            {/* Call-to-Order & COD Lock Assurance Lines */}
            <div className="space-y-1 text-center">
              {orderFormCfg.showCallToOrder !== false && supportPhoneDigits && (
                <a
                  href={`tel:${supportPhoneDigits}`}
                  className="inline-flex items-center justify-center gap-1 text-[11.5px] sm:text-xs font-bold text-[#0B5B2A] hover:underline flex-wrap"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  <span>
                    {lang === 'bn' ? 'ফোনে অর্ডার করতে কল করুন:' : 'Order by Phone:'}{' '}
                    <span className="font-mono-num">{state.settings.supportPhone}</span>
                  </span>
                </a>
              )}
              <p className="text-[10.5px] sm:text-[11px] font-medium text-slate-600 flex items-center justify-center gap-1 leading-snug">
                <Lock className="w-3 h-3 text-[#15803D] shrink-0" />
                <span>
                  {t(orderFormCfg.deliveryAssuranceBn, orderFormCfg.deliveryAssuranceEn, lang)}
                </span>
              </p>
            </div>
          </aside>
        </div>
      </form>
    </main>
  );
};
