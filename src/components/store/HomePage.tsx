import React, { useMemo, useState } from 'react';
import {
  Apple,
  ArrowRight,
  Banknote,
  BookOpen,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Flower2,
  HelpCircle,
  Leaf,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { HomepageSectionConfig, Product } from '../../types/ecommerce';
import { formatCount, t } from '../../utils/formatters';
import { getBalancedSectionCount, useProductGridColumns } from '../../utils/gridLayout';
import { isWithinSchedule } from '../../utils/storefrontConfig';
import { SafeImage } from '../common/SafeImage';
import { ProductCard } from './ProductCard';

interface SectionStyleConfig {
  bandClass: string;
  iconBg: string;
  headingColor: string;
  ctaClass: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const SECTION_THEMES: Record<string, SectionStyleConfig> = {
  featured_combos: {
    bandClass: 'shbd-band-sun',
    iconBg: 'bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white',
    headingColor: 'text-[#78350F]',
    ctaClass: 'bg-[#FFF3D1] text-[#9A3412] hover:bg-[#FDE68A]',
    Icon: Box,
  },
  best_sellers: {
    bandClass: 'shbd-band-mint',
    iconBg: 'bg-gradient-to-br from-[#16A34A] to-[#0B5B2A] text-white',
    headingColor: 'text-[#083E1E]',
    ctaClass: 'bg-[#DCF5E4] text-[#0B5B2A] hover:bg-[#C6EDD2]',
    Icon: Flame,
  },
  vegetable_seeds: {
    bandClass: 'shbd-band-lime',
    iconBg: 'bg-gradient-to-br from-[#65A30D] to-[#15803D] text-white',
    headingColor: 'text-[#1A4314]',
    ctaClass: 'bg-[#E5F7CE] text-[#365314] hover:bg-[#D4F0B2]',
    Icon: Leaf,
  },
  fruit_seeds: {
    bandClass: 'shbd-band-citrus',
    iconBg: 'bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white',
    headingColor: 'text-[#7C2D12]',
    ctaClass: 'bg-[#FFE6D0] text-[#9A3412] hover:bg-[#FED7AA]',
    Icon: Apple,
  },
  flower_seeds: {
    bandClass: 'shbd-band-petal',
    iconBg: 'bg-gradient-to-br from-[#EC4899] to-[#E11D48] text-white',
    headingColor: 'text-[#881337]',
    ctaClass: 'bg-[#FFE0EA] text-[#9F1239] hover:bg-[#FECDD3]',
    Icon: Flower2,
  },
  new_arrivals: {
    bandClass: 'shbd-band-sage',
    iconBg: 'bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white',
    headingColor: 'text-[#115E59]',
    ctaClass: 'bg-[#D6F2F0] text-[#115E59] hover:bg-[#BDE9E5]',
    Icon: Sparkles,
  },
  seasonal_recommendations: {
    bandClass: 'shbd-band-sun',
    iconBg: 'bg-gradient-to-br from-[#EAB308] to-[#D97706] text-white',
    headingColor: 'text-[#78350F]',
    ctaClass: 'bg-[#FEF0C7] text-[#92400E] hover:bg-[#FDE68A]',
    Icon: Sun,
  },
};

export const HomePage: React.FC = () => {
  const { state, lang, navigate, activeProducts, submitSupport } = useStore();
  const gridCols = useProductGridColumns();
  const [heroIdx, setHeroIdx] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>(state.faqs[0]?.id ?? null);
  const [contactForm, setContactForm] = useState({ name: '', phone: '', subject: '', message: '' });
  const [contactStatus, setContactStatus] = useState<string | null>(null);

  const heroBanners = useMemo(
    () =>
      state.banners
        .filter((b) => b.placement === 'hero' && b.isVisible && isWithinSchedule(b.startDate, b.endDate))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [state.banners]
  );

  const promoBanners = useMemo(
    () =>
      state.banners
        .filter((b) => b.placement === 'promo' && b.isVisible && isWithinSchedule(b.startDate, b.endDate))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [state.banners]
  );

  const orderedSections = useMemo(
    () =>
      state.homepageSections
        .filter((s) => s.isVisible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [state.homepageSections]
  );

  const approvedReviews = useMemo(
    () => state.reviews.filter((r) => r.status === 'Approved'),
    [state.reviews]
  );

  const renderSectionHeader = (
    titleBn: string,
    titleEn: string,
    ctaLabelBn?: string,
    ctaLabelEn?: string,
    ctaPath?: string,
    theme?: SectionStyleConfig
  ) => {
    const Icon = theme?.Icon || Sprout;
    return (
      <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center shrink-0 shadow-xs ${
              theme?.iconBg || 'bg-gradient-to-br from-[#16A34A] to-[#0B5B2A] text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </span>
          <h2
            className={`text-[14.5px] sm:text-lg font-extrabold tracking-[-0.01em] truncate ${
              theme?.headingColor || 'text-[#083E1E]'
            }`}
          >
            {t(titleBn, titleEn, lang)}
          </h2>
        </div>
        {ctaPath && ctaLabelBn && ctaLabelEn && (
          <button
            type="button"
            onClick={() => navigate(ctaPath)}
            className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 transition-colors ${
              theme?.ctaClass || 'bg-[#E2F5E8] text-[#0B5B2A] hover:bg-[#CDEED8]'
            }`}
          >
            <span>{lang === 'bn' ? ctaLabelBn : ctaLabelEn}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  const renderProductSection = (
    section: HomepageSectionConfig,
    items: Product[],
    ctaLabelBn: string,
    ctaLabelEn: string,
    ctaPath: string
  ) => {
    const rawVisible = getBalancedSectionCount(items.length, gridCols);
    const visibleCount = section.cardLimit
      ? Math.min(items.length, section.cardLimit)
      : rawVisible;
    if (visibleCount === 0) return null;
    const slice = items.slice(0, visibleCount);
    const theme = SECTION_THEMES[section.key] || SECTION_THEMES.best_sellers;
    const showCta = section.showViewAll !== false;
    return (
      <section
        key={section.id}
        data-testid={`product-section-${section.key}`}
        className="w-full max-w-7xl mx-auto px-1.5 sm:px-6 pt-3.5 sm:pt-5"
      >
        {renderSectionHeader(
          section.titleBn,
          section.titleEn,
          showCta ? ctaLabelBn : undefined,
          showCta ? ctaLabelEn : undefined,
          showCta ? ctaPath : undefined,
          theme
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3.5 lg:gap-4">
          {slice.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    );
  };

  const renderSection = (section: HomepageSectionConfig) => {
    switch (section.key) {
      case 'hero_slider': {
        const activeBanner = heroBanners[heroIdx % Math.max(1, heroBanners.length)];
        if (!activeBanner) return null;
        return (
          <section
            key={section.id}
            data-testid="hero-banner-section"
            className="max-w-7xl mx-auto px-2 sm:px-6 pt-2.5 sm:pt-3.5"
          >
            <div className="relative rounded-2xl overflow-hidden border border-emerald-900/15 bg-gradient-to-br from-[#073B1E] via-[#0F5C2F] to-[#16733D] shadow-[0_10px_28px_-10px_rgba(6,59,31,0.38)]">
              {/* Soft warm botanical sunlight radial accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -left-12 w-64 h-64 rounded-full bg-amber-300/15 blur-3xl"
              />
              <div className="grid lg:grid-cols-12 items-stretch relative">
                <div className="lg:col-span-6 p-3.5 sm:p-6 lg:p-7 flex flex-col justify-center text-white order-2 lg:order-1">
                  <p className="text-[11px] sm:text-xs font-semibold text-amber-200 mb-1 flex items-center gap-1.5">
                    <Sprout className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
                    <span className="truncate">
                      {t(state.settings.brandNameBn, state.settings.brandNameEn, lang)} ·{' '}
                      {lang === 'bn' ? 'সারাদেশে হোম ডেলিভারি' : 'Nationwide Delivery'}
                    </span>
                  </p>
                  <h1 className="text-[17px] sm:text-2xl lg:text-[30px] font-extrabold leading-[1.24] text-balance">
                    {t(activeBanner.titleBn, activeBanner.titleEn, lang)}
                  </h1>
                  <p className="mt-1.5 sm:mt-2 text-[11.5px] sm:text-sm text-emerald-50/92 max-w-xl leading-relaxed">
                    {t(activeBanner.subtitleBn, activeBanner.subtitleEn, lang)}
                  </p>
                  <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(activeBanner.ctaLink || '/catalog')}
                      className="btn-shimmer-gold h-9 sm:h-10 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <span>{t(activeBanner.ctaTextBn, activeBanner.ctaTextEn, lang)}</span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/track-order')}
                      className="h-9 sm:h-10 px-3 sm:px-4 rounded-xl border border-white/35 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      {lang === 'bn' ? 'অর্ডার ট্র্যাক করুন' : 'Track Order'}
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-6 aspect-[16/9] lg:aspect-auto lg:min-h-[275px] relative order-1 lg:order-2">
                  {activeBanner.mobileImage ? (
                    <>
                      <SafeImage
                        src={activeBanner.mobileImage}
                        alt={t(activeBanner.titleBn, activeBanner.titleEn, lang)}
                        width={760}
                        loading="eager"
                        className="w-full h-full object-cover md:hidden"
                      />
                      <SafeImage
                        src={activeBanner.image}
                        alt={t(activeBanner.titleBn, activeBanner.titleEn, lang)}
                        width={1200}
                        loading="eager"
                        className="hidden md:block w-full h-full object-cover"
                      />
                    </>
                  ) : (
                    <SafeImage
                      src={activeBanner.image}
                      alt={t(activeBanner.titleBn, activeBanner.titleEn, lang)}
                      width={1200}
                      loading="eager"
                      className="w-full h-full object-cover"
                    />
                  )}
                  {heroBanners.length > 1 && (
                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => setHeroIdx((i) => (i - 1 + heroBanners.length) % heroBanners.length)}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 text-[#083E1E] flex items-center justify-center shadow hover:bg-amber-300 transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => setHeroIdx((i) => (i + 1) % heroBanners.length)}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 text-[#083E1E] flex items-center justify-center shadow hover:bg-amber-300 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'benefits_strip':
        return (
          <section
            key={section.id}
            data-testid="benefits-strip-section"
            className="max-w-7xl mx-auto px-2 sm:px-6 pt-3 sm:pt-4 pb-1"
          >
            <div className="rounded-2xl overflow-hidden border border-emerald-900/12 shadow-[0_3px_14px_-6px_rgba(6,59,31,0.14)] bg-white">
              <div className="grid grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    icon: ShieldCheck,
                    title: lang === 'bn' ? 'ল্যাব-পরীক্ষিত বীজ' : 'Lab-Tested Seeds',
                    desc: lang === 'bn' ? 'উচ্চ অঙ্কুরোদগম নিশ্চয়তা' : 'High germination rate',
                    tileBg: 'bg-gradient-to-br from-[#F0FBF3] to-[#FFFFFF]',
                    iconBox: 'bg-[#DCF5E4] text-[#0B5B2A]',
                  },
                  {
                    icon: Truck,
                    title: lang === 'bn' ? '৬৪ জেলায় ডেলিভারি' : '64-District Delivery',
                    desc: lang === 'bn' ? 'দ্রুত হোম ডেলিভারি' : '1–4 day home delivery',
                    tileBg: 'bg-gradient-to-br from-[#EFF8FF] to-[#FFFFFF]',
                    iconBox: 'bg-[#DBEAFE] text-[#1D4ED8]',
                  },
                  {
                    icon: Banknote,
                    title: lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery',
                    desc:
                      lang === 'bn'
                        ? 'পণ্য হাতে পেয়ে টাকা পরিশোধ'
                        : 'Pay safely upon delivery',
                    tileBg: 'bg-gradient-to-br from-[#FFF9EB] to-[#FFFFFF]',
                    iconBox: 'bg-[#FEF3C7] text-[#B45309]',
                  },
                  {
                    icon: Sprout,
                    title: lang === 'bn' ? 'বাংলা চাষ নির্দেশিকা' : 'Growing Guides',
                    desc: lang === 'bn' ? 'ছাদবাগান সহায়তা' : 'Bilingual sowing tips',
                    tileBg: 'bg-gradient-to-br from-[#F4FCEB] to-[#FFFFFF]',
                    iconBox: 'bg-[#E5F7CE] text-[#3F6212]',
                  },
                ].map((b, idx) => {
                  const Icon = b.icon;
                  const borderClasses = [
                    'border-r border-b lg:border-b-0 border-emerald-950/[0.08]',
                    'border-b lg:border-b-0 lg:border-r border-emerald-950/[0.08]',
                    'border-r border-emerald-950/[0.08]',
                    '',
                  ][idx];
                  return (
                    <div
                      key={b.title}
                      className={`px-2.5 py-2 sm:px-3.5 sm:py-3 flex items-center gap-2 sm:gap-2.5 ${b.tileBg} ${borderClasses}`}
                    >
                      <span
                        className={`w-7 h-7 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${b.iconBox}`}
                      >
                        <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-[13px] font-bold text-slate-900 leading-tight">
                          {b.title}
                        </p>
                        <p className="text-[9.5px] sm:text-[11px] text-slate-600 mt-0.5 leading-tight">
                          {b.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'popular_categories':
        return null;

      case 'featured_combos':
        return renderProductSection(
          section,
          activeProducts.filter((p) => p.categoryId === 'cat_combo' || p.isFeatured),
          'সব কম্বো',
          'View Combos',
          '/category/seed-combo-packages'
        );

      case 'best_sellers':
        return renderProductSection(
          section,
          activeProducts.filter((p) => p.isBestSeller),
          'আরও দেখুন',
          'Explore More',
          '/catalog'
        );

      case 'promo_banners': {
        if (!promoBanners.length) return null;
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-2 sm:px-6 pt-3 sm:pt-4">
            <div className="grid grid-cols-2 gap-2 sm:gap-3.5">
              {promoBanners.slice(0, 2).map((ban, idx) => {
                const isFirst = idx === 0;
                return (
                  <div
                    key={ban.id}
                    className={`${
                      isFirst ? 'shbd-band-citrus' : 'shbd-band-mint'
                    } rounded-2xl overflow-hidden flex flex-col md:grid md:grid-cols-12 items-stretch shadow-[0_3px_14px_-6px_rgba(6,59,31,0.12)]`}
                  >
                    <div className="md:col-span-5 aspect-[16/10] md:aspect-auto bg-white/50 md:order-2 overflow-hidden">
                      <SafeImage
                        src={ban.image}
                        alt={t(ban.titleBn, ban.titleEn, lang)}
                        width={500}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="md:col-span-7 p-2.5 sm:p-4 flex flex-col justify-between md:justify-center md:order-1 flex-1">
                      <div>
                        <h3
                          className={`text-[11.5px] sm:text-base font-extrabold leading-snug line-clamp-2 ${
                            isFirst ? 'text-[#7C2D12]' : 'text-[#083E1E]'
                          }`}
                        >
                          {t(ban.titleBn, ban.titleEn, lang)}
                        </h3>
                        <p className="hidden sm:block text-xs text-slate-700 mt-1 line-clamp-2">
                          {t(ban.subtitleBn, ban.subtitleEn, lang)}
                        </p>
                      </div>
                      <div className="mt-2 sm:mt-3">
                        <button
                          type="button"
                          onClick={() => navigate(ban.ctaLink || '/catalog')}
                          className={`${
                            isFirst ? 'btn-shimmer-citrus' : 'btn-shimmer-emerald'
                          } px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap`}
                        >
                          <span>{t(ban.ctaTextBn, ban.ctaTextEn, lang)}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case 'vegetable_seeds':
        return renderProductSection(
          section,
          activeProducts.filter((p) => p.categoryId === 'cat_veg'),
          'সকল সবজি বীজ',
          'All Vegetables',
          '/category/vegetable-seeds'
        );

      case 'fruit_seeds':
        return renderProductSection(
          section,
          activeProducts.filter((p) => p.categoryId === 'cat_fruit'),
          'সকল ফল বীজ',
          'All Fruit Seeds',
          '/category/fruit-seeds'
        );

      case 'flower_seeds':
        return renderProductSection(
          section,
          activeProducts.filter((p) => p.categoryId === 'cat_flower'),
          'সকল ফুল বীজ',
          'All Flower Seeds',
          '/category/flower-seeds'
        );

      case 'new_arrivals':
        return renderProductSection(
          section,
          activeProducts.filter((p) => p.isNewArrival),
          'সব নতুন বীজ',
          'View New Arrivals',
          '/catalog?sort=newest'
        );

      case 'seasonal_recommendations':
        return renderProductSection(
          section,
          activeProducts.filter((p) => p.isSeasonal),
          'মৌসুমি সংগ্রহ',
          'Seasonal Catalog',
          '/category/seasonal-seeds'
        );

      case 'customer_reviews':
        // Hide empty review section instead of leaving blank whitespace
        if (approvedReviews.length === 0) return null;
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-2 sm:px-6 pt-3 sm:pt-4">
            <div className="shbd-band-sun rounded-2xl p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 sm:mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white flex items-center justify-center shrink-0">
                    <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                  </span>
                  <div>
                    <h2 className="text-[14.5px] sm:text-lg font-extrabold text-[#78350F] leading-tight">
                      {t(section.titleBn, section.titleEn, lang)}
                    </h2>
                    <p className="text-[10.5px] sm:text-xs text-[#92400E]/80">
                      {lang === 'bn'
                        ? 'ভেরিফায়েড ক্রেতাদের বাস্তব অভিজ্ঞতা'
                        : 'Verified buyer reviews from delivered orders'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/track-order')}
                  className="px-2.5 py-1 rounded-lg bg-white/90 border border-amber-300 text-[11px] sm:text-xs font-bold text-[#92400E] hover:bg-amber-100 transition-colors"
                >
                  {lang === 'bn' ? 'রিভিউ লিখুন' : 'Submit Review'}
                </button>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                {approvedReviews.slice(0, 6).map((rev) => {
                  const prod = state.products.find((p) => p.id === rev.productId);
                  return (
                    <div
                      key={rev.id}
                      className="bg-white/95 border border-amber-200/80 rounded-xl p-2.5 sm:p-3.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {rev.customerName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-600 text-[10.5px] font-bold tabular-nums shrink-0">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed line-clamp-3">
                        {rev.comment}
                      </p>
                      <p className="text-[10px] text-[#0B5B2A] font-semibold mt-1.5 truncate">
                        {prod ? t(prod.nameBn, prod.nameEn, lang) : ''} · Verified
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'gardening_guides':
        if (state.guides.length === 0) return null;
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-2 sm:px-6 pt-3 sm:pt-4">
            <div className="shbd-band-sage rounded-2xl p-2.5 sm:p-4">
              {renderSectionHeader(section.titleBn, section.titleEn, 'সব গাইড', 'All Guides', '/guides', {
                bandClass: 'shbd-band-sage',
                iconBg: 'bg-gradient-to-br from-[#0D9488] to-[#0B5B2A] text-white',
                headingColor: 'text-[#0F4C45]',
                ctaClass: 'bg-[#D6F2F0] text-[#0F4C45] hover:bg-[#BFE8E4]',
                Icon: BookOpen,
              })}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                {state.guides.map((guide, idx) => {
                  const accentKicker = [
                    'text-[#0B5B2A] bg-[#E5F7EC]',
                    'text-[#B45309] bg-[#FEF3C7]',
                    'text-[#0F766E] bg-[#CCFBF1]',
                  ][idx % 3];
                  return (
                    <article
                      key={guide.id}
                      className={`shbd-card shbd-card-hover rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between ${
                        idx === 2 ? 'col-span-2 lg:col-span-1' : ''
                      }`}
                    >
                      <div>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold mb-1.5 ${accentKicker}`}
                        >
                          {t(guide.seasonBn, guide.seasonEn, lang)} ·{' '}
                          {formatCount(guide.readTimeMinutes, lang)} {lang === 'bn' ? 'মিনিট' : 'min'}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                          {t(guide.titleBn, guide.titleEn, lang)}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-relaxed line-clamp-2">
                          {t(guide.summaryBn, guide.summaryEn, lang)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/guides')}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#0F766E] hover:text-[#0B5B2A] self-start"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'পড়ুন' : 'Read'}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'faq_section': {
        const visibleFaqs = state.faqs.filter((f) => f.isVisible).sort((a, b) => a.sortOrder - b.sortOrder);
        if (!visibleFaqs.length) return null;
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-2 sm:px-6 pt-3 sm:pt-4">
            <div className="shbd-band-mint rounded-2xl p-2.5 sm:p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] text-white flex items-center justify-center shrink-0">
                  <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
                <h2 className="text-[14.5px] sm:text-lg font-extrabold text-[#083E1E]">
                  {t(section.titleBn, section.titleEn, lang)}
                </h2>
              </div>
              <div className="bg-white border border-emerald-900/10 rounded-xl divide-y divide-emerald-950/[0.06] overflow-hidden">
                {visibleFaqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className={isOpen ? 'bg-[#F3FBF6]' : 'bg-white'}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="w-full px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 text-left"
                      >
                        <span
                          className={`text-xs sm:text-sm font-bold leading-snug ${
                            isOpen ? 'text-[#0B5B2A]' : 'text-slate-900'
                          }`}
                        >
                          {t(faq.questionBn, faq.questionEn, lang)}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-[#0B5B2A]' : 'text-slate-400'
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-3 sm:px-4 pb-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {t(faq.answerBn, faq.answerEn, lang)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      }

      case 'contact_support':
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-2 sm:px-6 pt-3 sm:pt-4">
            <div className="rounded-2xl overflow-hidden border border-emerald-900/12 shadow-[0_4px_18px_-8px_rgba(6,59,31,0.16)] bg-white grid md:grid-cols-12">
              {/* Left Botanical Info Box */}
              <div className="md:col-span-5 bg-gradient-to-br from-[#083F21] via-[#105B31] to-[#167342] text-white p-3.5 sm:p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <h2 className="text-[15px] sm:text-lg font-extrabold text-white">
                    {t(section.titleBn, section.titleEn, lang)}
                  </h2>
                  <p className="text-[11.5px] sm:text-sm text-emerald-50/90 leading-relaxed">
                    {lang === 'bn'
                      ? 'বীজ নির্বাচন, অর্ডার বা চাষাবাদ সংক্রান্ত যেকোনো প্রশ্নে সরাসরি আমাদের সাথে যোগাযোগ করুন।'
                      : 'Reach out directly for seed selection advice, order help, or rooftop gardening questions.'}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap md:flex-col gap-2 text-xs sm:text-sm">
                    <a
                      href={`tel:${state.settings.supportPhone}`}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-white font-semibold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="tabular-nums">{state.settings.supportPhone}</span>
                    </a>
                    <a
                      href={`https://wa.me/${state.settings.whatsappNumber}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#22C55E]/25 hover:bg-[#22C55E]/35 border border-emerald-300/30 text-white font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
                      <span>WhatsApp Support</span>
                    </a>
                  </div>
                  <p className="text-[11px] text-emerald-100/80">
                    {t(state.settings.businessHoursBn, state.settings.businessHoursEn, lang)}
                  </p>
                </div>
              </div>

              {/* Right Crisp Tinted Contact Form */}
              <form
                className="md:col-span-7 p-3.5 sm:p-5 bg-gradient-to-br from-[#F8FCF9] to-[#FFFFFF] grid grid-cols-2 gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = submitSupport(contactForm);
                  if (res.ok) {
                    setContactForm({ name: '', phone: '', subject: '', message: '' });
                    setContactStatus(
                      lang === 'bn' ? 'ধন্যবাদ! আপনার বার্তা সংরক্ষিত হয়েছে।' : 'Thank you! Message saved.'
                    );
                  } else {
                    setContactStatus(res.error || 'Error');
                  }
                }}
              >
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
                  className="h-9 sm:h-10 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
                <input
                  type="tel"
                  required
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                  placeholder={lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile (017...)'}
                  className="h-9 sm:h-10 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
                <input
                  type="text"
                  required
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                  placeholder={lang === 'bn' ? 'বিষয়' : 'Subject'}
                  className="col-span-2 h-9 sm:h-10 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
                <textarea
                  rows={2}
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  placeholder={lang === 'bn' ? 'আপনার বার্তা লিখুন...' : 'Write your message...'}
                  className="col-span-2 p-2.5 rounded-xl border border-emerald-900/15 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
                <div className="col-span-2 flex items-center justify-between gap-2 pt-0.5">
                  {contactStatus ? (
                    <span className="text-xs font-semibold text-[#0B5B2A]">{contactStatus}</span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="btn-shimmer-emerald h-9 px-4 sm:px-5 rounded-xl text-xs font-bold"
                  >
                    {lang === 'bn' ? 'বার্তা পাঠান' : 'Send Message'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <main className="pb-2 sm:pb-4">{orderedSections.map((sec) => renderSection(sec))}</main>;
};
