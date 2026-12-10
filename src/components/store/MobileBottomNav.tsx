import React from 'react';
import { Grid2X2, Home, PackageSearch, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCount } from '../../utils/formatters';

export const MobileBottomNav: React.FC = () => {
  const { currentPath, navigate, cartCount, setIsCartOpen, lang } = useStore();

  const items = [
    {
      key: 'home',
      label: lang === 'bn' ? 'হোম' : 'Home',
      icon: Home,
      active: currentPath === '/',
      onClick: () => navigate('/'),
    },
    {
      key: 'categories',
      label: lang === 'bn' ? 'ক্যাটাগরি' : 'Categories',
      icon: Grid2X2,
      active: currentPath.startsWith('/catalog') || currentPath.startsWith('/category'),
      onClick: () => navigate('/catalog'),
    },
    {
      key: 'cart',
      label: lang === 'bn' ? 'কার্ট' : 'Cart',
      icon: ShoppingBag,
      active: false,
      badge: cartCount,
      onClick: () => setIsCartOpen(true),
    },
    {
      key: 'orders',
      label: lang === 'bn' ? 'অর্ডার' : 'Orders',
      icon: PackageSearch,
      active: currentPath === '/track-order',
      onClick: () => navigate('/track-order'),
    },
    {
      key: 'account',
      label: lang === 'bn' ? 'অ্যাকাউন্ট' : 'Account',
      icon: User,
      active: currentPath === '/account',
      onClick: () => navigate('/account'),
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-emerald-900/12 shadow-[0_-4px_16px_-6px_rgba(6,59,31,0.14)] h-[54px] px-1.5 flex items-center justify-around"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            onClick={item.onClick}
            className={`relative flex flex-col items-center justify-center min-w-[54px] h-10 px-2 rounded-xl text-[10.5px] transition-all ${
              item.active
                ? 'bg-[#E5F6EC] text-[#0B5B2A] font-bold shadow-xs'
                : 'text-slate-600 font-medium hover:text-[#0B5B2A]'
            }`}
          >
            <Icon className={`w-4 h-4 mb-0.5 ${item.active ? 'stroke-[2.3]' : ''}`} />
            <span className="leading-none">{item.label}</span>
            {typeof item.badge === 'number' && item.badge > 0 && (
              <span className="absolute -top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-xs ring-2 ring-white">
                {formatCount(item.badge, lang)}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
