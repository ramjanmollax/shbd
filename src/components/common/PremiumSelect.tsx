import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  disabled?: boolean;
}

interface PremiumSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  size?: 'sm' | 'md';
  className?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

const VIEWPORT_GUTTER = 10;
const MENU_GAP = 6;

export const PremiumSelect: React.FC<PremiumSelectProps> = ({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  searchable = false,
  searchPlaceholder = 'Search...',
  size = 'md',
  className = '',
  disabled = false,
  icon,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(-1);
  const [pos, setPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q)) ||
        o.value.toLowerCase().includes(q)
    );
  }, [options, query]);

  const computePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn || typeof window === 'undefined') return;

    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const preferredWidth = Math.min(
      Math.max(rect.width, 180),
      vw - VIEWPORT_GUTTER * 2
    );

    let left = rect.left;
    if (left + preferredWidth > vw - VIEWPORT_GUTTER) {
      left = Math.max(VIEWPORT_GUTTER, vw - VIEWPORT_GUTTER - preferredWidth);
    }
    if (left < VIEWPORT_GUTTER) {
      left = VIEWPORT_GUTTER;
    }

    const bottomSafeInset = vw < 768 ? 72 : VIEWPORT_GUTTER;
    const spaceBelow = vh - rect.bottom - bottomSafeInset - MENU_GAP;
    const spaceAbove = rect.top - VIEWPORT_GUTTER - MENU_GAP;
    const idealHeight = Math.min(280, filteredOptions.length * 38 + (searchable ? 52 : 12));
    const openUpward = spaceBelow < Math.min(idealHeight, 210) && spaceAbove > spaceBelow;

    const availableVertical = Math.max(130, Math.min(288, openUpward ? spaceAbove : spaceBelow));
    const top = openUpward
      ? Math.max(VIEWPORT_GUTTER, rect.top - MENU_GAP)
      : rect.bottom + MENU_GAP;

    setPos({
      top,
      left,
      width: preferredWidth,
      maxHeight: availableVertical,
      openUpward,
    });
  }, [filteredOptions.length, searchable]);

  useEffect(() => {
    if (!open) return;
    computePosition();

    const handleReposition = () => computePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, computePosition]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIdx(-1);
      return;
    }
    const selIdx = filteredOptions.findIndex((o) => o.value === value);
    setActiveIdx(selIdx >= 0 ? selIdx : 0);

    if (searchable) {
      const raf = requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => cancelAnimationFrame(raf);
    }
  }, [open, searchable]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((prev) =>
          filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((prev) =>
          filteredOptions.length === 0
            ? -1
            : (prev - 1 + filteredOptions.length) % filteredOptions.length
        );
      } else if (e.key === 'Enter' && activeIdx >= 0 && filteredOptions[activeIdx]) {
        const chosen = filteredOptions[activeIdx];
        if (!chosen.disabled) {
          e.preventDefault();
          onChange(chosen.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, filteredOptions, activeIdx, onChange]);

  const handleSelect = (opt: SelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const heightCls = size === 'sm' ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-[13px] sm:text-sm';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`w-full ${heightCls} rounded-xl border bg-white text-left flex items-center justify-between gap-2 transition-all duration-150 select-none ${
          open
            ? 'border-[#15803D] ring-2 ring-[#15803D]/20 shadow-xs bg-[#F7FCF9]'
            : 'border-emerald-900/15 hover:border-[#15803D]/55 hover:bg-[#FAFDFB]'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'cursor-pointer'} ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {icon && <span className="text-[#15803D] shrink-0">{icon}</span>}
          <span
            className={`truncate ${
              selectedOption ? 'text-slate-900 font-semibold' : 'text-slate-400'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#0B5B2A]/70 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0B5B2A]' : ''
          }`}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.div
                ref={menuRef}
                initial={{ opacity: 0, y: pos.openUpward ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.openUpward ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  left: pos.left,
                  width: pos.width,
                  ...(pos.openUpward
                    ? { bottom: window.innerHeight - pos.top }
                    : { top: pos.top }),
                }}
                className="z-[90] bg-white border border-emerald-950/12 rounded-xl shadow-[0_14px_34px_-8px_rgba(6,59,31,0.22)] overflow-hidden"
              >
                {searchable && (
                  <div className="p-2 border-b border-slate-100 bg-[#F8FBF9]">
                    <div className="relative flex items-center">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setActiveIdx(0);
                        }}
                        placeholder={searchPlaceholder}
                        className="w-full h-8 pl-8 pr-7 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#14532D]"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          aria-label="Clear filter"
                          className="absolute right-2 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <ul
                  id={listboxId}
                  role="listbox"
                  style={{ maxHeight: searchable ? Math.max(100, pos.maxHeight - 50) : pos.maxHeight }}
                  className="overflow-y-auto overscroll-contain p-1 space-y-0.5"
                >
                  {filteredOptions.length === 0 ? (
                    <li className="px-3 py-4 text-center text-xs text-slate-400">
                      No matching options
                    </li>
                  ) : (
                    filteredOptions.map((opt, idx) => {
                      const isSelected = opt.value === value;
                      const isHighlighted = idx === activeIdx;
                      return (
                        <li key={opt.value} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            disabled={opt.disabled}
                            onMouseEnter={() => setActiveIdx(idx)}
                            onClick={() => handleSelect(opt)}
                            className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 text-xs sm:text-[13px] transition-colors ${
                              isSelected
                                ? 'bg-[#E9F5EE] text-[#0E4A2A] font-semibold'
                                : isHighlighted
                                  ? 'bg-[#F4F9F6] text-slate-900'
                                  : 'text-slate-700 hover:bg-[#F4F9F6]'
                            } ${opt.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate leading-snug">{opt.label}</span>
                              {opt.sublabel && (
                                <span className="block text-[11px] text-slate-500 truncate">
                                  {opt.sublabel}
                                </span>
                              )}
                            </span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                            )}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
