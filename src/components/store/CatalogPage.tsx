import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Layers, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trackStoreEvent } from '../../utils/analytics';
import { formatCount, t } from '../../utils/formatters';
import { getEffectivePrice } from '../../utils/pricing';
import { PremiumSelect } from '../common/PremiumSelect';
import { ProductCard } from './ProductCard';

interface CatalogPageProps {
  categorySlug?: string;
}

export const CatalogPage: React.FC<CatalogPageProps> = ({ categorySlug }) => {
  const { state, storefrontConfig, lang, activeProducts, navigate, addRecentSearch } = useStore();
  const listCfg = storefrontConfig.productListing;

  const initialQuery = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') || '';
  }, []);

  const initialSort = useMemo(() => {
    if (typeof window === 'undefined') return 'featured';
    return new URLSearchParams(window.location.search).get('sort') || 'featured';
  }, []);

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>(categorySlug || 'all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(1000);
  const [sortBy, setSortBy] = useState<string>(initialSort);

  useEffect(() => {
    setSelectedCategorySlug(categorySlug || 'all');
  }, [categorySlug]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('q') || '';
      setQuery(q);
      if (q) {
        trackStoreEvent('Search', { search_string: q }, state.settings);
      }
    }
  }, [state.settings]);

  const activeCategory = useMemo(
    () => state.categories.find((c) => c.slug === selectedCategorySlug),
    [state.categories, selectedCategorySlug]
  );

  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories' },
      ...state.categories
        .filter((c) => c.isVisible)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((cat) => ({
          value: cat.slug,
          label: t(cat.nameBn, cat.nameEn, lang),
        })),
    ],
    [state.categories, lang]
  );

  const sortOptions = useMemo(
    () => [
      { value: 'featured', label: lang === 'bn' ? 'জনপ্রিয় ক্রমে' : 'Featured First' },
      { value: 'price-asc', label: lang === 'bn' ? 'কম থেকে বেশি দাম' : 'Price: Low to High' },
      { value: 'price-desc', label: lang === 'bn' ? 'বেশি থেকে কম দাম' : 'Price: High to Low' },
      { value: 'newest', label: lang === 'bn' ? 'নতুন সংগ্রহ' : 'Newest First' },
    ],
    [lang]
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = activeProducts.filter((p) => {
      if (selectedCategorySlug !== 'all' && activeCategory) {
        if (selectedCategorySlug === 'seasonal-seeds') {
          if (!p.isSeasonal && p.categoryId !== activeCategory.id) return false;
        } else if (p.categoryId !== activeCategory.id) {
          return false;
        }
      }
      if (inStockOnly && p.stockQty <= 0) return false;
      if (getEffectivePrice(p) > maxPrice) return false;
      if (q) {
        const hay = `${p.nameBn} ${p.nameEn} ${p.sku} ${p.descriptionBn} ${p.descriptionEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [activeProducts, selectedCategorySlug, activeCategory, inStockOnly, maxPrice, query, sortBy]);

  const hasAnyFilterControl =
    listCfg.showInPageSearch ||
    listCfg.showCategoryFilter ||
    listCfg.showSorting ||
    listCfg.showStockFilter ||
    listCfg.showPriceFilter;

  return (
    <main className="w-full max-w-7xl mx-auto px-1.5 sm:px-6 py-2.5 sm:py-4 pb-8">
      {/* Compact Colorful Category Header Banner */}
      <div className="shbd-band-mint rounded-2xl px-3 py-2.5 sm:px-5 sm:py-3.5 mb-2.5 sm:mb-3">
        <p className="text-[11px] sm:text-xs text-[#0B5B2A]/80 mb-0.5 font-medium">
          <button type="button" onClick={() => navigate('/')} className="hover:underline">
            {lang === 'bn' ? 'হোম' : 'Home'}
          </button>
          {' / '}
          <span className="text-[#083E1E] font-bold">
            {activeCategory
              ? t(activeCategory.nameBn, activeCategory.nameEn, lang)
              : lang === 'bn'
                ? 'সকল বীজ ও প্যাকেজ'
                : 'All Seeds & Packages'}
          </span>
        </p>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-2xl font-extrabold text-[#083E1E] leading-tight">
              {activeCategory
                ? t(activeCategory.nameBn, activeCategory.nameEn, lang)
                : lang === 'bn'
                  ? 'সকল বীজ ও গার্ডেনিং পণ্য'
                  : 'All Seeds & Gardening Kits'}
            </h1>
            {activeCategory && (
              <p className="text-[11.5px] sm:text-xs text-slate-700 mt-0.5">
                {t(activeCategory.descriptionBn, activeCategory.descriptionEn, lang)}
              </p>
            )}
          </div>
          {listCfg.showProductCount && (
            <p
              data-testid="catalog-product-count"
              className="px-2.5 py-1 rounded-lg bg-white/90 border border-emerald-900/12 text-[11px] sm:text-xs font-bold text-[#0B5B2A] tabular-nums"
            >
              {formatCount(filteredProducts.length, lang)}{' '}
              {lang === 'bn' ? 'টি পণ্য' : 'products'}
            </p>
          )}
        </div>
        {query.trim() && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 border border-emerald-900/12 text-xs text-[#0B5B2A] font-semibold">
            <span>
              {lang === 'bn' ? `অনুসন্ধান: "${query}"` : `Search: "${query}"`}
            </span>
            <button
              type="button"
              aria-label="Clear search query"
              onClick={() => {
                setQuery('');
                navigate(selectedCategorySlug === 'all' ? '/catalog' : `/category/${selectedCategorySlug}`);
              }}
              className="text-slate-500 hover:text-red-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Compact Pastel Filter & Sorting Bar (No Duplicate Search by Default) */}
      {hasAnyFilterControl && (
        <div
          data-testid="catalog-filter-bar"
          className="relative z-20 rounded-2xl border border-emerald-900/12 p-2 sm:p-2.5 mb-3 shadow-[0_2px_10px_-6px_rgba(6,59,31,0.14)]"
          style={{ backgroundColor: listCfg.filterBgColor || '#F0FDF4' }}
        >
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-1.5 sm:gap-2 items-center">
            {listCfg.showInPageSearch && (
              <div className="relative col-span-2 lg:col-span-3">
                <Search className="w-4 h-4 text-[#15803D]/70 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  data-testid="catalog-inpage-search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (e.target.value.trim().length > 2) addRecentSearch(e.target.value);
                  }}
                  placeholder={lang === 'bn' ? 'নাম বা SKU দিয়ে খুঁজুন...' : 'Filter by name or SKU...'}
                  className="w-full h-9 sm:h-10 pl-9 pr-3 rounded-xl border border-emerald-900/15 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
              </div>
            )}

            {listCfg.showCategoryFilter && (
              <div className={listCfg.showInPageSearch ? 'col-span-1 lg:col-span-3' : 'col-span-1 lg:col-span-4'}>
                <PremiumSelect
                  ariaLabel={lang === 'bn' ? 'ক্যাটাগরি ফিল্টার' : 'Filter by category'}
                  value={selectedCategorySlug}
                  onChange={(slug) => {
                    setSelectedCategorySlug(slug);
                    navigate(slug === 'all' ? '/catalog' : `/category/${slug}`);
                  }}
                  options={categoryOptions}
                  icon={<Layers className="w-3.5 h-3.5" />}
                />
              </div>
            )}

            {listCfg.showSorting && (
              <div className={listCfg.showInPageSearch ? 'col-span-1 lg:col-span-3' : 'col-span-1 lg:col-span-4'}>
                <PremiumSelect
                  ariaLabel={lang === 'bn' ? 'সাজানোর ক্রম' : 'Sort products'}
                  value={sortBy}
                  onChange={setSortBy}
                  options={sortOptions}
                  icon={<ArrowUpDown className="w-3.5 h-3.5" />}
                />
              </div>
            )}

            {(listCfg.showStockFilter || listCfg.showPriceFilter) && (
              <div
                className={`${
                  listCfg.showInPageSearch ? 'col-span-2 lg:col-span-3' : 'col-span-2 lg:col-span-4'
                } flex items-center justify-between gap-2 px-2.5 py-1.5 h-9 sm:h-10 rounded-xl bg-white border border-emerald-900/12`}
              >
                {listCfg.showStockFilter && (
                  <label className="inline-flex items-center gap-1.5 text-[11.5px] sm:text-xs font-bold text-[#083E1E] cursor-pointer whitespace-nowrap shrink-0">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="w-4 h-4 accent-[#15803D] rounded"
                    />
                    <span>{lang === 'bn' ? 'স্টকে আছে' : 'In stock'}</span>
                  </label>
                )}
                {listCfg.showPriceFilter && (
                  <div className="flex items-center gap-1.5 text-[11.5px] sm:text-xs font-bold text-[#9A3412] tabular-nums ml-auto min-w-0">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                    <span className="whitespace-nowrap">≤ ৳{formatCount(maxPrice, lang)}</span>
                    <input
                      type="range"
                      min={100}
                      max={1000}
                      step={50}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      aria-label="Maximum price"
                      className="w-16 sm:w-20 accent-[#EA580C] shrink-0"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Results Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="shbd-band-sun rounded-2xl p-6 sm:p-8 text-center">
          <p className="text-sm sm:text-base font-extrabold text-[#78350F]">
            {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No matching seeds found'}
          </p>
          <p className="text-xs sm:text-sm text-slate-700 mt-1 mb-4">
            {lang === 'bn'
              ? 'অনুগ্রহ করে ফিল্টার পরিবর্তন করে বা অন্য শব্দ দিয়ে আবার খুঁজুন।'
              : 'Try adjusting your filters or clearing your search query.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategorySlug('all');
              setInStockOnly(false);
              setMaxPrice(1000);
              navigate('/catalog');
            }}
            className="btn-shimmer-emerald inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
          >
            <X className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3.5 lg:gap-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
};
