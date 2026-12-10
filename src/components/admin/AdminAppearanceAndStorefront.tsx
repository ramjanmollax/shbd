import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { DEFAULT_FOOTER_QUICK_LINKS } from '../../data/seedCatalog';
import type {
  FooterQuickLink,
  StoreSettings,
  StorefrontMasterConfig,
} from '../../types/ecommerce';
import { serializeSettingsForGas } from '../../utils/gasMapper';
import {
  CATEGORY_COLOR_PALETTE,
  clampAppearanceConfig,
  DEFAULT_STOREFRONT_CONFIG,
  mergeStorefrontConfig,
  resolveCategoryTabItems,
} from '../../utils/storefrontConfig';
import { AdminCard, AdminConfirmDialog, AdminToggle } from './AdminUiPrimitives';

type StorefrontSubTab =
  | 'orderForm'
  | 'productDetails'
  | 'productListing'
  | 'productCard'
  | 'categoryTabs'
  | 'popularCategories'
  | 'headerFooter';

export const AdminAppearanceAndStorefront: React.FC<{
  mode: 'appearance' | 'storefront';
}> = ({ mode }) => {
  const { state, storefrontConfig, updateStoreState, syncAdminMutation, showToast } = useStore();

  const [configDraft, setConfigDraft] = useState<StorefrontMasterConfig>(() =>
    mergeStorefrontConfig(state.settings.storefrontConfig)
  );
  const [settingsExtra, setSettingsExtra] = useState(() => ({
    announcementEnabled: state.settings.announcementEnabled,
    announcementBn: state.settings.announcementBn,
    announcementEn: state.settings.announcementEn,
    footerShowBrand: state.settings.footerShowBrand !== false,
    footerShowQuickLinks: state.settings.footerShowQuickLinks !== false,
    footerShowSocial: state.settings.footerShowSocial !== false,
    footerShowTrust: state.settings.footerShowTrust !== false,
    footerShowCopyright: state.settings.footerShowCopyright !== false,
    footerTaglineBn: state.settings.footerTaglineBn || state.settings.taglineBn,
    footerTaglineEn: state.settings.footerTaglineEn || state.settings.taglineEn,
    footerAboutBn: state.settings.footerAboutBn,
    footerAboutEn: state.settings.footerAboutEn,
    footerCopyrightBn: state.settings.footerCopyrightBn || 'সর্বস্বত্ব সংরক্ষিত।',
    footerCopyrightEn: state.settings.footerCopyrightEn || 'All rights reserved.',
    footerReturnLabelBn: state.settings.footerReturnLabelBn || '২৪ ঘণ্টা রিটার্ন',
    footerReturnLabelEn: state.settings.footerReturnLabelEn || '24h Return Policy',
    facebookUrl: state.settings.facebookUrl || '',
    youtubeUrl: state.settings.youtubeUrl || '',
    telegramUrl: state.settings.telegramUrl || '',
    tiktokUrl: state.settings.tiktokUrl || '',
    footerQuickLinks:
      Array.isArray(state.settings.footerQuickLinks) && state.settings.footerQuickLinks.length > 0
        ? state.settings.footerQuickLinks
        : DEFAULT_FOOTER_QUICK_LINKS,
  }));

  const [activeSubTab, setActiveSubTab] = useState<StorefrontSubTab>('orderForm');
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setConfigDraft(mergeStorefrontConfig(state.settings.storefrontConfig));
  }, [state.settings.storefrontConfig]);

  const isDirty = useMemo(() => {
    const cfgChanged = JSON.stringify(configDraft) !== JSON.stringify(storefrontConfig);
    if (mode === 'appearance') return cfgChanged;
    const extraChanged =
      settingsExtra.announcementEnabled !== state.settings.announcementEnabled ||
      settingsExtra.announcementBn !== state.settings.announcementBn ||
      settingsExtra.announcementEn !== state.settings.announcementEn ||
      settingsExtra.footerShowBrand !== (state.settings.footerShowBrand !== false) ||
      settingsExtra.footerShowQuickLinks !== (state.settings.footerShowQuickLinks !== false) ||
      settingsExtra.footerShowSocial !== (state.settings.footerShowSocial !== false) ||
      settingsExtra.footerShowTrust !== (state.settings.footerShowTrust !== false) ||
      settingsExtra.footerShowCopyright !== (state.settings.footerShowCopyright !== false) ||
      settingsExtra.facebookUrl !== (state.settings.facebookUrl || '') ||
      settingsExtra.youtubeUrl !== (state.settings.youtubeUrl || '') ||
      settingsExtra.telegramUrl !== (state.settings.telegramUrl || '') ||
      settingsExtra.tiktokUrl !== (state.settings.tiktokUrl || '') ||
      JSON.stringify(settingsExtra.footerQuickLinks) !==
        JSON.stringify(
          Array.isArray(state.settings.footerQuickLinks) && state.settings.footerQuickLinks.length > 0
            ? state.settings.footerQuickLinks
            : DEFAULT_FOOTER_QUICK_LINKS
        );
    return cfgChanged || extraChanged;
  }, [configDraft, storefrontConfig, mode, settingsExtra, state.settings]);

  const handleSave = async () => {
    const clampedConfig: StorefrontMasterConfig = {
      ...configDraft,
      appearance: clampAppearanceConfig(configDraft.appearance),
    };
    const nextSettings: StoreSettings = {
      ...state.settings,
      ...(mode === 'storefront' ? settingsExtra : {}),
      storefrontConfig: clampedConfig,
    };
    updateStoreState((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
    const ok = await syncAdminMutation('saveSettings', serializeSettingsForGas(nextSettings), {
      successToast:
        mode === 'appearance'
          ? 'Website appearance saved & published!'
          : 'Storefront controls saved & published!',
    });
    if (ok && !state.settings.gasApiUrl) {
      showToast(
        mode === 'appearance'
          ? 'Website appearance saved & live!'
          : 'Storefront controls saved & live!',
        'success'
      );
    }
  };

  const handleCancel = () => {
    setConfigDraft(mergeStorefrontConfig(state.settings.storefrontConfig));
    setSettingsExtra({
      announcementEnabled: state.settings.announcementEnabled,
      announcementBn: state.settings.announcementBn,
      announcementEn: state.settings.announcementEn,
      footerShowBrand: state.settings.footerShowBrand !== false,
      footerShowQuickLinks: state.settings.footerShowQuickLinks !== false,
      footerShowSocial: state.settings.footerShowSocial !== false,
      footerShowTrust: state.settings.footerShowTrust !== false,
      footerShowCopyright: state.settings.footerShowCopyright !== false,
      footerTaglineBn: state.settings.footerTaglineBn || state.settings.taglineBn,
      footerTaglineEn: state.settings.footerTaglineEn || state.settings.taglineEn,
      footerAboutBn: state.settings.footerAboutBn,
      footerAboutEn: state.settings.footerAboutEn,
      footerCopyrightBn: state.settings.footerCopyrightBn || 'সর্বস্বত্ব সংরক্ষিত।',
      footerCopyrightEn: state.settings.footerCopyrightEn || 'All rights reserved.',
      footerReturnLabelBn: state.settings.footerReturnLabelBn || '২৪ ঘণ্টা রিটার্ন',
      footerReturnLabelEn: state.settings.footerReturnLabelEn || '24h Return Policy',
      facebookUrl: state.settings.facebookUrl || '',
      youtubeUrl: state.settings.youtubeUrl || '',
      telegramUrl: state.settings.telegramUrl || '',
      tiktokUrl: state.settings.tiktokUrl || '',
      footerQuickLinks:
        Array.isArray(state.settings.footerQuickLinks) && state.settings.footerQuickLinks.length > 0
          ? state.settings.footerQuickLinks
          : DEFAULT_FOOTER_QUICK_LINKS,
    });
    showToast('Unsaved changes reverted', 'info');
  };

  const handleResetDefaults = () => {
    if (mode === 'appearance') {
      setConfigDraft((prev) => ({
        ...prev,
        appearance: { ...DEFAULT_STOREFRONT_CONFIG.appearance },
      }));
    } else {
      setConfigDraft(structuredClone(DEFAULT_STOREFRONT_CONFIG));
    }
    setConfirmResetOpen(false);
    showToast('Defaults loaded — click Save to publish', 'info');
  };

  // =========================================================================
  // MODE 1: WEBSITE APPEARANCE MANAGER WITH LIVE PREVIEW
  // =========================================================================
  if (mode === 'appearance') {
    const ap = configDraft.appearance;
    const setAp = (patch: Partial<StorefrontMasterConfig['appearance']>) =>
      setConfigDraft((prev) => ({
        ...prev,
        appearance: { ...prev.appearance, ...patch },
      }));

    const radiusPx =
      ap.borderRadius === 'sm'
        ? '8px'
        : ap.borderRadius === 'lg'
          ? '18px'
          : ap.borderRadius === 'xl'
            ? '24px'
            : '14px';

    const previewWidthClass =
      previewDevice === 'mobile'
        ? 'max-w-[360px]'
        : previewDevice === 'tablet'
          ? 'max-w-[680px]'
          : 'max-w-full';

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#0A3622] flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#15803D]" />
              <span>Website Appearance Manager</span>
            </h1>
            <p className="text-xs text-slate-600">
              Safely customize colors, rounded corners, typography scale, spacing &amp; animations with live responsive preview.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            {isDirty && (
              <button
                type="button"
                onClick={handleCancel}
                className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSave()}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>

        {isDirty && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-900 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              You have unsaved appearance changes. Preview below and click Save Changes to publish live.
            </span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-4 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 space-y-4">
            <AdminCard title="Brand & Surface Colors" subtitle="Safe hex values clamped automatically">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {(
                  [
                    ['primaryColor', 'Primary'],
                    ['secondaryColor', 'Secondary'],
                    ['accentColor', 'Accent CTA'],
                    ['canvasBg', 'Page Canvas'],
                    ['cardBg', 'Card Surface'],
                    ['pastelBg', 'Pastel Band'],
                    ['headingColor', 'Heading Text'],
                    ['textColor', 'Body Text'],
                    ['borderColor', 'Border'],
                  ] as [keyof StorefrontMasterConfig['appearance'], string][]
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="p-2 rounded-xl border border-emerald-900/10 bg-[#F8FCF9] flex flex-col gap-1 cursor-pointer"
                  >
                    <span className="text-[11px] font-bold text-slate-700">{label}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={String(ap[key])}
                        onChange={(e) => setAp({ [key]: e.target.value })}
                        className="w-7 h-7 rounded-md border border-slate-200 cursor-pointer p-0"
                      />
                      <span className="font-mono-num text-[10.5px] text-slate-600 uppercase">
                        {String(ap[key])}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </AdminCard>

            <AdminCard title="Shape, Scale & Motion" subtitle="Guarded bounds prevent broken layouts">
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Border Radius</label>
                    <select
                      value={ap.borderRadius}
                      onChange={(e) =>
                        setAp({
                          borderRadius: e.target.value as StorefrontMasterConfig['appearance']['borderRadius'],
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      <option value="sm">Subtle (8px)</option>
                      <option value="md">Balanced (14px)</option>
                      <option value="lg">Soft (18px)</option>
                      <option value="xl">Extra Round (24px)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Shadow Depth</label>
                    <select
                      value={ap.shadowLevel}
                      onChange={(e) =>
                        setAp({
                          shadowLevel: e.target.value as StorefrontMasterConfig['appearance']['shadowLevel'],
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      <option value="none">Flat</option>
                      <option value="soft">Soft Premium</option>
                      <option value="elevated">Elevated</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Body Font Scale ({Math.round(ap.fontScale * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.9}
                      max={1.15}
                      step={0.05}
                      value={ap.fontScale}
                      onChange={(e) => setAp({ fontScale: Number(e.target.value) })}
                      className="w-full accent-[#15803D]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Heading Scale ({Math.round(ap.headingScale * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.9}
                      max={1.2}
                      step={0.05}
                      value={ap.headingScale}
                      onChange={(e) => setAp({ headingScale: Number(e.target.value) })}
                      className="w-full accent-[#15803D]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Section Spacing</label>
                    <select
                      value={ap.sectionSpacing}
                      onChange={(e) =>
                        setAp({
                          sectionSpacing: e.target.value as StorefrontMasterConfig['appearance']['sectionSpacing'],
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      <option value="compact">Compact</option>
                      <option value="normal">Normal</option>
                      <option value="relaxed">Relaxed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Card Gap</label>
                    <select
                      value={ap.cardGap}
                      onChange={(e) =>
                        setAp({
                          cardGap: e.target.value as StorefrontMasterConfig['appearance']['cardGap'],
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      <option value="compact">Compact</option>
                      <option value="normal">Normal</option>
                      <option value="relaxed">Relaxed</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">UI Animations</p>
                      <p className="text-[11px] text-slate-500">Hover transitions &amp; smooth reveals</p>
                    </div>
                    <AdminToggle
                      checked={ap.animationsEnabled}
                      onChange={(v) => setAp({ animationsEnabled: v })}
                      ariaLabel="Toggle UI animations"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">Button Shimmer Effect</p>
                      <p className="text-[11px] text-slate-500">Subtle light sweep on Buy &amp; Order CTAs</p>
                    </div>
                    <AdminToggle
                      checked={ap.shimmerEnabled}
                      onChange={(v) => setAp({ shimmerEnabled: v })}
                      ariaLabel="Toggle button shimmer"
                    />
                  </div>
                </div>
              </div>
            </AdminCard>
          </div>

          {/* Live Interactive Preview Column */}
          <div className="lg:col-span-7">
            <AdminCard
              title="Live Responsive Preview"
              subtitle="Instant visual check before publishing"
              action={
                <div className="inline-flex rounded-xl bg-emerald-50 border border-emerald-200 p-0.5">
                  {(
                    [
                      ['mobile', Smartphone, 'Mobile'],
                      ['tablet', Tablet, 'Tablet'],
                      ['desktop', Monitor, 'Desktop'],
                    ] as const
                  ).map(([dev, Icon, label]) => (
                    <button
                      key={dev}
                      type="button"
                      onClick={() => setPreviewDevice(dev)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                        previewDevice === dev
                          ? 'bg-[#0A3622] text-white'
                          : 'text-slate-600 hover:text-[#0A3622]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              }
            >
              <div className="bg-slate-100/80 rounded-2xl p-3 sm:p-5 flex justify-center overflow-x-auto">
                <div
                  className={`w-full ${previewWidthClass} rounded-2xl border overflow-hidden transition-all shadow-lg`}
                  style={{
                    backgroundColor: ap.canvasBg,
                    borderColor: ap.borderColor,
                    color: ap.textColor,
                  }}
                >
                  {/* Preview Header */}
                  <div
                    className="px-3.5 py-2.5 flex items-center justify-between text-white"
                    style={{
                      background: `linear-gradient(120deg, ${ap.primaryColor}, ${ap.secondaryColor})`,
                    }}
                  >
                    <span className="text-xs font-extrabold">{state.settings.brandNameEn}</span>
                    <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold">
                      COD · ৳{configDraft.checkout.nationwideDeliveryCharge}
                    </span>
                  </div>

                  {/* Preview Popular 4-Category Strip */}
                  <div className="p-3 space-y-3">
                    <div
                      className="p-2.5 border"
                      style={{
                        backgroundColor: ap.pastelBg,
                        borderColor: ap.borderColor,
                        borderRadius: radiusPx,
                      }}
                    >
                      <p
                        className="text-xs font-extrabold mb-2"
                        style={{ color: ap.headingColor }}
                      >
                        জনপ্রিয় ক্যাটাগরি
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {['সবজির বীজ', 'ফলের বীজ', 'ফুলের বীজ', 'বীজ প্যাকেজ'].map((cat, idx) => (
                          <div
                            key={cat}
                            className="text-center text-[9.5px] font-bold text-white py-1.5 px-1 truncate"
                            style={{
                              borderRadius: radiusPx,
                              backgroundColor: ['#047857', '#EA580C', '#DB2777', '#7E22CE'][idx],
                            }}
                          >
                            {cat}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Preview Product Card */}
                    <div
                      className="p-3 border flex items-center justify-between gap-3"
                      style={{
                        backgroundColor: ap.cardBg,
                        borderColor: ap.borderColor,
                        borderRadius: radiusPx,
                      }}
                    >
                      <div>
                        <p className="text-xs font-extrabold" style={{ color: ap.headingColor }}>
                          হাইব্রিড লাল মরিচ বীজ
                        </p>
                        <p className="text-sm font-extrabold mt-0.5" style={{ color: ap.primaryColor }}>
                          ৳১২০ <span className="text-[10px] line-through text-slate-400">৳১৫০</span>
                        </p>
                      </div>
                      <span
                        className="px-3 py-1.5 text-[11px] font-extrabold text-white"
                        style={{
                          borderRadius: radiusPx,
                          background: `linear-gradient(90deg, ${ap.primaryColor}, ${ap.secondaryColor})`,
                        }}
                      >
                        এখনই কিনুন
                      </span>
                    </div>

                    {/* Preview Confirm Button */}
                    <div
                      className="py-2.5 px-3 text-center text-xs font-extrabold text-[#1C1917]"
                      style={{
                        borderRadius: radiusPx,
                        background: `linear-gradient(90deg, #FACC15, ${ap.accentColor})`,
                      }}
                    >
                      ⚡ অর্ডার কনফার্ম করুন — ৳১৮০
                    </div>
                  </div>
                </div>
              </div>
            </AdminCard>
          </div>
        </div>

        <AdminConfirmDialog
          open={confirmResetOpen}
          title="Reset Appearance to Defaults?"
          description="This resets all colors, shadows, font scaling, and motion settings to the default Seed Haven BD palette."
          confirmLabel="Reset Defaults"
          onConfirm={handleResetDefaults}
          onCancel={() => setConfirmResetOpen(false)}
        />
      </div>
    );
  }

  // =========================================================================
  // MODE 2: MASTER STOREFRONT CONTROLS HUB (UPDATES 01-10 + HEADER/FOOTER)
  // =========================================================================
  const subTabs: { key: StorefrontSubTab; label: string }[] = [
    { key: 'orderForm', label: '01. Order Form' },
    { key: 'productDetails', label: '02–04. Product Details & Tabs' },
    { key: 'productListing', label: '08. Filter & Sort' },
    { key: 'productCard', label: '09. Product Card' },
    { key: 'categoryTabs', label: 'Category Tabs' },
    { key: 'popularCategories', label: '10. Popular Categories' },
    { key: 'headerFooter', label: 'Header & Footer' },
  ];

  const updateQuickLink = (id: string, patch: Partial<FooterQuickLink>) => {
    setSettingsExtra((prev) => ({
      ...prev,
      footerQuickLinks: prev.footerQuickLinks.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#0A3622] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#15803D]" />
            <span>Storefront Controls Hub</span>
          </h1>
          <p className="text-xs text-slate-600">
            Control Order Form, PDP sections, Timeline Tabs, Filters, Product Cards, 4 Popular Categories, Header &amp; Footer live.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save &amp; Publish</span>
          </button>
        </div>
      </div>

      {isDirty && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2 text-xs text-amber-900 font-semibold flex items-center justify-between gap-2">
          <span>You have unsaved storefront changes. Click Save &amp; Publish to update the live store.</span>
          <button type="button" onClick={handleCancel} className="underline font-bold">
            Discard
          </button>
        </div>
      )}

      {/* Sub-Tab Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {subTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveSubTab(tab.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeSubTab === tab.key
                ? 'bg-[#0A3622] text-white shadow-xs'
                : 'bg-white border border-emerald-900/10 text-slate-700 hover:border-emerald-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 01. Order Form Controls */}
      {activeSubTab === 'orderForm' && (
        <AdminCard
          title="Order Form Customization"
          subtitle="Header gradient, texts, shimmer confirm CTA, optional note & call-to-order"
        >
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold mb-1">Header Title (BN)</label>
              <input
                type="text"
                value={configDraft.orderForm.headerTitleBn}
                onChange={(e) =>
                  setConfigDraft((p) => ({
                    ...p,
                    orderForm: { ...p.orderForm, headerTitleBn: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Header Title (EN)</label>
              <input
                type="text"
                value={configDraft.orderForm.headerTitleEn}
                onChange={(e) =>
                  setConfigDraft((p) => ({
                    ...p,
                    orderForm: { ...p.orderForm, headerTitleEn: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Subtitle (BN)</label>
              <input
                type="text"
                value={configDraft.orderForm.headerSubtitleBn}
                onChange={(e) =>
                  setConfigDraft((p) => ({
                    ...p,
                    orderForm: { ...p.orderForm, headerSubtitleBn: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Confirm Button Text (BN)</label>
              <input
                type="text"
                value={configDraft.orderForm.confirmButtonTextBn}
                onChange={(e) =>
                  setConfigDraft((p) => ({
                    ...p,
                    orderForm: { ...p.orderForm, confirmButtonTextBn: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-300"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="p-2 rounded-xl border border-slate-200 bg-[#F8FCF9]">
                <span className="block text-[11px] font-bold mb-1">Header Start Color</span>
                <input
                  type="color"
                  value={configDraft.orderForm.headerGradientFrom}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      orderForm: { ...p.orderForm, headerGradientFrom: e.target.value },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer"
                />
              </label>
              <label className="p-2 rounded-xl border border-slate-200 bg-[#F8FCF9]">
                <span className="block text-[11px] font-bold mb-1">Header End Color</span>
                <input
                  type="color"
                  value={configDraft.orderForm.headerGradientTo}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      orderForm: { ...p.orderForm, headerGradientTo: e.target.value },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="p-2 rounded-xl border border-slate-200 bg-[#FFFBEB]">
                <span className="block text-[11px] font-bold mb-1">Button Start Color</span>
                <input
                  type="color"
                  value={configDraft.orderForm.confirmButtonGradientFrom}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      orderForm: { ...p.orderForm, confirmButtonGradientFrom: e.target.value },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer"
                />
              </label>
              <label className="p-2 rounded-xl border border-slate-200 bg-[#FFFBEB]">
                <span className="block text-[11px] font-bold mb-1">Button End Color</span>
                <input
                  type="color"
                  value={configDraft.orderForm.confirmButtonGradientTo}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      orderForm: { ...p.orderForm, confirmButtonGradientTo: e.target.value },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer"
                />
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">COD Assurance Line (BN)</label>
              <input
                type="text"
                value={configDraft.orderForm.deliveryAssuranceBn}
                onChange={(e) =>
                  setConfigDraft((p) => ({
                    ...p,
                    orderForm: { ...p.orderForm, deliveryAssuranceBn: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-300"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">Order Confirmation Message (BN)</label>
              <textarea
                rows={2}
                value={configDraft.orderForm.confirmationMessageBn}
                onChange={(e) =>
                  setConfigDraft((p) => ({
                    ...p,
                    orderForm: { ...p.orderForm, confirmationMessageBn: e.target.value },
                  }))
                }
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
            </div>
            <div className="sm:col-span-2 grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-2">
                <span className="font-bold">Confirm Button Shimmer</span>
                <AdminToggle
                  checked={configDraft.orderForm.confirmButtonShimmer}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      orderForm: { ...p.orderForm, confirmButtonShimmer: v },
                    }))
                  }
                  ariaLabel="Toggle confirm button shimmer"
                />
              </div>
              <div className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-2">
                <span className="font-bold">Optional Order Note</span>
                <AdminToggle
                  checked={configDraft.orderForm.showOrderNote}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      orderForm: { ...p.orderForm, showOrderNote: v },
                    }))
                  }
                  ariaLabel="Toggle optional order note"
                />
              </div>
              <div className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-2">
                <span className="font-bold">Call-to-Order Link</span>
                <AdminToggle
                  checked={configDraft.orderForm.showCallToOrder}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      orderForm: { ...p.orderForm, showCallToOrder: v },
                    }))
                  }
                  ariaLabel="Toggle call to order"
                />
              </div>
            </div>
          </div>
        </AdminCard>
      )}

      {/* 02-04. Product Details & Timeline Tabs */}
      {activeSubTab === 'productDetails' && (
        <AdminCard
          title="Product Details Page & Numbered Timeline Tabs"
          subtitle="Related Products and PDP Trust Badges default OFF; Footer Trust Badges remain untouched"
        >
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F5FBF7] border border-emerald-200 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#0A3622]">Related Products Section</p>
                  <p className="text-[11px] text-slate-500">Default OFF (সংশ্লিষ্ট পণ্য)</p>
                </div>
                <AdminToggle
                  checked={configDraft.productDetails.showRelatedProducts}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productDetails: { ...p.productDetails, showRelatedProducts: v },
                    }))
                  }
                  ariaLabel="Toggle related products"
                  testId="toggle-pdp-related"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-[#F5FBF7] border border-emerald-200 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#0A3622]">PDP 4-Item Trust Badges</p>
                  <p className="text-[11px] text-slate-500">Default OFF (Footer untouched)</p>
                </div>
                <AdminToggle
                  checked={configDraft.productDetails.showTrustBadges}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productDetails: { ...p.productDetails, showTrustBadges: v },
                    }))
                  }
                  ariaLabel="Toggle PDP trust badges"
                  testId="toggle-pdp-trust"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-[#F5FBF7] border border-emerald-200 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#0A3622]">Information Tabs Section</p>
                  <p className="text-[11px] text-slate-500">Vertical Numbered Timeline</p>
                </div>
                <AdminToggle
                  checked={configDraft.productDetails.showInfoTabs}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productDetails: { ...p.productDetails, showInfoTabs: v },
                    }))
                  }
                  ariaLabel="Toggle PDP info tabs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              {(
                [
                  ['detailsTabVisible', 'detailsTabTitleBn', 'Details Tab (বিস্তারিত)'],
                  ['growingTabVisible', 'growingTabTitleBn', 'Growing Guide Tab (চাষ পদ্ধতি)'],
                  ['packageTabVisible', 'packageTabTitleBn', 'Package Info Tab (প্যাকেজ তথ্য)'],
                  ['reviewsTabVisible', 'reviewsTabTitleBn', 'Reviews Tab (রিভিউ)'],
                ] as const
              ).map(([visKey, titleKey, label]) => (
                <div
                  key={visKey}
                  className="p-3 rounded-xl border border-emerald-900/10 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">{label}</span>
                    <AdminToggle
                      checked={Boolean(configDraft.productDetails[visKey])}
                      onChange={(v) =>
                        setConfigDraft((p) => ({
                          ...p,
                          productDetails: { ...p.productDetails, [visKey]: v },
                        }))
                      }
                      ariaLabel={`Toggle ${label}`}
                    />
                  </div>
                  <input
                    type="text"
                    value={String(configDraft.productDetails[titleKey])}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        productDetails: { ...p.productDetails, [titleKey]: e.target.value },
                      }))
                    }
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300"
                    placeholder="Tab label (BN)"
                  />
                </div>
              ))}
            </div>
          </div>
        </AdminCard>
      )}

      {/* 08. Product Filter & Sorting */}
      {activeSubTab === 'productListing' && (
        <AdminCard
          title="Product Listing Filter & Sorting Controls"
          subtitle="In-page search bar and product count badge default OFF for a cleaner catalog layout"
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {(
              [
                ['showCategoryFilter', 'Category Filter'],
                ['showSorting', 'Sorting Dropdown'],
                ['showStockFilter', 'Stock Filter'],
                ['showPriceFilter', 'Price Range Slider'],
                ['showProductCount', 'Product Count Badge (Default OFF)'],
                ['showInPageSearch', 'Duplicate In-Page Search (Default OFF)'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-2"
              >
                <span className="font-bold text-slate-800">{label}</span>
                <AdminToggle
                  checked={Boolean(configDraft.productListing[key])}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productListing: { ...p.productListing, [key]: v },
                    }))
                  }
                  ariaLabel={`Toggle ${label}`}
                />
              </div>
            ))}
          </div>
        </AdminCard>
      )}

      {/* 09. Product Card Controls */}
      {activeSubTab === 'productCard' && (
        <AdminCard
          title="Compact Product Card Controls"
          subtitle="Applies uniformly across Home, Category, Search & Wishlist"
        >
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(
                [
                  ['showDiscountBadge', 'Top-Left Discount Badge'],
                  ['showWishlist', 'Top-Right Wishlist Icon'],
                  ['showCategoryName', 'Category Name (Default OFF)'],
                  ['showStockLabel', 'In-Stock Text (Default OFF)'],
                  ['showPreviousPrice', 'Previous Strikethrough Price'],
                  ['showDuplicateDiscountBadge', 'Extra Discount Next to Price (OFF)'],
                  ['shimmerEnabled', 'Buy Now Button Shimmer'],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-2"
                >
                  <span className="font-bold text-slate-800">{label}</span>
                  <AdminToggle
                    checked={Boolean(configDraft.productCard[key])}
                    onChange={(v) =>
                      setConfigDraft((p) => ({
                        ...p,
                        productCard: { ...p.productCard, [key]: v },
                      }))
                    }
                    ariaLabel={`Toggle ${label}`}
                  />
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold mb-1">Cart Button (BN)</label>
                <input
                  type="text"
                  value={configDraft.productCard.cartButtonTextBn}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productCard: { ...p.productCard, cartButtonTextBn: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Buy Now Button (BN)</label>
                <input
                  type="text"
                  value={configDraft.productCard.buyNowButtonTextBn}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productCard: { ...p.productCard, buyNowButtonTextBn: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Image Aspect Ratio</label>
                <select
                  value={configDraft.productCard.imageRatio}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productCard: {
                        ...p.productCard,
                        imageRatio: e.target.value as StorefrontMasterConfig['productCard']['imageRatio'],
                      },
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="4:3">4:3 (Compact Tall)</option>
                  <option value="1:1">1:1 (Square)</option>
                  <option value="5:4">5:4 (Balanced)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Desktop Columns</label>
                <select
                  value={configDraft.productCard.gridColumnsDesktop}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      productCard: { ...p.productCard, gridColumnsDesktop: Number(e.target.value) },
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {[3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} Columns
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </AdminCard>
      )}

      {/* Horizontal Scrollable Pill Category Tabs Manager */}
      {activeSubTab === 'categoryTabs' && (() => {
        const ct = configDraft.categoryTabs;
        const setCt = (patch: Partial<StorefrontMasterConfig['categoryTabs']>) =>
          setConfigDraft((p) => ({
            ...p,
            categoryTabs: { ...p.categoryTabs, ...patch },
          }));

        const allVisibleCats = [...state.categories]
          .filter((c) => c.isVisible)
          .sort((a, b) => a.sortOrder - b.sortOrder);

        const resolvedTabs = resolveCategoryTabItems(state.categories, ct.categoryIds);
        const isUsingAllAuto = ct.categoryIds.length === 0;
        const selectedIds = isUsingAllAuto ? allVisibleCats.map((c) => c.id) : ct.categoryIds;

        const toggleCategoryInTabs = (catId: string) => {
          const current = isUsingAllAuto ? allVisibleCats.map((c) => c.id) : [...ct.categoryIds];
          const exists = current.includes(catId);
          if (exists && current.length <= 1) return;
          const next = exists ? current.filter((id) => id !== catId) : [...current, catId];
          setCt({ categoryIds: next });
        };

        const moveTabCategory = (index: number, delta: -1 | 1) => {
          const current = [...selectedIds];
          const target = index + delta;
          if (target < 0 || target >= current.length) return;
          [current[index], current[target]] = [current[target], current[index]];
          setCt({ categoryIds: current });
        };

        return (
          <AdminCard
            title="Category Tabs (Horizontal Scrollable Pill Style)"
            subtitle="Control visibility, selected database categories, display order, colors, border radius, font size & spacing"
          >
            <div className="space-y-4 text-xs">
              {/* Live Pill Preview */}
              <div className="rounded-2xl border border-emerald-900/12 bg-[#F7FAF8] p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-extrabold text-[#0A3622] uppercase tracking-wider">
                    Live Storefront Preview
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {ct.enabled ? 'Visible on Mobile & Desktop' : 'Hidden'}
                  </span>
                </div>
                <div className="rounded-xl border border-emerald-950/10 bg-white px-2.5 py-2 overflow-x-auto no-scrollbar">
                  <div
                    className="flex flex-nowrap items-center py-0.5"
                    style={{ gap: `${ct.tabSpacing}px` }}
                  >
                    {[
                      { id: '__all__', label: 'সকল', active: true },
                      ...resolvedTabs.map((c) => ({ id: c.id, label: c.nameBn, active: false })),
                    ].map((pill) => (
                      <span
                        key={pill.id}
                        className="inline-flex items-center justify-center whitespace-nowrap shrink-0 leading-none border px-3.5 h-[32px]"
                        style={{
                          borderRadius: `${ct.borderRadius}px`,
                          fontSize: `${ct.fontSize}px`,
                          backgroundColor: pill.active ? ct.activeBgColor : ct.inactiveBgColor,
                          color: pill.active ? '#FFFFFF' : ct.textColor,
                          borderColor: pill.active ? ct.activeBgColor : ct.borderColor,
                          fontWeight: pill.active ? 700 : 600,
                          boxShadow: pill.active
                            ? '0 4px 12px -3px rgba(20, 91, 47, 0.36)'
                            : '0 1px 2px rgba(15, 23, 42, 0.03)',
                        }}
                      >
                        {pill.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 1. Show / Hide Toggle */}
              <div className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold text-[#0A3622]">Show Category Tabs Bar</p>
                  <p className="text-[11px] text-slate-600">
                    Show or hide the horizontal pill tabs under the header on mobile and desktop
                  </p>
                </div>
                <AdminToggle
                  checked={ct.enabled}
                  onChange={(v) => setCt({ enabled: v })}
                  ariaLabel="Toggle category tabs bar"
                />
              </div>

              {/* 4–7. Color Controls */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {(
                  [
                    ['activeBgColor', 'Active Background'],
                    ['inactiveBgColor', 'Inactive Background'],
                    ['textColor', 'Text Color'],
                    ['borderColor', 'Border Color'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="p-2.5 rounded-xl border border-slate-200 bg-white">
                    <label className="block font-bold text-slate-700 mb-1.5">{label}</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={ct[field]}
                        onChange={(e) => setCt({ [field]: e.target.value })}
                        className="w-8 h-8 rounded-lg border border-slate-300 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={ct[field]}
                        onChange={(e) => setCt({ [field]: e.target.value })}
                        className="w-full h-8 px-2 rounded-lg border border-slate-300 font-mono-num text-[11px]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* 8–10. Border Radius, Font Size, Tab Spacing */}
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Border Radius</label>
                    <span className="font-mono-num font-bold text-[#145B2F]">
                      {ct.borderRadius >= 100 ? 'Capsule (999px)' : `${ct.borderRadius}px`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: '8px', val: 8 },
                      { label: '14px', val: 14 },
                      { label: '20px', val: 20 },
                      { label: 'Capsule', val: 999 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => setCt({ borderRadius: preset.val })}
                        className={`flex-1 h-7 rounded-lg text-[11px] font-bold border transition-colors ${
                          ct.borderRadius === preset.val
                            ? 'bg-[#145B2F] text-white border-[#145B2F]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={6}
                    max={999}
                    value={ct.borderRadius}
                    onChange={(e) => setCt({ borderRadius: Number(e.target.value) || 999 })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 font-mono-num"
                  />
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Font Size</label>
                    <span className="font-mono-num font-bold text-[#145B2F]">{ct.fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={11}
                    max={16}
                    step={1}
                    value={ct.fontSize}
                    onChange={(e) => setCt({ fontSize: Number(e.target.value) })}
                    className="w-full accent-[#145B2F]"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                    <span>11px</span>
                    <span>13px</span>
                    <span>16px</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Tab Spacing (Gap)</label>
                    <span className="font-mono-num font-bold text-[#145B2F]">{ct.tabSpacing}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={16}
                    step={1}
                    value={ct.tabSpacing}
                    onChange={(e) => setCt({ tabSpacing: Number(e.target.value) })}
                    className="w-full accent-[#145B2F]"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                    <span>4px</span>
                    <span>7px</span>
                    <span>16px</span>
                  </div>
                </div>
              </div>

              {/* 2 & 3. Category Selection & Display Order */}
              <div className="grid lg:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold text-[#0A3622]">Category Selection (Database)</p>
                    <button
                      type="button"
                      onClick={() => setCt({ categoryIds: [] })}
                      className="text-[11px] font-bold text-[#145B2F] hover:underline"
                    >
                      Auto-show All ({allVisibleCats.length})
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {allVisibleCats.map((cat) => {
                      const checked = selectedIds.includes(cat.id);
                      return (
                        <label
                          key={cat.id}
                          className={`flex items-center justify-between gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#F2FAF5] border-emerald-200'
                              : 'bg-slate-50/70 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCategoryInTabs(cat.id)}
                              className="w-4 h-4 accent-[#145B2F] rounded"
                            />
                            <span className="font-bold text-slate-800 truncate">{cat.nameBn}</span>
                            <span className="text-[10.5px] text-slate-500 truncate">({cat.nameEn})</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold text-[#0A3622]">Category Display Order</p>
                    <span className="text-[11px] text-slate-500">
                      First tab is always &ldquo;সকল&rdquo;
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {resolvedTabs.map((cat, idx) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg border border-emerald-900/10 bg-[#FAFDFB]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-[#145B2F] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-slate-800 truncate">{cat.nameBn}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveTabCategory(idx, -1)}
                            aria-label={`Move ${cat.nameEn} up`}
                            className="p-1 rounded border border-slate-200 bg-white disabled:opacity-30 hover:bg-emerald-50"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === resolvedTabs.length - 1}
                            onClick={() => moveTabCategory(idx, 1)}
                            aria-label={`Move ${cat.nameEn} down`}
                            className="p-1 rounded border border-slate-200 bg-white disabled:opacity-30 hover:bg-emerald-50"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </AdminCard>
        );
      })()}

      {/* 10. Popular Categories (4 Horizontal Row) */}
      {activeSubTab === 'popularCategories' && (
        <AdminCard
          title="Popular Categories Section (Single Horizontal 4-Card Row)"
          subtitle="Pick and order the exact 4 categories displayed on mobile & desktop"
        >
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between">
                <span className="font-bold">Section Enabled</span>
                <AdminToggle
                  checked={configDraft.popularCategories.enabled}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      popularCategories: { ...p.popularCategories, enabled: v },
                    }))
                  }
                  ariaLabel="Toggle popular categories section"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Section Title (BN)</label>
                <input
                  type="text"
                  value={configDraft.popularCategories.sectionTitleBn}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      popularCategories: { ...p.popularCategories, sectionTitleBn: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between">
                <span className="font-bold">Show &ldquo;সব দেখুন&rdquo; Link</span>
                <AdminToggle
                  checked={configDraft.popularCategories.showViewAll}
                  onChange={(v) =>
                    setConfigDraft((p) => ({
                      ...p,
                      popularCategories: { ...p.popularCategories, showViewAll: v },
                    }))
                  }
                  ariaLabel="Toggle view all link"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-extrabold text-[#0A3622]">
                Selected 4 Categories (Order left-to-right):
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {configDraft.popularCategories.categoryIds.map((catId, idx) => {
                  const cat = state.categories.find((c) => c.id === catId);
                  const palette = CATEGORY_COLOR_PALETTE[cat?.colorKey || 'green'];
                  return (
                    <div
                      key={`${catId}_${idx}`}
                      className="p-2.5 rounded-xl border border-emerald-900/10 bg-white flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className={`w-3 h-8 rounded-full shrink-0 ${palette.barBg}`} />
                        <select
                          value={catId}
                          onChange={(e) => {
                            const next = [...configDraft.popularCategories.categoryIds];
                            next[idx] = e.target.value;
                            setConfigDraft((p) => ({
                              ...p,
                              popularCategories: { ...p.popularCategories, categoryIds: next },
                            }));
                          }}
                          className="flex-1 h-8 px-2 rounded-lg border border-slate-300 bg-white font-bold"
                        >
                          {state.categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nameBn} ({c.nameEn})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...configDraft.popularCategories.categoryIds];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            setConfigDraft((p) => ({
                              ...p,
                              popularCategories: { ...p.popularCategories, categoryIds: next },
                            }));
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === configDraft.popularCategories.categoryIds.length - 1}
                          onClick={() => {
                            const next = [...configDraft.popularCategories.categoryIds];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            setConfigDraft((p) => ({
                              ...p,
                              popularCategories: { ...p.popularCategories, categoryIds: next },
                            }));
                          }}
                          className="p-1 rounded border border-slate-200 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </AdminCard>
      )}

      {/* Header & Footer Manager */}
      {activeSubTab === 'headerFooter' && (
        <div className="space-y-4">
          <AdminCard title="Header & Top Announcement Bar">
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-amber-200 flex items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold text-[#78350F]">Top Announcement Bar</p>
                  <p className="text-[11px] text-slate-600">Shown above the storefront header</p>
                </div>
                <AdminToggle
                  checked={settingsExtra.announcementEnabled}
                  onChange={(v) => setSettingsExtra((p) => ({ ...p, announcementEnabled: v }))}
                  ariaLabel="Toggle announcement bar"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={settingsExtra.announcementBn}
                  onChange={(e) => setSettingsExtra((p) => ({ ...p, announcementBn: e.target.value }))}
                  placeholder="Announcement (BN)"
                  className="h-9 px-3 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  value={settingsExtra.announcementEn}
                  onChange={(e) => setSettingsExtra((p) => ({ ...p, announcementEn: e.target.value }))}
                  placeholder="Announcement (EN)"
                  className="h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                {(
                  [
                    ['showSearchBar', 'Header Search Bar'],
                    ['showLanguageSwitcher', 'BN/EN Switcher'],
                    ['showWishlist', 'Wishlist Icon'],
                    ['showCart', 'Cart Icon'],
                    ['showAccount', 'Account Icon'],
                    ['stickyHeader', 'Sticky Header'],
                  ] as const
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className="p-2.5 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-2"
                  >
                    <span className="font-bold">{label}</span>
                    <AdminToggle
                      checked={Boolean(configDraft.header[key])}
                      onChange={(v) =>
                        setConfigDraft((p) => ({ ...p, header: { ...p.header, [key]: v } }))
                      }
                      ariaLabel={`Toggle ${label}`}
                      showStateText={false}
                    />
                  </div>
                ))}
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Footer Visibility, Quick Links & Social Channels">
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    ['footerShowBrand', 'Brand Info'],
                    ['footerShowQuickLinks', 'Quick Links'],
                    ['footerShowSocial', 'Social Icons'],
                    ['footerShowTrust', 'Footer Trust Bar'],
                    ['footerShowCopyright', 'Copyright'],
                  ] as const
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className="p-2.5 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between gap-1.5"
                  >
                    <span className="font-bold text-[11px]">{label}</span>
                    <AdminToggle
                      checked={Boolean(settingsExtra[key])}
                      onChange={(v) => setSettingsExtra((p) => ({ ...p, [key]: v }))}
                      ariaLabel={`Toggle ${label}`}
                      showStateText={false}
                    />
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <input
                  type="url"
                  value={settingsExtra.facebookUrl}
                  onChange={(e) => setSettingsExtra((p) => ({ ...p, facebookUrl: e.target.value }))}
                  placeholder="Facebook URL"
                  className="h-9 px-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="url"
                  value={settingsExtra.youtubeUrl}
                  onChange={(e) => setSettingsExtra((p) => ({ ...p, youtubeUrl: e.target.value }))}
                  placeholder="YouTube URL"
                  className="h-9 px-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="url"
                  value={settingsExtra.telegramUrl}
                  onChange={(e) => setSettingsExtra((p) => ({ ...p, telegramUrl: e.target.value }))}
                  placeholder="Telegram URL"
                  className="h-9 px-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="url"
                  value={settingsExtra.tiktokUrl}
                  onChange={(e) => setSettingsExtra((p) => ({ ...p, tiktokUrl: e.target.value }))}
                  placeholder="TikTok URL"
                  className="h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-[#0A3622]">Footer Quick Links</p>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsExtra((p) => ({
                        ...p,
                        footerQuickLinks: [
                          ...p.footerQuickLinks,
                          {
                            id: `ql_${Date.now().toString(36)}`,
                            labelBn: 'নতুন লিংক',
                            labelEn: 'New Link',
                            path: '/catalog',
                            isVisible: true,
                          },
                        ],
                      }))
                    }
                    className="h-7 px-2.5 rounded-lg bg-[#0A3622] text-white font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Link
                  </button>
                </div>
                {settingsExtra.footerQuickLinks.map((ql) => (
                  <div
                    key={ql.id}
                    className="grid grid-cols-12 gap-2 items-center bg-[#F8FCF9] p-2 rounded-xl border border-emerald-900/10"
                  >
                    <input
                      type="text"
                      value={ql.labelBn}
                      onChange={(e) => updateQuickLink(ql.id, { labelBn: e.target.value })}
                      className="col-span-4 h-8 px-2 rounded-lg border border-slate-300 bg-white"
                      placeholder="BN"
                    />
                    <input
                      type="text"
                      value={ql.labelEn}
                      onChange={(e) => updateQuickLink(ql.id, { labelEn: e.target.value })}
                      className="col-span-3 h-8 px-2 rounded-lg border border-slate-300 bg-white"
                      placeholder="EN"
                    />
                    <input
                      type="text"
                      value={ql.path}
                      onChange={(e) => updateQuickLink(ql.id, { path: e.target.value })}
                      className="col-span-3 h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono-num"
                      placeholder="/path"
                    />
                    <button
                      type="button"
                      onClick={() => updateQuickLink(ql.id, { isVisible: !ql.isVisible })}
                      className={`col-span-1 h-8 rounded-lg flex items-center justify-center ${
                        ql.isVisible ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'
                      }`}
                      title="Toggle visibility"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsExtra((p) => ({
                          ...p,
                          footerQuickLinks: p.footerQuickLinks.filter((x) => x.id !== ql.id),
                        }))
                      }
                      className="col-span-1 h-8 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </AdminCard>
        </div>
      )}

      <AdminConfirmDialog
        open={confirmResetOpen}
        title="Reset Storefront Controls to Defaults?"
        description="This restores recommended defaults (Related Products OFF, PDP Trust Badges OFF, Coupon System OFF, Compact Product Card, 4 Popular Categories)."
        confirmLabel="Reset Defaults"
        onConfirm={handleResetDefaults}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
