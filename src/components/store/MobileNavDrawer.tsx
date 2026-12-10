import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Apple,
  BookOpen,
  Box,
  ChevronRight,
  Flower2,
  Globe,
  Headphones,
  Heart,
  Layers,
  Leaf,
  Sprout,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Category } from '../../types/ecommerce';
import { formatCount, t } from '../../utils/formatters';
import {
  type DrawerIconKey,
  isNavPathActive,
  resolveCategoryIconKey,
} from '../../utils/navigation';
import { BrandLogo } from '../common/BrandLogo';

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  visibleCategories: Category[];
}

const ICON_MAP: Record<DrawerIconKey, React.ComponentType<{ className?: string }>> = {
  catalog: Layers,
  vegetable: Leaf,
  fruit: Apple,
  flower: Flower2,
  combo: Box,
  seasonal: Sprout,
  tools: Wrench,
  track: Truck,
  wishlist: Heart,
  guides: BookOpen,
  contact: Headphones,
  default: Sprout,
};

const DRAWER_ICON_TONES: Record<DrawerIconKey, string> = {
  catalog: 'bg-[#E5F6EC] text-[#0B5B2A]',
  vegetable: 'bg-[#E3F8EA] text-[#15803D]',
  fruit: 'bg-[#FFF0E5] text-[#EA580C]',
  flower: 'bg-[#FFEAF0] text-[#E11D48]',
  combo: 'bg-[#FEF5DC] text-[#B45309]',
  seasonal: 'bg-[#ECF9DF] text-[#4D7C0F]',
  tools: 'bg-[#E6F4F6] text-[#0F766E]',
  track: 'bg-[#EBF3FF] text-[#1D4ED8]',
  wishlist: 'bg-[#FFEAF0] text-[#E11D48]',
  guides: 'bg-[#FEF5DC] text-[#B45309]',
  contact: 'bg-[#E6F4F6] text-[#0F766E]',
  default: 'bg-[#E5F6EC] text-[#0B5B2A]',
};

