import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBDT, formatCount, t } from '../../utils/formatters';
import { getCartItemKey, resolveProductPricing } from '../../utils/pricing';
import { SafeImage } from '../common/SafeImage';

export const CartDrawer: React.FC = () => {
  const {
    state,
    storefrontConfig,
    lang,
    cart,
    cartCount,
    cartTotals,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    appliedCouponCode,
    setAppliedCouponCode,
    navigate,
  } = useStore();

  const [couponInput, setCouponInput] = useState(appliedCouponCode);

  if (!isCartOpen) return null;

  const couponEnabled = storefrontConfig.checkout.couponSystemEnabled === true;
  const freeDeliveryEnabled = storefrontConfig.checkout.freeDeliveryEnabled !== false;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponEnabled) return;
    setAppliedCouponCode(couponInput.trim().toUpperCase());
  };

  const freeThreshold = freeDeliveryEnabled
    ? Math.max(0, state.settings.freeDeliveryThreshold || 0)
    : 0;
  const remainingForFree = Math.max(0, freeThreshold - cartTotals.subtotal);
  const freeProgressPct =
    freeThreshold > 0 ? Math.min(100, Math.round((cartTotals.subtotal / freeThreshold) * 100)) : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'শপিং কার্ট' : 'Shopping Cart'}
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      {/* Mobile bottom sheet -> Desktop right drawer */}
      <div className="relative z-10 w-full md:max-w-md bg-[#F6FBF8] rounded-t-2xl md:rounded-none h-[86vh] md:h-full flex flex-col shadow-2xl overflow-hidden">
        {/* Colorful Botanical Gradient Header */}
        <div className="px-4 h-13 bg-gradient-to-r from-[#083F21] via-[#105D31] to-[#15753F] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-amber-300" />
            </span>
            <h2 className="text-[15px] font-extrabold text-white">
              {lang === 'bn' ? 'আপনার কার্ট' : 'Shopping Cart'} ({formatCount(cartCount, lang)})
            </h2>
          </div>
          <button
            type="button"
            aria-label={lang === 'bn' ? 'কার্ট বন্ধ করুন' : 'Close cart'}
            onClick={() => setIsCartOpen(false)}
            className="w-8 h-8 rounded-lg text-white/85 hover:text-white hover:bg-white/15 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        {cart.length > 0 && freeThreshold > 0 && (
          <div className="px-4 py-2 bg-gradient-to-r from-[#FFF9E6] to-[#EEF9F1] border-b border-emerald-900/10 shrink-0">
            <div className="flex items-center gap-1.5 text-[11.5px] font-bold">
              <Truck
                className={`w-3.5 h-3.5 shrink-0 ${
                  cartTotals.freeDeliveryApplied || remainingForFree === 0
                    ? 'text-[#15803D]'
                    : 'text-[#D97706]'
                }`}
              />
              {cartTotals.freeDeliveryApplied || remainingForFree === 0 ? (
                <span className="text-[#0B5B2A]">
                  {lang === 'bn'
                    ? 'অভিনন্দন! আপনি ফ্রি ডেলিভারি অর্জন করেছেন!'
                    : 'Congrats! You unlocked Free Delivery!'}
                </span>
              ) : (
                <span className="text-[#92400E] tabular-nums">
                  {lang === 'bn'
                    ? `আরও ${formatBDT(remainingForFree, lang)} যোগ করলে ফ্রি ডেলিভারি`
                    : `Add ${formatBDT(remainingForFree, lang)} more for Free Delivery`}
                </span>
              )}
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-emerald-950/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#16A34A] to-[#F59E0B] transition-all duration-300"
                style={{ width: `${cartTotals.freeDeliveryApplied ? 100 : freeProgressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {cart.length === 0 ? (
            <div className="py-12 px-4 text-center shbd-band-sun rounded-2xl">
              <div className="w-13 h-13 mx-auto rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#0B5B2A] text-white flex items-center justify-center mb-3 shadow-sm">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-sm font-extrabold text-[#083E1E]">
                {lang === 'bn' ? 'আপনার কার্টটি বর্তমানে খালি' : 'Your cart is currently empty'}
              </p>
              <p className="text-xs text-slate-600 mt-1 mb-4">
                {lang === 'bn'
                  ? 'ছাদ ও আঙিনার বাগানের জন্য আপনার পছন্দের বীজ যোগ করুন।'
                  : 'Add high-germination seeds or combo kits to get started.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/catalog');
                }}
                className="btn-shimmer-emerald px-5 py-2.5 rounded-xl text-xs font-bold"
              >
                {lang === 'bn' ? 'বীজ দেখুন' : 'Browse Seeds'}
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const product = state.products.find((p) => p.id === item.productId);
              if (!product) return null;
              const resolved = resolveProductPricing(product, item.packageId);
              const lineKey = getCartItemKey(item.productId, item.packageId);
              return (
                <div
                  key={lineKey}
                  className="bg-white border border-emerald-900/10 rounded-xl p-2.5 flex gap-2.5 shadow-2xs"
                >
                  <div className="w-15 h-15 rounded-lg overflow-hidden border border-emerald-900/10 shrink-0 bg-[#EEF7F1]">
                    <SafeImage
                      src={product.images[0]}
                      alt={t(product.nameBn, product.nameEn, lang)}
                      width={160}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-slate-900 line-clamp-2 leading-snug">
                          {t(product.nameBn, product.nameEn, lang)}
                        </p>
                        {resolved.packageOption && (
                          <span className="inline-block mt-0.5 text-[10.5px] font-bold text-[#0B5B2A] bg-[#E5F6EC] px-1.5 py-0.5 rounded">
                            {t(resolved.packageOption.labelBn, resolved.packageOption.labelEn, lang)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${product.nameEn}`}
                        onClick={() => removeFromCart(product.id, item.packageId)}
                        className="text-slate-400 hover:text-rose-600 p-1 shrink-0 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-emerald-900/15 rounded-lg bg-[#F5FBF7] overflow-hidden">
                        <button
                          type="button"
                          aria-label={`Decrease ${product.nameEn} quantity`}
                          onClick={() => updateCartQty(product.id, item.quantity - 1, item.packageId)}
                          className="w-7 h-7 flex items-center justify-center text-[#0B5B2A] hover:bg-[#E2F4E8]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-extrabold tabular-nums bg-white h-7 flex items-center justify-center">
                          {formatCount(item.quantity, lang)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${product.nameEn} quantity`}
                          onClick={() => updateCartQty(product.id, item.quantity + 1, item.packageId)}
                          className="w-7 h-7 flex items-center justify-center text-[#0B5B2A] hover:bg-[#E2F4E8]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-extrabold text-[#0B5B2A] tabular-nums">
                        {formatBDT(resolved.unitPrice * item.quantity, lang)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals & Shimmer Checkout CTA */}
        {cart.length > 0 && (
          <div className="border-t border-emerald-900/12 p-3.5 sm:p-4 bg-white space-y-2.5 shrink-0 shadow-[0_-4px_16px_-8px_rgba(6,59,31,0.12)]">
            {/* Coupon Form — Strictly hidden by default when couponSystemEnabled === false */}
            {couponEnabled && (
              <>
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#D97706] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={lang === 'bn' ? 'কুপন কোড লিখুন' : 'Enter coupon code'}
                      className="w-full h-9 pl-8 pr-3 rounded-xl border border-amber-300/80 bg-[#FFFDF5] text-xs text-slate-900 uppercase focus:outline-none focus:border-[#D97706]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-9 px-3.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-amber-300 text-[#92400E] text-xs font-bold whitespace-nowrap transition-colors"
                  >
                    {lang === 'bn' ? 'প্রয়োগ' : 'Apply'}
                  </button>
                </form>
                {cartTotals.couponError && (
                  <p className="text-xs font-medium text-rose-600">{cartTotals.couponError}</p>
                )}
                {cartTotals.appliedCouponCode && (
                  <div className="flex items-center justify-between text-xs text-[#15803D] font-bold bg-[#ECF9F0] px-2.5 py-1.5 rounded-lg">
                    <span>
                      {lang === 'bn'
                        ? `কুপন (${cartTotals.appliedCouponCode}) যুক্ত হয়েছে`
                        : `Coupon (${cartTotals.appliedCouponCode}) applied`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponInput('');
                        setAppliedCouponCode('');
                      }}
                      className="underline text-slate-600"
                    >
                      {lang === 'bn' ? 'মুছুন' : 'Remove'}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Totals Breakdown */}
            <div className="space-y-1 text-xs text-slate-600 pt-0.5">
              <div className="flex justify-between tabular-nums">
                <span>{lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
                <span className="font-semibold text-slate-900">{formatBDT(cartTotals.subtotal, lang)}</span>
              </div>
              {couponEnabled && cartTotals.couponDiscount > 0 && (
                <div className="flex justify-between text-[#15803D] font-semibold tabular-nums">
                  <span>{lang === 'bn' ? 'কুপন ছাড়' : 'Coupon Discount'}</span>
                  <span>-{formatBDT(cartTotals.couponDiscount, lang)}</span>
                </div>
              )}
              <div className="flex justify-between tabular-nums">
                <span>
                  {lang === 'bn'
                    ? `ডেলিভারি (${storefrontConfig.checkout.nationwideDeliveryLabelBn})`
                    : `Delivery (${storefrontConfig.checkout.nationwideDeliveryLabelEn})`}
                </span>
                <span className="font-semibold text-slate-900">
                  {cartTotals.freeDeliveryApplied ? (
                    <span className="text-[#15803D] font-bold">
                      {lang === 'bn' ? 'ফ্রি' : 'Free'}
                    </span>
                  ) : (
                    formatBDT(cartTotals.deliveryCharge, lang)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1.5 border-t border-emerald-900/10 tabular-nums">
                <span>{lang === 'bn' ? 'সর্বমোট' : 'Total'}</span>
                <span className="text-[#0B5B2A]">{formatBDT(cartTotals.grandTotal, lang)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
              className="btn-shimmer-emerald w-full h-11 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <span>{lang === 'bn' ? 'চেকআউট করুন' : 'Proceed to Checkout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
