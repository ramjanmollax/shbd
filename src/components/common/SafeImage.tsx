import React, { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import { getOptimizedImageUrl } from '../../services/cloudinary';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  width?: number;
  loading?: 'lazy' | 'eager';
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  width = 800,
  loading = 'lazy',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center bg-[#EEF3F0] text-[#1B4D3E]/70 p-4 text-center"
      >
        <Sprout className="w-8 h-8 mb-1.5" strokeWidth={1.5} />
        <span className="text-xs font-medium line-clamp-2 max-w-[160px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={getOptimizedImageUrl(src, width)}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
