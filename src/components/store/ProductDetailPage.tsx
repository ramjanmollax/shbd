import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Flame,
  Heart,
  Home,
  Leaf,
  MapPin,
  Maximize2,
  MessageCircle,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Sprout,
  Star,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trackStoreEvent } from '../../utils/analytics';
import { formatBDT, formatCount, formatDateDhaka, t } from '../../utils/formatters';
import { getBalancedSectionCount, useProductGridColumns } from '../../utils/gridLayout';
import { resolveProductPricing } from '../../utils/pricing';
import {
  buildCanonicalProductUrl,
  buildRedirectPathWithQuery,
  copyTextToClipboard,
  resolveProductRoute,
} from '../../utils/productRouting';
import { buildProductTimelineRows, formatStepNumber } from '../../utils/storefrontConfig';
import { SafeImage } from '../common/SafeImage';
import { ProductCard } from './ProductCard';
import { NotFoundPage } from './SecondaryPages';

interface ProductDetailPageProps {
  slug: string;
}

type DetailTab = 'details' | 'growing' | 'package' | 'reviews';

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug }) => {
  const {
    state,
    storefrontConfig,
    lang,
    navigate,
    replaceRoute,
    addToCart,
    toggleWishlist,
    wishlist,
    activeProducts,
    submitReview,
    showToast,
    isInitialSyncPending,
  } = useStore();
  const pdpCfg = storefrontConfig.productDetails;

  const routeResolution = useMemo(
    () => resolveProductRoute(slug, state.products),
    [slug, state.products]
  );
  const product = routeResolution.product;

  // Automatically redirect old or non-canonical slugs to canonical URL while preserving UTM/fbclid
  useEffect(() => {
    if (!routeResolution.isRedirect || !routeResolution.canonicalSlug) return;
    const search = typeof window !== 'undefined' ? window.location.search : '';
    replaceRoute(buildRedirectPathWithQuery(routeResolution.canonicalSlug, search));
  }, [routeResolution.isRedirect, routeResolution.canonicalSlug, replaceRoute]);

  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const gridCols = useProductGridColumns();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string | undefined>(undefined);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('details');
  const [selectedPackageSeedId, setSelectedPackageSeedId] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState({
    orderNumber: '',
    phone: '',
    rating: 5,
    comment: '',
  });
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);

  const touchStartX = useRef<number | null>(null);
  const shareMenuRef = useRef<HTMLDivElement | null>(null);

  const productPackages = useMemo(
    () => (product?.packages || []).filter((pkg) => pkg && pkg.price > 0),
    [product?.packages]
  );

  // Reset local gallery/package state when navigating between products
  useEffect(() => {
    setSelectedImgIdx(0);
    setQty(1);
    setActiveTab('details');
    setSelectedPackageSeedId(null);
    setLightboxOpen(false);
    setShareMenuOpen(false);
    setCopiedLink(false);
    setSelectedPackageId(productPackages[0]?.id);
  }, [product?.id, productPackages]);

  useEffect(() => {
    if (!shareMenuOpen || typeof document === 'undefined') return;
    const onPointerDown = (e: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShareMenuOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, [shareMenuOpen]);

  useEffect(() => {
    if (!product) return;
    const activePricing = resolveProductPricing(product, selectedPackageId);
    const cat = state.categories.find((c) => c.id === product.categoryId);
    trackStoreEvent(
      'ViewContent',
      {
        content_type: 'product',
        content_ids: [product.id],
        contents: [{ id: product.id, quantity: 1, item_price: activePricing.unitPrice }],
        content_name: product.nameEn,
        content_category: cat?.nameEn || undefined,
        value: activePricing.unitPrice,
        currency: 'BDT',
      },
      state.settings
    );
  }, [product, selectedPackageId, state.categories, state.settings]);

  useEffect(() => {
    if (!lightboxOpen || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && product && product.images.length > 1) {
        setSelectedImgIdx((i) => (i + 1) % product.images.length);
      }
      if (e.key === 'ArrowLeft' && product && product.images.length > 1) {
        setSelectedImgIdx((i) => (i - 1 + product.images.length) % product.images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, product]);

  const approvedReviews = useMemo(
    () =>
      product
        ? state.reviews.filter((r) => r.productId === product.id && r.status === 'Approved')
        : [],
    [state.reviews, product]
  );

  const avgRating = useMemo(() => {
    if (approvedReviews.length === 0) return null;
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / approvedReviews.length).toFixed(1);
  }, [approvedReviews]);

  // Real sold count calculated strictly from actual non-cancelled/non-returned orders
  const realSoldCount = useMemo(() => {
    if (!product) return 0;
    return state.orders.reduce((sum, order) => {
      if (order.status === 'Cancelled' || order.status === 'Returned') return sum;
      const matched = order.items.filter((i) => i.productId === product.id);
      return sum + matched.reduce((s, item) => s + item.quantity, 0);
    }, 0);
  }, [state.orders, product]);

  const relatedProducts = useMemo(() => {
    if (!product || !pdpCfg.showRelatedProducts) return [];
    const sameCat = activeProducts.filter(
      (p) => p.id !== product.id && p.categoryId === product.categoryId
    );
    const pool =
      sameCat.length >= 6
        ? sameCat
        : [
            ...sameCat,
            ...activeProducts.filter(
              (p) => p.id !== product.id && p.categoryId !== product.categoryId
            ),
          ];
    const visibleCount = getBalancedSectionCount(pool.length, gridCols);
    return pool.slice(0, visibleCount);
  }, [activeProducts, product, gridCols, pdpCfg.showRelatedProducts]);

  if (!product) {
    if (isInitialSyncPending) {
      return (
        <main className="max-w-7xl mx-auto px-3 sm:px-6 py-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 aspect-[4/3] rounded-2xl bg-slate-100" />
            <div className="lg:col-span-6 space-y-3 py-2">
              <div className="h-7 w-3/4 rounded bg-slate-100" />
              <div className="h-8 w-1/3 rounded bg-slate-100" />
              <div className="h-11 w-full rounded-xl bg-slate-100 mt-4" />
              <div className="h-11 w-full rounded-xl bg-slate-100" />
            </div>
          </div>
        </main>
      );
    }
    return <NotFoundPage variant="product" />;
  }

  const gallery = product.images.length > 0 ? product.images : [''];
  const currentImg = gallery[selectedImgIdx % gallery.length] || gallery[0];
  const category = state.categories.find((c) => c.id === product.categoryId);
  const pricing = resolveProductPricing(product, selectedPackageId);
  const inStock = product.stockQty >= pricing.packCount && product.stockQty > 0;
  const maxSelectableQty = Math.max(1, Math.floor(product.stockQty / pricing.packCount));
  const isWishlisted = wishlist.includes(product.id);

  const highlights =
    lang === 'bn'
      ? product.highlightsBn?.length
        ? product.highlightsBn
        : product.highlightsEn || []
      : product.highlightsEn?.length
        ? product.highlightsEn
        : product.highlightsBn || [];

  const highlightIcons = [Leaf, ShieldCheck, Sprout];

  const keyInfoRows = [
    {
      icon: Sprout,
      label: lang === 'bn' ? 'জাত' : 'Variety',
      value: t(product.seedVarietyBn || '', product.seedVarietyEn || '', lang),
    },
    {
      icon: Calendar,
      label: lang === 'bn' ? 'অঙ্কুরোদগম' : 'Germination',
      value: [
        product.germinationDays,
        product.germinationRate ? `(${product.germinationRate})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    },
    {
      icon: Clock,
      label: lang === 'bn' ? 'ফলন শুরু' : 'Harvest Time',
      value: t(product.harvestTimeBn || '', product.harvestTimeEn || '', lang),
    },
    {
      icon: Package,
      label: lang === 'bn' ? 'প্যাকেটে আছে' : 'Seed Quantity',
      value: t(product.seedQuantityBn || '', product.seedQuantityEn || '', lang),
    },
    {
      icon: Leaf,
      label: lang === 'bn' ? 'বপনের সময়' : 'Planting Season',
      value: t(product.plantingSeasonBn || '', product.plantingSeasonEn || '', lang),
    },
    {
      icon: MapPin,
      label: lang === 'bn' ? 'চাষের স্থান' : 'Growing Location',
      value: t(product.growingLocationBn || '', product.growingLocationEn || '', lang),
    },
  ].filter((row) => row.value.trim().length > 0);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || gallery.length <= 1) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) {
      setSelectedImgIdx((i) => (i + 1) % gallery.length);
    } else {
      setSelectedImgIdx((i) => (i - 1 + gallery.length) % gallery.length);
    }
  };

  const handleBuyNow = () => {
    if (!inStock) return;
    addToCart(product.id, Math.min(qty, maxSelectableQty), false, pricing.packageOption?.id);
    navigate('/checkout');
  };

  const returnPolicyLabel = t(
    state.settings.footerReturnLabelBn || '২৪ ঘণ্টা রিটার্ন',
    state.settings.footerReturnLabelEn || '24-Hour Return',
    lang
  );

  const canonicalProductUrl = buildCanonicalProductUrl(
    product.slug,
    import.meta.env.VITE_SITE_URL,
    typeof window !== 'undefined' ? window.location.origin : ''
  );

  const shareText = `${t(product.nameBn, product.nameEn, lang)} — ${formatBDT(pricing.unitPrice, lang)}`;

  const handleCopyProductLink = async () => {
    const ok = await copyTextToClipboard(canonicalProductUrl);
    if (ok) {
      setCopiedLink(true);
      showToast(
        lang === 'bn' ? 'প্রোডাক্ট লিংক কপি হয়েছে!' : 'Product link copied!',
        'success'
      );
      setTimeout(() => setCopiedLink(false), 2200);
    } else {
      showToast(
        lang === 'bn' ? 'লিংক কপি করা যায়নি, ম্যানুয়ালি কপি করুন।' : 'Could not copy automatically.',
        'error'
      );
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t(product.nameBn, product.nameEn, lang),
          text: shareText,
          url: canonicalProductUrl,
        });
        setShareMenuOpen(false);
        return;
      } catch {
        // User cancelled or WebView blocked native share -> keep popover open
      }
    }
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${shareText}\n${canonicalProductUrl}`
  )}`;
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    canonicalProductUrl
  )}`;
  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <main className="w-full max-w-7xl mx-auto px-1.5 sm:px-6 py-2.5 sm:py-4 pb-8">
      {/* Compact Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-600 mb-2 sm:mb-2.5 overflow-x-auto no-scrollbar whitespace-nowrap"
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label={lang === 'bn' ? 'হোম' : 'Home'}
          className="inline-flex items-center text-[#0B5B2A] hover:text-[#15803D] shrink-0"
        >
          <Home className="w-3.5 h-3.5" />
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        {category && (
          <>
            <button
              type="button"
              onClick={() => navigate(`/category/${category.slug}`)}
              className="text-[#0B5B2A] font-semibold hover:underline shrink-0"
            >
              {t(category.nameBn, category.nameEn, lang)}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </>
        )}
        <span className="text-slate-900 font-bold truncate">
          {t(product.nameBn, product.nameEn, lang)}
        </span>
      </nav>

      {/* Primary Product Panel */}
      <div className="shbd-card rounded-2xl p-2.5 sm:p-5 lg:p-6">
        <div className="grid lg:grid-cols-12 gap-3.5 sm:gap-6 lg:gap-7 items-start">
          {/* Left: Product Image Gallery */}
          <div className="lg:col-span-6 space-y-2">
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gradient-to-br from-[#EAF6EE] to-[#F7FBF6] border border-emerald-900/10 select-none"
            >
              <SafeImage
                src={currentImg}
                alt={t(product.nameBn, product.nameEn, lang)}
                width={900}
                loading="eager"
                className="w-full h-full object-cover cursor-zoom-in"
              />

              {/* Click surface for Fullscreen Preview */}
              <button
                type="button"
                aria-label={lang === 'bn' ? 'বড় করে দেখুন' : 'Fullscreen preview'}
                onClick={() => setLightboxOpen(true)}
                className="absolute top-2.5 right-2.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/95 text-[#0B5B2A] hover:bg-[#EAF7EE] shadow-sm flex items-center justify-center transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Conditional Real Discount Badge */}
              {pricing.discountPct > 0 && (
                <span className="absolute top-2.5 left-2.5 bg-gradient-to-r from-[#E11D48] to-[#F97316] text-white text-xs sm:text-sm font-extrabold leading-none px-2.5 py-1.5 rounded-xl shadow-sm tabular-nums">
                  -{formatCount(pricing.discountPct, lang)}%
                </span>
              )}

              {/* Gallery Prev / Next Arrows */}
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setSelectedImgIdx((i) => (i - 1 + gallery.length) % gallery.length)
                    }
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-800 hover:bg-white shadow-sm flex items-center justify-center"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setSelectedImgIdx((i) => (i + 1) % gallery.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-800 hover:bg-white shadow-sm flex items-center justify-center"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip (Shown whenever 2+ images exist) */}
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {gallery.map((img, idx) => {
                  const active = idx === selectedImgIdx;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImgIdx(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all bg-[#F3F7F4] ${
                        active
                          ? 'border-[#0B5B2A] ring-2 ring-[#0B5B2A]/20'
                          : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <SafeImage src={img} alt={`${product.nameEn} ${idx + 1}`} width={200} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Product Info, Packages, Actions & Trust */}
          <div className="lg:col-span-6 space-y-3">
            {/* Title + Share Product */}
            <div>
              <div className="flex items-start justify-between gap-2.5">
                <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug">
                  {t(product.nameBn, product.nameEn, lang)}
                </h1>
                <div className="relative shrink-0" ref={shareMenuRef}>
                  <button
                    type="button"
                    data-testid="pdp-share-button"
                    aria-expanded={shareMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setShareMenuOpen((open) => !open)}
                    className="h-9 px-2.5 sm:px-3 rounded-xl border border-emerald-900/15 bg-[#F2FBF4] hover:bg-[#E4F6E8] text-[#0B5B2A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'bn' ? 'শেয়ার' : 'Share'}</span>
                  </button>

                  {shareMenuOpen && (
                    <div
                      role="menu"
                      data-testid="pdp-share-popover"
                      className="absolute right-0 top-full mt-2 w-[min(17.5rem,calc(100vw-1.5rem))] rounded-2xl bg-white border border-emerald-900/15 shadow-[0_14px_34px_-10px_rgba(6,59,31,0.28)] p-3 z-40 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {lang === 'bn' ? 'প্রোডাক্ট শেয়ার করুন' : 'Share Product'}
                        </span>
                        <button
                          type="button"
                          aria-label="Close share menu"
                          onClick={() => setShareMenuOpen(false)}
                          className="w-6 h-6 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                        <span className="text-[11px] text-slate-600 font-mono-num truncate flex-1 select-all">
                          {canonicalProductUrl}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyProductLink}
                          className="shrink-0 h-7 px-2 rounded-lg bg-[#085A26] hover:bg-[#06451D] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                        >
                          {copiedLink ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{lang === 'bn' ? 'কপি' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <a
                          href={whatsappShareUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShareMenuOpen(false)}
                          className="h-9 px-2.5 rounded-xl bg-[#ECFDF3] hover:bg-[#DCFCE7] border border-emerald-200 text-[#15803D] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>WhatsApp</span>
                        </a>
                        <a
                          href={facebookShareUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShareMenuOpen(false)}
                          className="h-9 px-2.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-blue-200 text-[#1D4ED8] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Facebook</span>
                        </a>
                      </div>

                      {supportsNativeShare && (
                        <button
                          type="button"
                          onClick={handleNativeShare}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {lang === 'bn'
                              ? 'Messenger / অন্যান্য অ্যাপে শেয়ার'
                              : 'Share via Messenger / Apps'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Conditional Real Rating & Sold Count (Zero Fake Numbers) */}
              {(avgRating || realSoldCount > 0) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs sm:text-sm tabular-nums">
                  {avgRating && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('reviews')}
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-[#0B5B2A]"
                    >
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className="w-3.5 h-3.5"
                            fill={n <= Math.round(Number(avgRating)) ? 'currentColor' : 'none'}
                          />
                        ))}
                      </span>
                      <span className="font-semibold text-slate-800">{avgRating}</span>
                      <span className="text-slate-500">
                        ({formatCount(approvedReviews.length, lang)}{' '}
                        {lang === 'bn' ? 'টি রিভিউ' : 'reviews'})
                      </span>
                    </button>
                  )}

                  {avgRating && realSoldCount > 0 && (
                    <span className="text-slate-300" aria-hidden="true">
                      |
                    </span>
                  )}

                  {realSoldCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                      <Flame className="w-3.5 h-3.5 text-[#E61E2A] fill-[#E61E2A]/20" />
                      <strong className="text-[#E61E2A]">
                        {formatCount(realSoldCount, lang)}
                      </strong>
                      <span>{lang === 'bn' ? 'বিক্রি হয়েছে' : 'sold'}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Conditional Product Highlights */}
            {highlights.length > 0 && (
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {highlights.slice(0, 3).map((hl, idx) => {
                  const Icon = highlightIcons[idx % highlightIcons.length];
                  const chipTone = [
                    'bg-[#E8F8EE] border-[#BEE8CD] text-[#0B5B2A]',
                    'bg-[#FFF6E0] border-[#F6DA93] text-[#92400E]',
                    'bg-[#E6F5F7] border-[#BCE3E8] text-[#0F766E]',
                  ][idx % 3];
                  return (
                    <div
                      key={`${hl}-${idx}`}
                      className={`px-2 py-1.5 rounded-xl border text-[10.5px] sm:text-xs font-bold flex items-center justify-center gap-1 text-center ${chipTone}`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{hl}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Dynamic Price, Real Discount & Real Stock */}
            <div className="rounded-xl bg-gradient-to-r from-[#ECF9F1] via-[#F6FCF8] to-[#FFFBEB] border border-emerald-900/12 px-3 py-2.5 space-y-1">
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                <span
                  data-testid="pdp-active-price"
                  className={`text-2xl sm:text-3xl font-extrabold leading-none ${
                    pricing.discountPct > 0 ? 'text-[#DC2626]' : 'text-[#0B5B2A]'
                  }`}
                >
                  {formatBDT(pricing.unitPrice, lang)}
                </span>
                {pricing.discountPct > 0 && (
                  <>
                    <span className="text-sm sm:text-base text-slate-400 line-through">
                      {formatBDT(pricing.regularPrice, lang)}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-[#FFF1E6] to-[#FFEDD5] border border-orange-200 text-[#C2410C] text-xs font-extrabold">
                      {formatCount(pricing.discountPct, lang)}% {lang === 'bn' ? 'ছাড়' : 'OFF'}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs sm:text-sm">
                {inStock ? (
                  <>
                    <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span className="font-bold text-[#15803D]">
                      {lang === 'bn' ? 'স্টকে আছে' : 'In Stock'}
                    </span>
                    <span className="text-slate-600 tabular-nums">
                      ({formatCount(product.stockQty, lang)}{' '}
                      {lang === 'bn' ? 'প্যাকেট' : 'packets'})
                    </span>
                  </>
                ) : (
                  <span className="font-bold text-red-600">
                    {lang === 'bn' ? 'স্টক শেষ' : 'Out of Stock'}
                  </span>
                )}
              </div>
            </div>

            {/* Dynamic Package Selection (Only when Admin defines packages) */}
            {productPackages.length > 0 && (
              <div className="space-y-1.5" data-testid="pdp-package-selector">
                <p className="text-xs sm:text-sm font-bold text-[#083E1E]">
                  {lang === 'bn' ? 'প্যাকেজ নির্বাচন করুন' : 'Select Package'}
                </p>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {productPackages.map((pkg) => {
                    const isSelected = pricing.packageOption?.id === pkg.id;
                    const perPack =
                      pkg.packCount > 1 ? Math.round(pkg.price / pkg.packCount) : null;
                    const enoughStock = product.stockQty >= pkg.packCount;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        disabled={!enoughStock}
                        onClick={() => {
                          setSelectedPackageId(pkg.id);
                          setQty(1);
                        }}
                        className={`relative rounded-xl p-2 sm:p-2.5 text-center transition-all tabular-nums ${
                          isSelected
                            ? 'border-2 border-[#15803D] bg-gradient-to-b from-[#E8F9EE] to-[#F5FCF7] shadow-xs'
                            : 'border border-emerald-900/12 bg-white hover:border-[#15803D]/50 hover:bg-[#FAFDFB]'
                        } ${!enoughStock ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        {isSelected && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gradient-to-br from-[#16A34A] to-[#0B5B2A] text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                        <p className="text-[11px] sm:text-xs font-bold text-slate-900 leading-tight">
                          {t(pkg.labelBn, pkg.labelEn, lang)}
                        </p>
                        <p className="text-sm sm:text-base font-extrabold text-[#0B5B2A] mt-0.5 leading-tight">
                          {formatBDT(pkg.price, lang)}
                        </p>
                        {perPack && (
                          <p className="text-[9.5px] sm:text-[10.5px] text-[#B45309] font-semibold mt-0.5 leading-tight">
                            ({lang === 'bn' ? 'প্রতি প্যাকেট' : 'per pack'}{' '}
                            {formatBDT(perPack, lang)})
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Stepper */}
            <div className="flex items-center gap-3">
              <span className="text-xs sm:text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'পরিমাণ' : 'Quantity'}
              </span>
              <div className="inline-flex items-center border border-emerald-900/15 rounded-xl bg-[#F6FBF8] overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={!inStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center text-[#0B5B2A] hover:bg-[#E4F5EA] disabled:opacity-40 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 sm:w-10 text-center text-sm font-extrabold text-slate-900 tabular-nums bg-white h-8 sm:h-9 flex items-center justify-center">
                  {formatCount(qty, lang)}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={!inStock || qty >= maxSelectableQty}
                  onClick={() => setQty((q) => Math.min(maxSelectableQty, q + 1))}
                  className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center text-[#0B5B2A] hover:bg-[#E4F5EA] disabled:opacity-40 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Action Buttons with Premium Shimmer CTAs */}
            <div className="space-y-2 pt-0.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() =>
                    addToCart(
                      product.id,
                      Math.min(qty, maxSelectableQty),
                      true,
                      pricing.packageOption?.id
                    )
                  }
                  className="btn-shimmer-emerald flex-1 h-10 sm:h-11 px-4 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="w-4 h-4 shrink-0" />
                  <span>{lang === 'bn' ? 'কার্টে যোগ করুন' : 'Add to Cart'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                    isWishlisted
                      ? 'border-[#E11D48]/40 bg-[#FFEAF0] text-[#E11D48]'
                      : 'border-emerald-900/15 bg-[#F8FCF9] text-slate-700 hover:border-[#E11D48]/40 hover:text-[#E11D48]'
                  }`}
                >
                  <Heart className="w-5 h-5" fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock}
                onClick={handleBuyNow}
                className="btn-shimmer-gold w-full h-10 sm:h-11 px-4 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Zap className="w-4 h-4 fill-current shrink-0" />
                <span>{lang === 'bn' ? 'এখনই অর্ডার করুন' : 'Order Now'}</span>
              </button>
            </div>

            {/* Compact 4-Item Colorful Trust Strip (Hidden by default; Admin-toggleable) */}
            {pdpCfg.showTrustBadges && (
              <div
                data-testid="pdp-trust-badges"
                className="border border-emerald-900/12 rounded-xl bg-gradient-to-r from-[#F1FAF4] via-[#FFFDF5] to-[#F0F9FA] grid grid-cols-4 divide-x divide-emerald-900/10 overflow-hidden"
              >
                {[
                  {
                    icon: Truck,
                    color: 'text-[#15803D]',
                    label: lang === 'bn' ? 'সারা দেশে ডেলিভারি' : 'Nationwide Delivery',
                  },
                  {
                    icon: Banknote,
                    color: 'text-[#D97706]',
                    label: lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery',
                  },
                  {
                    icon: ShieldCheck,
                    color: 'text-[#0284C7]',
                    label: lang === 'bn' ? 'নিরাপদ পেমেন্ট' : 'Safe Payment',
                  },
                  {
                    icon: RefreshCw,
                    color: 'text-[#EA580C]',
                    label: returnPolicyLabel,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="px-1 py-2 sm:px-2 sm:py-2 flex flex-col sm:flex-row items-center justify-center gap-1 text-center sm:text-left"
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                      <span className="text-[9.5px] sm:text-[11px] font-bold text-slate-800 leading-tight">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 4 Interactive Details Tabs with Vertical Numbered Step Timeline */}
        {pdpCfg.showInfoTabs && (() => {
          const visibleTabs = [
            {
              id: 'details' as const,
              icon: FileText,
              visible: product.infoTabs?.details?.isVisible ?? pdpCfg.detailsTabVisible,
              label: t(
                product.infoTabs?.details?.titleBn || pdpCfg.detailsTabTitleBn,
                product.infoTabs?.details?.titleEn || pdpCfg.detailsTabTitleEn,
                lang
              ),
            },
            {
              id: 'growing' as const,
              icon: Sprout,
              visible: product.infoTabs?.growing?.isVisible ?? pdpCfg.growingTabVisible,
              label: t(
                product.infoTabs?.growing?.titleBn || pdpCfg.growingTabTitleBn,
                product.infoTabs?.growing?.titleEn || pdpCfg.growingTabTitleEn,
                lang
              ),
            },
            {
              id: 'package' as const,
              icon: Package,
              visible: product.infoTabs?.package?.isVisible ?? pdpCfg.packageTabVisible,
              label: t(
                product.infoTabs?.package?.titleBn || pdpCfg.packageTabTitleBn,
                product.infoTabs?.package?.titleEn || pdpCfg.packageTabTitleEn,
                lang
              ),
            },
            {
              id: 'reviews' as const,
              icon: Star,
              visible: product.infoTabs?.reviewsEnabled ?? pdpCfg.reviewsTabVisible,
              label:
                approvedReviews.length > 0
                  ? `${t(pdpCfg.reviewsTabTitleBn, pdpCfg.reviewsTabTitleEn, lang)} (${formatCount(
                      approvedReviews.length,
                      lang
                    )})`
                  : t(pdpCfg.reviewsTabTitleBn, pdpCfg.reviewsTabTitleEn, lang),
            },
          ].filter((tab) => tab.visible);

          if (visibleTabs.length === 0) return null;
          const resolvedTab = visibleTabs.some((tItem) => tItem.id === activeTab)
            ? activeTab
            : visibleTabs[0].id;

          const renderTimelineRows = (
            rows: { id: string; title: string; description: string }[],
            testId: string
          ) => {
            const accentColor = pdpCfg.timelineAccentColor || '#15803D';
            if (rows.length === 0) {
              return (
                <div className="rounded-2xl border border-emerald-900/10 bg-[#F4FBF6] p-4 text-xs sm:text-sm text-slate-600">
                  {lang === 'bn'
                    ? 'এই অংশের জন্য এখনো তথ্য যোগ করা হয়নি।'
                    : 'No information has been added for this tab yet.'}
                </div>
              );
            }

            return (
              <ol
                data-testid={testId}
                className="relative space-y-2.5 sm:space-y-3"
              >
                {rows.map((row, idx) => {
                  const isLast = idx === rows.length - 1;
                  return (
                    <li key={row.id} className="relative flex items-stretch gap-2.5 sm:gap-3.5">
                      {/* Left Numbered Circle + Vertical Connecting Line */}
                      <div className="flex flex-col items-center shrink-0 pt-2">
                        <span
                          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full text-white text-xs sm:text-sm font-extrabold flex items-center justify-center shadow-sm ring-4 ring-emerald-50 shrink-0 z-10"
                          style={{ backgroundColor: accentColor }}
                        >
                          {formatStepNumber(idx + 1, lang)}
                        </span>
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="w-[2px] flex-1 mt-1 rounded-full opacity-35"
                            style={{ backgroundColor: accentColor }}
                          />
                        )}
                      </div>

                      {/* Right Soft Pastel Rounded Content Card */}
                      <div className="flex-1 min-w-0 rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-[#F1FBF4] to-[#F8FDF9] px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-2xs">
                        {row.title && (
                          <h3 className="text-[13px] sm:text-[15px] font-extrabold text-[#0B4F27] leading-snug">
                            {row.title}
                          </h3>
                        )}
                        {row.description && (
                          <p className="text-xs sm:text-[13.5px] text-slate-700 leading-relaxed mt-1 whitespace-pre-line">
                            {row.description}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            );
          };

          const renderTimeline = (tabKey: 'details' | 'growing' | 'package') => {
            if (tabKey === 'growing') {
              const packageSeedGuides = (product.infoTabs?.growing?.packageSeedGuides || [])
                .filter((g) => g && g.isVisible !== false && (g.rows || []).some((r) => r.isVisible !== false))
                .sort((a, b) => a.sortOrder - b.sortOrder);

              if (packageSeedGuides.length > 0) {
                const activeSeed = packageSeedGuides.find((g) => g.id === selectedPackageSeedId) || null;
                const activeRows = activeSeed
                  ? [...(activeSeed.rows || [])]
                      .filter((r) => r.isVisible !== false)
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map((r) => ({
                        id: r.id,
                        title: lang === 'bn' ? r.titleBn || r.titleEn : r.titleEn || r.titleBn,
                        description:
                          lang === 'bn'
                            ? r.descriptionBn || r.descriptionEn
                            : r.descriptionEn || r.descriptionBn,
                      }))
                      .filter((r) => r.title || r.description)
                  : buildProductTimelineRows(product, 'growing', lang);

                return (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-emerald-900/10 bg-[#F4FBF6] p-2.5 sm:p-3 space-y-2">
                      <p className="text-[11px] sm:text-xs font-extrabold text-[#0B4F27]">
                        {lang === 'bn'
                          ? 'প্যাকেজের বীজ অনুযায়ী আলাদা চাষ পদ্ধতি দেখুন:'
                          : 'Select a seed from this package to view its cultivation guide:'}
                      </p>
                      <div
                        data-testid="pdp-package-seed-selector"
                        className="flex flex-wrap gap-1.5"
                      >
                        <button
                          type="button"
                          aria-pressed={activeSeed === null}
                          onClick={() => setSelectedPackageSeedId(null)}
                          className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold border transition-all ${
                            activeSeed === null
                              ? 'bg-[#0F5132] text-white border-[#0F5132] shadow-xs'
                              : 'bg-white text-slate-700 border-emerald-900/15 hover:border-[#0F5132]/40 hover:text-[#0F5132]'
                          }`}
                        >
                          {lang === 'bn' ? 'প্যাকেজ সাধারণ নির্দেশিকা' : 'Package Overview'}
                        </button>
                        {packageSeedGuides.map((guide) => {
                          const isSelected = activeSeed?.id === guide.id;
                          return (
                            <button
                              key={guide.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedPackageSeedId(guide.id)}
                              className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold border transition-all ${
                                isSelected
                                  ? 'bg-[#0F5132] text-white border-[#0F5132] shadow-xs'
                                  : 'bg-white text-slate-700 border-emerald-900/15 hover:border-[#0F5132]/40 hover:text-[#0F5132]'
                              }`}
                            >
                              {lang === 'bn'
                                ? guide.seedNameBn || guide.seedNameEn
                                : guide.seedNameEn || guide.seedNameBn}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {activeSeed && (
                      <div className="flex items-center justify-between gap-2 px-1">
                        <h3 className="text-xs sm:text-sm font-extrabold text-[#0B4F27]">
                          {lang === 'bn'
                            ? `${activeSeed.seedNameBn || activeSeed.seedNameEn} — পূর্ণাঙ্গ চাষ পদ্ধতি`
                            : `${activeSeed.seedNameEn || activeSeed.seedNameBn} — Cultivation Guide`}
                        </h3>
                      </div>
                    )}

                    {renderTimelineRows(
                      activeRows,
                      activeSeed ? `pdp-timeline-growing-${activeSeed.id}` : 'pdp-timeline-growing'
                    )}
                  </div>
                );
              }
            }

            const rows = buildProductTimelineRows(product, tabKey, lang);
            return renderTimelineRows(rows, `pdp-timeline-${tabKey}`);
          };

          const gridColsClass =
            visibleTabs.length === 1
              ? 'grid-cols-1'
              : visibleTabs.length === 2
                ? 'grid-cols-2'
                : visibleTabs.length === 3
                  ? 'grid-cols-3'
                  : 'grid-cols-4';

          return (
            <div className="mt-4 sm:mt-6 border-t border-emerald-900/10 pt-3">
              <div
                role="tablist"
                className={`grid ${gridColsClass} gap-1 p-1 rounded-xl bg-[#EEF7F1] border border-emerald-900/10`}
              >
                {visibleTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = resolvedTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-2 px-1 sm:px-3 rounded-lg text-[10.5px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#15803D] to-[#0B5B2A] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white/75 hover:text-[#0B5B2A]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3.5">
                {resolvedTab === 'details' && renderTimeline('details')}
                {resolvedTab === 'growing' && renderTimeline('growing')}
                {resolvedTab === 'package' && renderTimeline('package')}

                {/* Tab 4: Verified Customer Reviews */}
                {resolvedTab === 'reviews' && (
                  <div className="space-y-3.5">
                    {approvedReviews.length === 0 ? (
                      <p className="text-xs sm:text-sm text-slate-600">
                        {lang === 'bn'
                          ? 'এই পণ্যের জন্য এখনো কোনো অনুমোদিত ভেরিফায়েড রিভিউ নেই।'
                          : 'No verified reviews published for this product yet.'}
                      </p>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {approvedReviews.map((r) => (
                          <div key={r.id} className="shbd-band-sun rounded-xl p-3">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs sm:text-sm font-bold text-slate-900">
                                {r.customerName}
                              </span>
                              <span className="text-xs font-bold text-amber-600 inline-flex items-center gap-0.5 tabular-nums">
                                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                {r.rating}.0
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed">{r.comment}</p>
                            {r.adminReply && (
                              <div className="mt-2 p-2 rounded-lg bg-white/80 border border-emerald-900/10 text-[11px] text-[#0B5B2A]">
                                <strong className="font-bold">
                                  {t(state.settings.brandNameBn, state.settings.brandNameEn, lang)}:
                                </strong>{' '}
                                {r.adminReply}
                              </div>
                            )}
                            <p className="text-[11px] text-[#0B5B2A] font-medium mt-1.5">
                              {formatDateDhaka(r.createdAt, lang)} ·{' '}
                              {lang === 'bn' ? 'ভেরিফায়েড ক্রেতা' : 'Verified Buyer'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Verified Purchase Review Form */}
                    <form
                      className="shbd-band-mint rounded-xl p-3 sm:p-4 space-y-2.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const res = submitReview({
                          orderNumber: reviewForm.orderNumber,
                          phone: reviewForm.phone,
                          productId: product.id,
                          rating: reviewForm.rating,
                          comment: reviewForm.comment,
                        });
                        if (res.ok) {
                          setReviewForm({ orderNumber: '', phone: '', rating: 5, comment: '' });
                          setReviewStatus(
                            lang === 'bn'
                              ? 'আপনার ভেরিফায়েড রিভিউ অনুমোদনের জন্য জমা হয়েছে।'
                              : 'Verified review submitted for approval.'
                          );
                        } else {
                          setReviewStatus(res.error || 'Error');
                        }
                      }}
                    >
                      <p className="text-xs sm:text-sm font-extrabold text-[#083E1E]">
                        {lang === 'bn' ? 'ভেরিফায়েড রিভিউ লিখুন' : 'Write a Verified Review'}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={reviewForm.orderNumber}
                          onChange={(e) =>
                            setReviewForm({ ...reviewForm, orderNumber: e.target.value })
                          }
                          placeholder={
                            lang === 'bn' ? 'অর্ডার নম্বর (SHBD-...)' : 'Order ID (SHBD-...)'
                          }
                          className="h-9 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs font-mono-num uppercase focus:outline-none focus:border-[#15803D]"
                        />
                        <input
                          type="tel"
                          required
                          value={reviewForm.phone}
                          onChange={(e) => setReviewForm({ ...reviewForm, phone: e.target.value })}
                          placeholder="017XXXXXXXX"
                          className="h-9 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs font-mono-num focus:outline-none focus:border-[#15803D]"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-700 mr-1">
                          {lang === 'bn' ? 'রেটিং:' : 'Rating:'}
                        </span>
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            aria-label={`${starVal} stars`}
                            onClick={() => setReviewForm({ ...reviewForm, rating: starVal })}
                            className="p-0.5 text-amber-500 hover:scale-110 transition-transform"
                          >
                            <Star
                              className="w-5 h-5"
                              fill={starVal <= reviewForm.rating ? 'currentColor' : 'none'}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                        placeholder={
                          lang === 'bn'
                            ? 'বীজের মান ও অঙ্কুরোদগম অভিজ্ঞতা লিখুন...'
                            : 'Share your germination experience...'
                        }
                        className="w-full p-2.5 rounded-xl border border-emerald-900/15 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                      />
                      {reviewStatus && (
                        <p className="text-xs font-semibold text-[#0B5B2A]">{reviewStatus}</p>
                      )}
                      <button
                        type="submit"
                        className="btn-shimmer-emerald h-9 px-4 rounded-xl text-xs font-bold"
                      >
                        {lang === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Related Products (Hidden by default; Admin-toggleable) */}
      {pdpCfg.showRelatedProducts && relatedProducts.length > 0 && (
        <section data-testid="pdp-related-products" className="mt-4 sm:mt-5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-[14.5px] sm:text-lg font-extrabold text-[#083E1E]">
              {lang === 'bn' ? 'সম্পর্কিত বীজ ও প্যাকেজ' : 'Related Seeds & Packages'}
            </h2>
            <button
              type="button"
              onClick={() => navigate(category ? `/category/${category.slug}` : '/catalog')}
              className="px-2.5 py-1 rounded-lg bg-[#DCF5E4] text-[#0B5B2A] hover:bg-[#C6EDD2] text-[11px] sm:text-xs font-bold inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{lang === 'bn' ? 'আরও দেখুন' : 'View More'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3.5 lg:gap-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'bn' ? 'ছবির পূর্ণস্ক্রিন ভিউ' : 'Fullscreen image preview'}
          className="fixed inset-0 z-[95] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label="Close preview"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImgIdx((i) => (i - 1 + gallery.length) % gallery.length);
                }}
                className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImgIdx((i) => (i + 1) % gallery.length);
                }}
                className="absolute right-3 sm:right-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[85vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={currentImg}
              alt={t(product.nameBn, product.nameEn, lang)}
              width={1400}
              className="max-h-[80vh] w-auto object-contain rounded-xl"
            />
            {gallery.length > 1 && (
              <p className="text-xs text-white/80 mt-2 tabular-nums">
                {formatCount(selectedImgIdx + 1, lang)} / {formatCount(gallery.length, lang)}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
