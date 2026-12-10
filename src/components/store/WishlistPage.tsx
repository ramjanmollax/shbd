import React from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from './ProductCard';

export const WishlistPage: React.FC = () => {
  const { wishlist, activeProducts, lang, navigate } = useStore();
  const savedProducts = activeProducts.filter((p) => wishlist.includes(p.id));

  return (
    <main className="w-full max-w-7xl mx-auto px-1.5 sm:px-6 py-2.5 sm:py-4 pb-8">
      <div className="shbd-band-petal rounded-2xl px-3.5 py-3 sm:px-5 sm:py-3.5 mb-3 flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#EC4899] to-[#E11D48] text-white flex items-center justify-center shrink-0 shadow-xs">
          <Heart className="w-4 h-4 fill-current" />
        </span>
        <div>
          <h1 className="text-base sm:text-xl font-extrabold text-[#881337]">
            {lang === 'bn' ? 'পছন্দের বীজ (উইশলিস্ট)' : 'My Wishlist'}
          </h1>
          <p className="text-[11px] sm:text-xs text-[#9F1239]/80">
            {lang === 'bn'
              ? 'আপনার সংরক্ষিত পছন্দের বীজ ও গার্ডেনিং প্যাকেজসমূহ'
              : 'Your saved favorite seeds and gardening packages'}
          </p>
        </div>
      </div>

      {savedProducts.length === 0 ? (
        <div className="shbd-band-sun rounded-2xl p-6 sm:p-8 text-center">
          <p className="text-sm font-extrabold text-[#78350F]">
            {lang === 'bn' ? 'আপনার উইশলিস্ট খালি রয়েছে' : 'Your wishlist is empty'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/catalog')}
            className="btn-shimmer-emerald mt-3.5 px-5 py-2.5 rounded-xl text-xs font-bold"
          >
            {lang === 'bn' ? 'বীজ দেখুন' : 'Browse Seeds'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-1.5 min-[390px]:gap-2 sm:gap-3">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
};
