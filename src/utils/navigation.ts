export type DrawerIconKey =
  | 'catalog'
  | 'vegetable'
  | 'fruit'
  | 'flower'
  | 'combo'
  | 'seasonal'
  | 'tools'
  | 'track'
  | 'wishlist'
  | 'guides'
  | 'contact'
  | 'default';

/**
 * Strips query string and normalizes trailing slash for reliable active-route highlighting.
 */
export function normalizeRoutePath(path: string): string {
  const withoutQuery = (path || '/').split('?')[0].split('#')[0];
  if (!withoutQuery || withoutQuery === '/') return '/';
  return withoutQuery.replace(/\/+$/, '') || '/';
}

export function isNavPathActive(currentPath: string, targetPath: string): boolean {
  return normalizeRoutePath(currentPath) === normalizeRoutePath(targetPath);
}

/**
 * Resolves the appropriate Lucide icon key for any dynamic category from Google Sheets / Admin Panel.
 */
export function resolveCategoryIconKey(slug: string, nameEn = ''): DrawerIconKey {
  const key = `${slug} ${nameEn}`.toLowerCase();
  if (key.includes('veg') || key.includes('সবজি')) return 'vegetable';
  if (key.includes('fruit') || key.includes('ফল')) return 'fruit';
  if (key.includes('flower') || key.includes('ফুল')) return 'flower';
  if (key.includes('combo') || key.includes('kit') || key.includes('প্যাকেজ')) return 'combo';
  if (key.includes('season') || key.includes('মৌসুম')) return 'seasonal';
  if (key.includes('tool') || key.includes('accessor') || key.includes('এক্সেসরিজ')) return 'tools';
  return 'default';
}

/**
 * Determines whether the Admin Console route should be rendered for the active deployment mode.
 * Storefront builds (`VITE_APP_MODE === 'store'`) never expose `/admin`.
 */
export function isAdminRouteAllowed(
  appMode: 'combined' | 'store' | 'admin',
  currentPath: string
): boolean {
  if (appMode === 'admin') return true;
  if (appMode === 'store') return false;
  return normalizeRoutePath(currentPath).startsWith('/admin');
}