interface DrawerNavItem {
  id: string;
  label: string;
  path: string;
  iconKey: DrawerIconKey;
  badgeCount?: number;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  open,
  onClose,
  visibleCategories,
}) => {
  const { state, lang, setLang, navigate, currentPath, wishlist } = useStore();

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const handleNavigate = (path: string) => {
    onClose();
    navigate(path);
  };

  const catalogItems: DrawerNavItem[] = [
    {
      id: 'all-seeds',
      label: lang === 'bn' ? 'সকল বীজ ও প্যাকেজ' : 'All Seeds & Packages',
      path: '/catalog',
      iconKey: 'catalog',
    },
    ...visibleCategories.map((cat) => ({
      id: cat.id,
      label: t(cat.nameBn, cat.nameEn, lang),
      path: `/category/${cat.slug}`,
      iconKey: resolveCategoryIconKey(cat.slug, cat.nameEn),
    })),
  ];

  const utilityItems: DrawerNavItem[] = [
    {
      id: 'track-order',
      label: lang === 'bn' ? 'অর্ডার ট্র্যাকিং' : 'Track Order',
      path: '/track-order',
      iconKey: 'track',
    },
    {
      id: 'wishlist',
      label: lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist',
      path: '/wishlist',
      iconKey: 'wishlist',
      badgeCount: wishlist.length,
    },
    {
      id: 'guides',
      label: lang === 'bn' ? 'বাগান পরিচর্যা গাইড' : 'Gardening Guides',
      path: '/guides',
      iconKey: 'guides',
    },
    {
      id: 'contact',
      label: lang === 'bn' ? 'যোগাযোগ ও সহায়তা' : 'Contact & Support',
      path: '/contact',
      iconKey: 'contact',
    },
  ];

  const renderItem = (item: DrawerNavItem, idx: number, list: DrawerNavItem[]) => {
    const Icon = ICON_MAP[item.iconKey] || Sprout;
    const active = isNavPathActive(currentPath, item.path);
    const nextItem = list[idx + 1];
    const nextActive = nextItem ? isNavPathActive(currentPath, nextItem.path) : false;
    const showDivider = idx < list.length - 1 && !active && !nextActive;

    const toneClass = DRAWER_ICON_TONES[item.iconKey] || DRAWER_ICON_TONES.default;

    return (
      <div key={item.id}>
        <button
          type="button"
          onClick={() => handleNavigate(item.path)}
          aria-current={active ? 'page' : undefined}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left transition-colors ${
            active
              ? 'bg-[#E4F6EA] text-[#0B4F27] font-bold'
              : 'text-slate-800 font-medium hover:bg-[#F3FAF5]'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${toneClass}`}
            >
              <Icon className="w-4 h-4" />
            </span>
            <span className="text-[13.5px] leading-snug truncate">{item.label}</span>
          </span>

          <span className="flex items-center gap-1.5 shrink-0">
            {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white text-[10.5px] font-bold flex items-center justify-center tabular-nums">
                {formatCount(item.badgeCount, lang)}
              </span>
            )}
            <ChevronRight
              className={`w-4 h-4 ${active ? 'text-[#0B5B2A]' : 'text-slate-400'}`}
            />
          </span>
        </button>
        {showDivider && <div className="mx-2.5 my-0.5 border-b border-emerald-950/[0.06]" />}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'bn' ? 'নেভিগেশন মেনু' : 'Navigation menu'}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-slate-950/45"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 360, mass: 0.85 }}
            className="relative w-[316px] max-w-[88vw] bg-white h-full flex flex-col shadow-2xl z-10 overflow-hidden"
          >
            {/* Premium Dark Green Curved Header */}
            <div className="relative bg-gradient-to-br from-[#0B3B24] via-[#134E2E] to-[#1D6B3F] text-white px-4 pt-4 pb-6 shrink-0">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <BrandLogo
                    size="md"
                    tone="dark"
                    className="!w-11 !h-11 !rounded-xl !p-1 shrink-0 shadow-sm"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-[18px] leading-tight tracking-tight text-white truncate">
                      {t(state.settings.brandNameBn, state.settings.brandNameEn, lang)}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-emerald-100/95">
                      <span className="h-px w-4 bg-white/45 shrink-0" />
                      <span className="truncate">
                        {lang === 'bn' ? 'বীজে সবুজ সমৃদ্ধি' : 'Green Harvest in Seeds'}
                      </span>
                      <span className="h-px w-4 bg-white/45 shrink-0" />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={lang === 'bn' ? 'মেনু বন্ধ করুন' : 'Close menu'}
                  onClick={onClose}
                  className="w-9 h-9 -mr-1 -mt-0.5 rounded-lg flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Clean Curved Edge into White Surface */}
              <svg
                viewBox="0 0 320 18"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 w-full h-3.5 text-white pointer-events-none"
              >
                <path
                  fill="currentColor"
                  d="M0,6 C85,20 235,20 320,4 L320,18 L0,18 Z"
                />
              </svg>
            </div>

            {/* Compact Language Switcher Row */}
            <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-[#14532D] shrink-0" />
                <span className="text-[13px] font-medium text-slate-800 truncate">
                  {lang === 'bn' ? 'ভাষা পরিবর্তন করুন' : 'Language'}
                </span>
              </div>

              <div
                role="group"
                aria-label={lang === 'bn' ? 'ভাষা নির্বাচন' : 'Select language'}
                className="inline-flex items-center p-0.5 rounded-full bg-slate-100 border border-slate-200/90 shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={lang === 'bn'}
                  onClick={() => setLang('bn')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    lang === 'bn'
                      ? 'bg-[#14532D] text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  aria-pressed={lang === 'en'}
                  onClick={() => setLang('en')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    lang === 'en'
                      ? 'bg-[#14532D] text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Clean White Navigation Body */}
            <nav
              aria-label={lang === 'bn' ? 'মোবাইল নেভিগেশন' : 'Mobile drawer navigation'}
              className="flex-1 overflow-y-auto px-3 py-2.5 pb-5 bg-white"
            >
              <div>{catalogItems.map((item, idx) => renderItem(item, idx, catalogItems))}</div>

              <div className="my-2.5 mx-1 border-t border-slate-200" />

              <div>{utilityItems.map((item, idx) => renderItem(item, idx, utilityItems))}</div>
            </nav>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
