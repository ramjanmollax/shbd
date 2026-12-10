import React from 'react';
import { Check, Heart, ShoppingCart, Sprout, Zap } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types/ecommerce';
import { formatBDT, formatCount, t } from '../../utils/formatters';
import { getDiscountPercent, getEffectivePrice } from '../../utils/pricing';
import { SafeImage } from '../common/SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { state, storefrontConfig, lang, navigate, addToCart, toggleWishlist, wishlist } = useStore();
  const cfg = storefrontConfig.productCard;
  const shimmerActive = cfg.shimmerEnabled && storefrontConfig.appearance.shimmerEnabled;

  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const inStock = product.stockQty > 0;
  const isWishlisted = wishlist.includes(product.id);
  const category = state.categories.find((c) => c.id === product.categoryId);

  const ratioClass =
    cfg.imageRatio === '1:1'
      ? 'aspect-square'
      : cfg.imageRatio === '4:5'
        ? 'aspect-[4/5]'
        : 'aspect-square sm:aspect-[4/3]';

  const radiusClass =
    cfg.cardRadius === 'sm'
      ? 'rounded-lg'
      : cfg.cardRadius === 'md'
        ? 'rounded-xl'
        : cfg.cardRadius === 'xl'
          ? 'rounded-3xl'
          : 'rounded-2xl';

  const handleOpenDetails = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(`/product/${product.slug}`);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!inStock) return;
    addToCart(product.id, 1, false);
    navigate('/checkout');
  };

  const showMetaRow = cfg.showCategoryName || (inStock && cfg.showStockLabel) || !inStock;

  return (
    <article
      data-testid="product-card"
      className={`group w-full min-w-0 h-full shbd-card shbd-card-hover ${radiusClass} flex flex-col overflow-hidden`}
    >
      {/* Generous Uniform Product Image (Full-bleed & taller on mobile) */}
      <div className="p-0 sm:p-2 pb-0">
        <div
          className={`relative ${ratioClass} rounded-none sm:rounded-xl bg-gradient-to-br from-[#EAF6EE] to-[#F7FBF6] overflow-hidden sm:ring-1 sm:ring-emerald-900/[0.06]`}
        >
          <a
            href={`/product/${product.slug}`}
            onClick={handleOpenDetails}
            className="block w-full h-full"
          >
            <SafeImage
              src={product.images[0]}
              alt={t(product.nameBn, product.nameEn, lang)}
              width={560}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
                !inStock ? 'opacity-75 grayscale-[25%]' : ''
              }`}
            />
          </a>

          {/* Real Discount Badge (Top-Left) */}
          {cfg.showDiscountBadge && discountPct > 0 && inStock && (
            <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-gradient-to-r from-[#E11D48] to-[#F97316] text-white text-[10.5px] sm:text-xs font-extrabold leading-none px-2 sm:px-2.5 py-1 rounded-lg shadow-sm tabular-nums">
              -{formatCount(discountPct, lang)}%
            </span>
          )}

          {/* Out of Stock Badge (Always visible when stock === 0) */}
          {!inStock && (
            <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-red-600/95 text-white text-[10.5px] sm:text-xs font-extrabold leading-none px-2 py-1 rounded-lg shadow-sm">
              {lang === 'bn' ? 'স্টক শেষ' : 'Out of Stock'}
            </span>
          )}

          {/* Circular Wishlist Button (Top-Right) */}
          {cfg.showWishlist && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(product.id);
              }}
              aria-label={
                isWishlisted
                  ? `Remove ${product.nameEn} from wishlist`
                  : `Add ${product.nameEn} to wishlist`
              }
              className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shadow-sm transition-all ${
                isWishlisted
                  ? 'bg-[#FFEAF0] text-[#E11D48] ring-1 ring-[#E11D48]/30 scale-105'
                  : 'bg-white/95 text-slate-700 hover:text-[#E11D48] hover:bg-[#FFF5F7]'
              }`}
            >
              <Heart className="w-4 h-4 sm:w-[17px] sm:h-[17px]" fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
      </div>

      {/* Clean Product Information */}
      <div className="p-2.5 sm:p-3.5 pt-2 sm:pt-3 flex-1 flex flex-col">
        {/* Optional Category / Stock Meta Row (Hidden by default when in-stock for clean cards) */}
        {showMetaRow && (
          <div className="flex items-center gap-1 sm:gap-1.5 text-[10.5px] sm:text-xs leading-none mb-1.5 min-w-0">
            {cfg.showCategoryName && (
              <span className="inline-flex items-center gap-1 text-[#0E5930] font-semibold min-w-0">
                <Sprout className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                <span className="truncate">
                  {category ? t(category.nameBn, category.nameEn, lang) : lang === 'bn' ? 'বীজ' : 'Seeds'}
                </span>
              </span>
            )}
            {cfg.showCategoryName && (cfg.showStockLabel || !inStock) && (
              <span className="text-emerald-200 shrink-0" aria-hidden="true">
                |
              </span>
            )}
            {inStock && cfg.showStockLabel && (
              <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[#15803D] font-semibold shrink-0 whitespace-nowrap">
                <span className="w-3.5 h-3.5 rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
                <span>{lang === 'bn' ? 'স্টকে আছে' : 'In Stock'}</span>
              </span>
            )}
            {!inStock && (
              <span className="text-[#DC2626] font-bold shrink-0 whitespace-nowrap">
                {lang === 'bn' ? 'স্টক শেষ' : 'Out of Stock'}
              </span>
            )}
          </div>
        )}

        {/* Bold 2-Line Clamped Title */}
        <h3 className="text-[13px] sm:text-[15px] font-bold text-slate-900 leading-[1.35] line-clamp-2 min-h-[2.65em] mb-1.5">
          <a
            href={`/product/${product.slug}`}
            onClick={handleOpenDetails}
            className="hover:text-[#0B5B2A] transition-colors"
          >
            {t(product.nameBn, product.nameEn, lang)}
          </a>
        </h3>

        {/* Clean Price Row (Dark Green Sale Price + Gray Strikethrough Regular Price) */}
        <div className="mt-auto pt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
          <span className="text-[16px] sm:text-[19px] font-extrabold text-[#0B5B2A] leading-none">
            {formatBDT(effectivePrice, lang)}
          </span>
          {discountPct > 0 && cfg.showPreviousPrice && (
            <span className="text-[11px] sm:text-[13px] text-slate-400 line-through leading-none">
              {formatBDT(product.regularPrice, lang)}
            </span>
          )}
          {discountPct > 0 && cfg.showDuplicateDiscountBadge && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#FFF1E6] text-[#C2410C] border border-orange-200/70 text-[10px] sm:text-[11px] font-bold leading-none whitespace-nowrap">
              {formatCount(discountPct, lang)}% {lang === 'bn' ? 'ছাড়' : 'OFF'}
            </span>
          )}
        </div>

        {/* Side-by-Side Full-Label Action Buttons (Zero Truncation) */}
        <div className="mt-2 sm:mt-3 grid grid-cols-2 gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product.id, 1, true)}
            className="btn-cart-outline min-w-0 h-9 sm:h-10 px-1 sm:px-2.5 rounded-xl text-[10px] max-[359px]:text-[9px] sm:text-[12.5px] font-bold leading-none inline-flex items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="w-3.5 h-3.5 max-[359px]:w-2.5 max-[359px]:h-2.5 sm:w-4 sm:h-4 shrink-0" />
            <span>{t(cfg.cartButtonTextBn, cfg.cartButtonTextEn, lang)}</span>
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={handleBuyNow}
            className={`${
              shimmerActive ? 'btn-shimmer-emerald' : 'bg-[#166534] hover:bg-[#14532D] text-white transition-colors'
            } min-w-0 h-9 sm:h-10 px-1 sm:px-2.5 rounded-xl text-[10px] max-[359px]:text-[9px] sm:text-[12.5px] font-bold leading-none inline-flex items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            <Zap className="w-3.5 h-3.5 max-[359px]:w-2.5 max-[359px]:h-2.5 sm:w-4 sm:h-4 fill-amber-300 text-amber-300 shrink-0" />
            <span>{t(cfg.buyNowButtonTextBn, cfg.buyNowButtonTextEn, lang)}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
