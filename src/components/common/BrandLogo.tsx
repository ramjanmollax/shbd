import React, { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getOptimizedImageUrl } from '../../services/cloudinary';
import { t } from '../../utils/formatters';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-md',
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-10 h-10 rounded-lg',
  lg: 'w-12 h-12 rounded-xl',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  tone = 'light',
  className = '',
}) => {
  const { state, lang } = useStore();
  const logoUrl = state.settings.logoUrl?.trim() || '';
  const alt = t(state.settings.brandNameBn, state.settings.brandNameEn, lang) || 'Seed Haven Bd';
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [logoUrl]);

  const frameClass =
    tone === 'dark'
      ? 'bg-white border border-white/20 shadow-sm'
      : 'bg-white border border-slate-200/90';

  if (!logoUrl || hasError) {
    return (
      <span
        className={`${SIZE_CLASSES[size]} bg-[#1B4D3E] text-white flex items-center justify-center shrink-0 ${className}`}
      >
        <Sprout className="w-1/2 h-1/2" />
      </span>
    );
  }

  return (
    <span
      className={`${SIZE_CLASSES[size]} ${frameClass} inline-flex items-center justify-center overflow-hidden p-0.5 shrink-0 ${className}`}
    >
      <img
        src={getOptimizedImageUrl(logoUrl, 240)}
        alt={alt}
        className="w-full h-full object-contain"
        onError={() => setHasError(true)}
      />
    </span>
  );
};
