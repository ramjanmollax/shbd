import { useEffect, useState } from 'react';

/**
 * Mirrors Tailwind grid breakpoints used on storefront product sections:
 * `grid-cols-2 md:grid-cols-3 lg:grid-cols-4`
 */
export function getProductGridColumns(viewportWidth: number): number {
  if (viewportWidth >= 1024) return 4;
  if (viewportWidth >= 768) return 3;
  return 2;
}

export function getDefaultSectionMax(columns: number): number {
  if (columns <= 2) return 4; // 2 clean rows of 2 on mobile
  if (columns === 3) return 6; // 2 clean rows of 3 on tablet
  return 4; // 1 clean full row of 4 larger cards on desktop
}

/**
 * Ensures a product section NEVER renders an awkward orphan single card.
 * Extra cards beyond complete rows naturally remain accessible via "View More".
 */
export function getBalancedSectionCount(
  totalItems: number,
  columns: number,
  maxItems?: number
): number {
  if (totalItems <= 1) return 0;
  const cols = Math.max(2, Math.floor(columns));
  const limit = Math.min(totalItems, maxItems ?? getDefaultSectionMax(cols));
  if (limit < cols) {
    return limit >= 2 ? limit : 0;
  }
  return Math.floor(limit / cols) * cols;
}

export function useProductGridColumns(): number {
  const [cols, setCols] = useState<number>(() =>
    typeof window !== 'undefined' ? getProductGridColumns(window.innerWidth) : 4
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setCols(getProductGridColumns(window.innerWidth));
    onResize();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return cols;
}
