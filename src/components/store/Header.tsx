import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  Menu,
  PackageSearch,
  Search,
  ShoppingBag,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBDT, formatCount, t } from '../../utils/formatters';
import { isNavPathActive } from '../../utils/navigation';
import { getEffectivePrice } from '../../utils/pricing';
import { resolveCategoryTabItems } from '../../utils/storefrontConfig';
import { BrandLogo } from '../common/BrandLogo';
import { SafeImage } from '../common/SafeImage';
import { MobileNavDrawer } from './MobileNavDrawer';

export const Header: React.FC = () => {
  const {
    state,
    storefrontConfig,
    lang,
    setLang,
    navigate,
    currentPath,
    cartCount,
    wishlist,
    setIsCartOpen,
    activeProducts,
    recentSearches,
    addRecentSearch,
  } = useStore();
  const headerCfg = storefrontConfig.header;
  const catTabsCfg = storefrontConfig.categoryTabs;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const tabsScrollRef = useRef<HTMLDivElement>(null);

  const visibleCategories = useMemo(
    () =>
      state.categories
        .filter((c) => c.isVisible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [state.categories]
  );

  const tabCategories = useMemo(
    () => resolveCategoryTabItems(state.categories, catTabsCfg.categoryIds),
    [state.categories, catTabsCfg.categoryIds]
  );

  const normalizedPath = useMemo(
    () => currentPath.split('?')[0].replace(/\/+$/, '') || '/',
    [currentPath]
  );

  const activeCategorySlug = useMemo(() => {
    if (!normalizedPath.startsWith('/category/')) return null;
    try {
      return decodeURIComponent(normalizedPath.slice('/category/'.length));
    } catch {
      return normalizedPath.slice('/category/'.length);
    }
  }, [normalizedPath]);

  const isAllTabActive =
    activeCategorySlug === null && (normalizedPath === '/' || normalizedPath === '/catalog');

  const showCategoryTabsBar =
    catTabsCfg.enabled &&
    (normalizedPath === '/' ||
      normalizedPath === '/catalog' ||
      normalizedPath.startsWith('/category/'));

  useEffect(() => {
    const container = tabsScrollRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>('[data-active="true"]');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [normalizedPath]);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return activeProducts
      .filter(
        (p) =>
          p.nameBn.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.descriptionBn.toLowerCase().includes(q) ||
          p.descriptionEn.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [searchQuery, activeProducts]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    if (!clean) {
      navigate('/catalog');
      return;
    }
    addRecentSearch(clean);
    setSearchFocused(false);
    navigate(`/catalog?q=${encodeURIComponent(clean)}`);
  };

  const trackActive = isNavPathActive(currentPath, '/track-order');
  const wishlistActive = isNavPathActive(currentPath, '/wishlist');
  const accountActive = isNavPathActive(currentPath, '/account');

  return (
    <>
      {/* Slim Dismissible Premium Announcement Strip (non-sticky so mobile sticky cap stays <= 15%) */}
      {state.settings.announcementEnabled && !announcementDismissed && (
        <div className="bg-gradient-to-r from-[#083B1F] via-[#126234] to-[#0B4A2A] text-emerald-50 border-b border-amber-300/20">
          <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-7 sm:h-8 flex items-center justify-between gap-2.5">
            <span className="hidden sm:block w-6 shrink-0" aria-hidden="true" />
            <p className="flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium tracking-[0.01em] truncate min-w-0">
              <Truck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                {t(state.settings.announcementBn, state.settings.announcementEn, lang)}
              </span>
            </p>
            <button
              type="button"
              aria-label="Dismiss announcement"
              onClick={() => setAnnouncementDismissed(true)}
              className="w-6 h-6 rounded-full text-emerald-100/75 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Header */}
      <header
        className={`${
          headerCfg.stickyHeader ? 'sticky top-0' : 'relative'
        } z-40 backdrop-blur-md border-b border-emerald-900/10 shadow-[0_3px_14px_-5px_rgba(11,91,42,0.12)]`}
        style={{ backgroundColor: headerCfg.headerBg ? `${headerCfg.headerBg}f2` : 'rgba(255,255,255,0.95)' }}
      >
        {/* Single Unified Top Row (Mobile + Desktop) */}
        <div className="relative max-w-7xl mx-auto px-2.5 sm:px-6 h-[52px] md:h-[64px] flex items-center justify-between gap-1.5 sm:gap-3 md:gap-5 lg:gap-6">
          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label={lang === 'bn' ? 'মেনু খুলুন' : 'Open menu'}
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden -ml-0.5 rounded-xl bg-[#ECF7F0] text-[#0B5B2A] hover:bg-[#DCF1E3] w-9 h-9 flex items-center justify-center shrink-0 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Logo Lockup */}
          <a
            href="/"
            aria-label={t(state.settings.brandNameBn, state.settings.brandNameEn, lang)}
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="group flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0"
          >
            <BrandLogo
              size="md"
              className="!w-8 !h-8 sm:!w-9 sm:!h-9 md:!w-10 md:!h-10 !rounded-xl border-emerald-900/15 shadow-[0_2px_6px_rgba(11,91,42,0.12)] group-hover:border-[#15803D]/40 transition-colors"
            />
            <div className="hidden sm:flex flex-col">
              <span className="text-[#0B4F27] font-extrabold text-[16px] md:text-[20px] leading-none tracking-[-0.02em] group-hover:text-[#15803D] transition-colors">
                {t(state.settings.brandNameBn, state.settings.brandNameEn, lang)}
              </span>
              <span className="hidden xl:block text-[10.5px] font-semibold text-[#D97706] tracking-[0.015em] mt-1 leading-none">
                {lang === 'bn' ? 'পরীক্ষিত বীজ ও ছাদবাগান স্টোর' : 'Tested Botanical Seed Store'}
              </span>
            </div>
          </a>

          {/* Unified Premium Inline Search Bar (Inside Header on Mobile & Desktop) */}
          {headerCfg.showSearchBar ? (
          <div className="flex-1 min-w-0 max-w-[560px] static md:relative">
            <form
              onSubmit={handleSearchSubmit}
              className="relative flex items-center h-9 sm:h-10 md:h-10 rounded-full border border-emerald-800/15 bg-[#EEF7F1] shadow-[inset_0_1px_2px_rgba(6,59,31,0.05)] hover:border-emerald-700/30 focus-within:bg-white focus-within:border-[#15803D] focus-within:ring-[3px] focus-within:ring-[#15803D]/15 focus-within:shadow-[0_6px_18px_-6px_rgba(6,59,31,0.18)] transition-all duration-150"
            >
              <Search className="hidden sm:block w-4 h-4 text-[#15803D]/70 ml-3.5 shrink-0 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'বীজ, ফল বা কম্বো খুঁজুন...'
                    : 'Search seeds or combos...'
                }
                aria-label={lang === 'bn' ? 'বীজ খুঁজুন' : 'Search seeds'}
                className="flex-1 min-w-0 h-full pl-3.5 sm:pl-2.5 pr-1 bg-transparent text-[12.5px] sm:text-[13.5px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="w-6 h-6 sm:w-7 sm:h-7 mr-0.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label={lang === 'bn' ? 'খুঁজুন' : 'Submit search'}
                className="h-7 w-7 sm:h-8 sm:w-auto sm:px-3 xl:px-3.5 mr-1 rounded-full bg-gradient-to-b from-[#126234] to-[#094723] hover:from-[#0E512B] hover:to-[#073A1C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs transition-all shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{lang === 'bn' ? 'খুঁজুন' : 'Search'}</span>
              </button>
            </form>

            {/* Instant Search Dropdown (Full-width on mobile, anchored on desktop) */}
            {searchFocused && (searchQuery.trim() || recentSearches.length > 0) && (
              <div className="absolute left-2.5 right-2.5 top-full mt-1.5 md:left-0 md:right-0 md:mt-2 bg-white border border-emerald-950/10 rounded-2xl shadow-xl shadow-emerald-950/15 z-50 overflow-hidden">
                {searchQuery.trim() ? (
                  suggestions.length > 0 ? (
                    <div className="divide-y divide-slate-100 max-h-[65vh] overflow-y-auto">
                      {suggestions.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={() => {
                            addRecentSearch(searchQuery);
                            navigate(`/product/${p.slug}`);
                          }}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[#F3F8F5] transition-colors"
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-100 bg-slate-50">
                            <SafeImage src={p.images[0]} alt={p.nameEn} width={120} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {t(p.nameBn, p.nameEn, lang)}
                            </p>
                            <p className="text-xs font-semibold text-[#0B5B2A] tabular-nums">
                              {formatBDT(getEffectivePrice(p), lang)}
                            </p>
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onMouseDown={() => {
                          addRecentSearch(searchQuery);
                          navigate(`/catalog?q=${encodeURIComponent(searchQuery.trim())}`);
                        }}
                        className="w-full px-3.5 py-2.5 text-xs font-semibold text-[#0B5B2A] bg-[#F7FAF8] hover:bg-[#EDF5F0] text-center transition-colors"
                      >
                        {lang === 'bn' ? `"${searchQuery}" এর সব ফলাফল দেখুন` : `View all results for "${searchQuery}"`}
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs text-slate-500">
                      {lang === 'bn' ? 'কোনো বীজ পাওয়া যায়নি' : 'No matching seeds found'}
                    </div>
                  )
                ) : (
                  <div className="p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                      {lang === 'bn' ? 'সাম্প্রতিক অনুসন্ধান' : 'Recent Searches'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onMouseDown={() => {
                            setSearchQuery(term);
                            navigate(`/catalog?q=${encodeURIComponent(term)}`);
                          }}
                          className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50/70 text-slate-700 hover:border-[#0B5B2A] hover:bg-[#F3F8F5] hover:text-[#0B5B2A] transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          ) : (
            <div className="flex-1" />
          )}

          {/* Right Action Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Segmented Language Switcher */}
            {headerCfg.showLanguageSwitcher && (
            <div
              role="group"
              aria-label={lang === 'bn' ? 'ভাষা নির্বাচন' : 'Select language'}
              className="hidden md:inline-flex items-center p-0.5 h-9 rounded-full bg-[#F1F6F3] border border-emerald-950/10 shrink-0"
            >
              <button
                type="button"
                aria-label="Switch language to Bengali"
                aria-pressed={lang === 'bn'}
                onClick={() => setLang('bn')}
                className={`h-full px-2.5 rounded-full text-[11.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                  lang === 'bn'
                    ? 'bg-[#0B5B2A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B5B2A]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                aria-label="Switch language to English"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
                className={`h-full px-2.5 rounded-full text-[11.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#0B5B2A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B5B2A]'
                }`}
              >
                EN
              </button>
            </div>
            )}

            <span
              aria-hidden="true"
              className="hidden lg:block h-5 w-px bg-emerald-950/10 mx-0.5 shrink-0"
            />

            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg text-[12.5px] transition-colors duration-150 whitespace-nowrap shrink-0 ${
                trackActive
                  ? 'bg-[#E9F3EC] text-[#0B5B2A] font-semibold'
                  : 'text-slate-700 font-medium hover:bg-[#F2F7F4] hover:text-[#0B5B2A]'
              }`}
            >
              <PackageSearch className="w-4 h-4 text-[#0B5B2A]/85 shrink-0" />
              <span>{lang === 'bn' ? 'অর্ডার ট্র্যাক' : 'Track Order'}</span>
            </button>

            {headerCfg.showWishlist && (
            <button
              type="button"
              aria-label={lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}
              onClick={() => navigate('/wishlist')}
              className={`hidden md:inline-flex relative items-center justify-center w-9 h-9 rounded-lg transition-colors duration-150 shrink-0 ${
                wishlistActive
                  ? 'bg-[#E9F3EC] text-[#0B5B2A]'
                  : 'text-slate-700 hover:bg-[#F2F7F4] hover:text-[#0B5B2A]'
              }`}
            >
              <Heart className="w-[17px] h-[17px]" />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-amber-400 text-[#0E2E24] ring-2 ring-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {formatCount(wishlist.length, lang)}
                </span>
              )}
            </button>
            )}

            {headerCfg.showAccount && (
            <button
              type="button"
              aria-label={lang === 'bn' ? 'অ্যাকাউন্ট' : 'Account'}
              onClick={() => navigate('/account')}
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg text-[12.5px] transition-colors duration-150 whitespace-nowrap shrink-0 ${
                accountActive
                  ? 'bg-[#E9F3EC] text-[#0B5B2A] font-semibold'
                  : 'text-slate-700 font-medium hover:bg-[#F2F7F4] hover:text-[#0B5B2A]'
              }`}
            >
              <User className="w-4 h-4 text-[#0B5B2A]/85 shrink-0" />
              <span>{lang === 'bn' ? 'অ্যাকাউন্ট' : 'Account'}</span>
            </button>
            )}

            {/* Elevated Pill Cart CTA */}
            {headerCfg.showCart && (
            <button
              type="button"
              aria-label={lang === 'bn' ? 'শপিং কার্ট খুলুন' : 'Open shopping cart'}
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 h-9 md:h-10 rounded-full bg-gradient-to-b from-[#136136] to-[#0B4725] hover:from-[#0E512C] hover:to-[#08391D] text-white text-xs font-semibold shadow-sm shadow-emerald-950/20 ring-1 ring-inset ring-white/12 transition-all duration-150 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'কার্ট' : 'Cart'}</span>
              <span
                data-testid="header-cart-count"
                className="min-w-[19px] h-[19px] px-1.5 rounded-full bg-amber-400 text-[#0E2E24] text-[10.5px] font-bold flex items-center justify-center tabular-nums"
              >
                {formatCount(cartCount, lang)}
              </span>
            </button>
            )}
          </div>
        </div>

        {/* Horizontal Scrollable Pill Category Tabs (Home, Catalog & Category pages only) */}
        {showCategoryTabsBar && (
          <nav
            data-testid="category-tabs-bar"
            aria-label={lang === 'bn' ? 'ক্যাটাগরি মেনু' : 'Category navigation'}
            className="w-full max-w-full overflow-x-clip border-t border-emerald-950/[0.07] bg-white/95"
          >
            <div className="max-w-7xl mx-auto px-2 sm:px-6 py-1.5 sm:py-2">
              <div
                ref={tabsScrollRef}
                role="tablist"
                aria-label={lang === 'bn' ? 'ক্যাটাগরি ট্যাব' : 'Category tabs'}
                className="flex flex-nowrap items-center overflow-x-auto no-scrollbar shbd-cat-tabs-scroll touch-pan-x py-0.5"
                style={{ gap: `${catTabsCfg.tabSpacing}px` }}
              >
                {[
                  {
                    id: '__all__',
                    label: lang === 'bn' ? 'সকল' : 'All',
                    path: '/catalog',
                    active: isAllTabActive,
                  },
                  ...tabCategories.map((cat) => ({
                    id: cat.id,
                    label: t(cat.nameBn, cat.nameEn, lang),
                    path: `/category/${cat.slug}`,
                    active: activeCategorySlug === cat.slug,
                  })),
                ].map((tab) => (
                  <a
                    key={tab.id}
                    href={tab.path}
                    role="tab"
                    aria-selected={tab.active}
                    aria-current={tab.active ? 'page' : undefined}
                    data-active={tab.active ? 'true' : 'false'}
                    data-testid={`category-tab-${tab.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(tab.path);
                    }}
                    className="inline-flex items-center justify-center whitespace-nowrap shrink-0 leading-none select-none border transition-all duration-200 px-3.5 sm:px-4 h-[32px] sm:h-[34px] hover:opacity-95 active:scale-[0.98]"
                    style={{
                      borderRadius: `${catTabsCfg.borderRadius}px`,
                      fontSize: `${catTabsCfg.fontSize}px`,
                      backgroundColor: tab.active
                        ? catTabsCfg.activeBgColor
                        : catTabsCfg.inactiveBgColor,
                      color: tab.active ? '#FFFFFF' : catTabsCfg.textColor,
                      borderColor: tab.active
                        ? catTabsCfg.activeBgColor
                        : catTabsCfg.borderColor,
                      fontWeight: tab.active ? 700 : 600,
                      boxShadow: tab.active
                        ? '0 4px 12px -3px rgba(20, 91, 47, 0.36), 0 1px 3px rgba(20, 91, 47, 0.18)'
                        : '0 1px 2px rgba(15, 23, 42, 0.03)',
                    }}
                  >
                    {tab.label}
                  </a>
                ))}
              </div>
            </div>
          </nav>
        )}
      </header>

      <MobileNavDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        visibleCategories={visibleCategories}
      />
    </>
  );
};
