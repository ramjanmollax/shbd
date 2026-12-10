import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Download,
  Globe,
  Plus,
  Save,
  Tag,
  Trash2,
  Truck,
  Upload,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { uploadImageToCloudinary } from '../../services/cloudinary';
import type {
  Coupon,
  PaymentMethod,
  Promotion,
  StoreSettings,
} from '../../types/ecommerce';
import { formatBDT } from '../../utils/formatters';
import { serializeDeliveryZoneForGas, serializeSettingsForGas } from '../../utils/gasMapper';
import { generateDynamicSitemapXml } from '../../utils/seo';
import { isWithinSchedule, mergeStorefrontConfig } from '../../utils/storefrontConfig';
import { AdminCard, AdminToggle, PaymentStatusPill } from './AdminUiPrimitives';

type CommerceSubTab = 'delivery' | 'payments' | 'offers' | 'popup' | 'seo';

export const AdminCommerceAndMarketing: React.FC = () => {
  const { state, storefrontConfig, adminSession, updateStoreState, syncAdminMutation, showToast } =
    useStore();

  const [subTab, setSubTab] = useState<CommerceSubTab>('delivery');
  const [popupUploading, setPopupUploading] = useState(false);

  // Delivery Draft
  const [deliveryDraft, setDeliveryDraft] = useState(() => ({
    ...storefrontConfig.checkout,
    freeDeliveryThreshold: state.settings.freeDeliveryThreshold,
  }));

  // Popup Draft
  const [popupDraft, setPopupDraft] = useState(() => ({
    popupEnabled: state.settings.popupEnabled,
    popupTitleBn: state.settings.popupTitleBn,
    popupTitleEn: state.settings.popupTitleEn,
    popupBodyBn: state.settings.popupBodyBn,
    popupBodyEn: state.settings.popupBodyEn,
    popupCouponCode: state.settings.popupCouponCode,
    ...storefrontConfig.popup,
  }));

  // SEO & Tracking Draft
  const [seoDraft, setSeoDraft] = useState(() => ({
    taglineBn: state.settings.taglineBn,
    taglineEn: state.settings.taglineEn,
    footerAboutBn: state.settings.footerAboutBn,
    footerAboutEn: state.settings.footerAboutEn,
    metaPixelId: state.settings.metaPixelId,
    metaPixelEnabled: state.settings.metaPixelEnabled,
    ga4Id: state.settings.ga4Id,
    ga4Enabled: state.settings.ga4Enabled,
    gtmId: state.settings.gtmId,
    gtmEnabled: state.settings.gtmEnabled,
    consentRequired: storefrontConfig.marketing.consentRequired,
    dedupePurchaseEvents: storefrontConfig.marketing.dedupePurchaseEvents,
  }));

  // Coupon & Promo Forms
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percentage' as Coupon['type'],
    value: 10,
    minOrderAmount: 300,
    usageLimit: 100,
  });
  const [newPromo, setNewPromo] = useState({
    titleBn: '',
    titleEn: '',
    badgeTextBn: 'বিশেষ ছাড়',
    badgeTextEn: 'Special Offer',
    startDate: '',
    endDate: '',
  });

  const persistSettingsPatch = async (
    patch: Partial<StoreSettings>,
    configPatch?: Partial<typeof storefrontConfig>,
    toastMsg = 'Saved & synced'
  ) => {
    const nextConfig = mergeStorefrontConfig({
      ...storefrontConfig,
      ...(configPatch || {}),
    });
    const nextSettings: StoreSettings = {
      ...state.settings,
      ...patch,
      storefrontConfig: nextConfig,
    };
    updateStoreState((prev) => ({ ...prev, settings: nextSettings }));
    await syncAdminMutation('saveSettings', serializeSettingsForGas(nextSettings));
    showToast(toastMsg, 'success');
  };

  // Pending manual payment verification queue
  const pendingVerificationOrders = useMemo(
    () =>
      state.orders.filter(
        (o) =>
          o.paymentStatus === 'PendingVerification' ||
          (Boolean(o.transactionId) && o.paymentStatus === 'Unverified')
      ),
    [state.orders]
  );

  // Real courier summary computed from recorded orders
  const courierStats = useMemo(() => {
    const map = new Map<string, { orders: number; delivered: number; totalDeliveryFees: number }>();
    for (const o of state.orders) {
      const name = o.courierName?.trim() || 'Unassigned';
      const curr = map.get(name) || { orders: 0, delivered: 0, totalDeliveryFees: 0 };
      curr.orders += 1;
      if (o.status === 'Delivered') curr.delivered += 1;
      curr.totalDeliveryFees += o.deliveryCharge;
      map.set(name, curr);
    }
    return Array.from(map.entries());
  }, [state.orders]);

  const handleSaveDelivery = async () => {
    const nationwideCharge = Math.max(0, Number(deliveryDraft.nationwideDeliveryCharge) || 0);
    // Also sync the primary nationwide delivery zone record
    const existingNationwide =
      state.deliveryZones.find((z) => z.id === 'zone_nationwide') || state.deliveryZones[0];
    if (existingNationwide) {
      const updatedZone = {
        ...existingNationwide,
        nameBn: deliveryDraft.nationwideDeliveryLabelBn || 'সারা বাংলাদেশ',
        nameEn: deliveryDraft.nationwideDeliveryLabelEn || 'All Bangladesh',
        charge: nationwideCharge,
        freeDeliveryThreshold: Math.max(0, Number(deliveryDraft.freeDeliveryThreshold) || 0),
        estimatedDaysBn: deliveryDraft.estimatedDeliveryTimeBn || '২–৩ কর্মদিবস',
        estimatedDaysEn: deliveryDraft.estimatedDeliveryTimeEn || '2–3 Business Days',
        isActive: deliveryDraft.deliveryServiceEnabled,
      };
      updateStoreState((prev) => ({
        ...prev,
        deliveryZones: prev.deliveryZones.map((z) => (z.id === updatedZone.id ? updatedZone : z)),
      }));
      void syncAdminMutation('upsertDeliveryZone', serializeDeliveryZoneForGas(updatedZone), {
        silent: true,
      });
    }

    await persistSettingsPatch(
      { freeDeliveryThreshold: Math.max(0, Number(deliveryDraft.freeDeliveryThreshold) || 0) },
      {
        checkout: {
          ...storefrontConfig.checkout,
          deliveryServiceEnabled: deliveryDraft.deliveryServiceEnabled,
          nationwideDeliveryCharge: nationwideCharge,
          nationwideDeliveryLabelBn: deliveryDraft.nationwideDeliveryLabelBn,
          nationwideDeliveryLabelEn: deliveryDraft.nationwideDeliveryLabelEn,
          estimatedDeliveryTimeBn: deliveryDraft.estimatedDeliveryTimeBn,
          estimatedDeliveryTimeEn: deliveryDraft.estimatedDeliveryTimeEn,
          deliveryInstructionsBn: deliveryDraft.deliveryInstructionsBn,
          deliveryInstructionsEn: deliveryDraft.deliveryInstructionsEn,
          freeDeliveryEnabled: deliveryDraft.freeDeliveryEnabled,
        },
      },
      'Nationwide delivery settings saved!'
    );
  };

  const updatePaymentMethod = (pm: PaymentMethod, patch: Partial<PaymentMethod>) => {
    const updated: PaymentMethod = { ...pm, ...patch };
    updateStoreState((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.map((m) => (m.id === pm.id ? updated : m)),
    }));
    void syncAdminMutation('upsertPaymentMethod', updated as unknown as Record<string, unknown>, {
      silent: true,
    });
  };

  const handlePopupImageUpload = async (file: File) => {
    setPopupUploading(true);
    try {
      const res = await uploadImageToCloudinary({
        file,
        cloudName: state.settings.cloudinaryCloudName,
        uploadPreset: state.settings.cloudinaryUploadPreset,
        gasApiUrl: state.settings.gasApiUrl,
        idToken: adminSession?.idToken,
        folder: 'seed-haven-bd/popups',
      });
      setPopupDraft((p) => ({ ...p, image: res.secureUrl }));
      showToast('Popup image uploaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setPopupUploading(false);
    }
  };

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    const now = new Date().toISOString();
    const coupon: Coupon = {
      id: `cpn_${Date.now().toString(36)}`,
      code: newCoupon.code.trim().toUpperCase(),
      type: newCoupon.type,
      value: newCoupon.value,
      minOrderAmount: newCoupon.minOrderAmount,
      usageLimit: newCoupon.usageLimit,
      usedCount: 0,
      startDate: now,
      endDate: '2028-12-31T23:59:59.000Z',
      isActive: true,
      descriptionBn: `${newCoupon.code.toUpperCase()} কুপন`,
      descriptionEn: `${newCoupon.code.toUpperCase()} coupon`,
      createdAt: now,
      updatedAt: now,
    };
    updateStoreState((prev) => ({ ...prev, coupons: [coupon, ...prev.coupons] }));
    setNewCoupon({ code: '', type: 'percentage', value: 10, minOrderAmount: 300, usageLimit: 100 });
    showToast('Coupon created', 'success');
    void syncAdminMutation('upsertCoupon', coupon as unknown as Record<string, unknown>);
  };

  const handleAddPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromo.titleBn.trim()) return;
    const now = new Date().toISOString();
    const promo: Promotion = {
      id: `promo_${Date.now().toString(36)}`,
      titleBn: newPromo.titleBn.trim(),
      titleEn: newPromo.titleEn.trim() || newPromo.titleBn.trim(),
      subtitleBn: newPromo.badgeTextBn.trim() || 'বিশেষ অফার',
      subtitleEn: newPromo.badgeTextEn.trim() || 'Special Offer',
      type: 'seasonal_offer',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 0,
      startDate: newPromo.startDate || now.slice(0, 10),
      endDate: newPromo.endDate || '2028-12-31',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    updateStoreState((prev) => ({ ...prev, promotions: [promo, ...prev.promotions] }));
    setNewPromo({
      titleBn: '',
      titleEn: '',
      badgeTextBn: 'বিশেষ ছাড়',
      badgeTextEn: 'Special Offer',
      startDate: '',
      endDate: '',
    });
    showToast('Promotion created', 'success');
    void syncAdminMutation('upsertPromotion', promo as unknown as Record<string, unknown>);
  };

  const downloadSitemapXml = () => {
    const xml = generateDynamicSitemapXml('https://shbdshop.com', state.categories, state.products);
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg sm:text-xl font-extrabold text-[#0A3622]">
          Delivery, Payments, Offers, Popups &amp; Marketing
        </h1>
        <p className="text-xs text-slate-600">
          Authoritative checkout rules enforced on both Storefront and Google Apps Script backend.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['delivery', Truck, '06. Delivery & Courier'],
            ['payments', CreditCard, '07. Payment Methods'],
            ['offers', Tag, '05. Offers & Coupons'],
            ['popup', Bell, 'Popup Manager'],
            ['seo', Globe, 'SEO & Tracking'],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-all ${
              subTab === key
                ? 'bg-[#0A3622] text-white shadow-xs'
                : 'bg-white border border-emerald-900/10 text-slate-700 hover:border-emerald-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* 06. DELIVERY & COURIER MANAGER */}
      {subTab === 'delivery' && (
        <div className="space-y-4">
          <AdminCard
            title="Nationwide Flat Delivery Charge (সারা বাংলাদেশ)"
            subtitle="Single nationwide rate auto-applied at checkout — no customer zone radio buttons"
            action={
              <button
                type="button"
                onClick={() => void handleSaveDelivery()}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Delivery Settings</span>
              </button>
            }
          >
            <div className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between">
                  <div>
                    <p className="font-extrabold text-[#0A3622]">Delivery Service Active</p>
                    <p className="text-[11px] text-slate-600">Turn OFF to pause order checkout temporarily</p>
                  </div>
                  <AdminToggle
                    checked={deliveryDraft.deliveryServiceEnabled}
                    onChange={(v) => setDeliveryDraft((p) => ({ ...p, deliveryServiceEnabled: v }))}
                    ariaLabel="Toggle delivery service"
                  />
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-amber-200 flex items-center justify-between">
                  <div>
                    <p className="font-extrabold text-[#78350F]">Free Delivery Feature</p>
                    <p className="text-[11px] text-slate-600">Enables threshold, per-product &amp; per-package free delivery</p>
                  </div>
                  <AdminToggle
                    checked={deliveryDraft.freeDeliveryEnabled}
                    onChange={(v) => setDeliveryDraft((p) => ({ ...p, freeDeliveryEnabled: v }))}
                    ariaLabel="Toggle free delivery"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Nationwide Delivery Charge (BDT) *</label>
                  <input
                    type="number"
                    min={0}
                    value={deliveryDraft.nationwideDeliveryCharge}
                    onChange={(e) =>
                      setDeliveryDraft((p) => ({
                        ...p,
                        nationwideDeliveryCharge: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-emerald-900/20 font-mono-num font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Order-Amount Free Delivery Threshold (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    value={deliveryDraft.freeDeliveryThreshold}
                    onChange={(e) =>
                      setDeliveryDraft((p) => ({
                        ...p,
                        freeDeliveryThreshold: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    placeholder="0 = disabled"
                    className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Estimated Delivery Time (BN)</label>
                  <input
                    type="text"
                    value={deliveryDraft.estimatedDeliveryTimeBn}
                    onChange={(e) =>
                      setDeliveryDraft((p) => ({ ...p, estimatedDeliveryTimeBn: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Delivery Label (BN)</label>
                  <input
                    type="text"
                    value={deliveryDraft.nationwideDeliveryLabelBn}
                    onChange={(e) =>
                      setDeliveryDraft((p) => ({ ...p, nationwideDeliveryLabelBn: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Delivery Label (EN)</label>
                  <input
                    type="text"
                    value={deliveryDraft.nationwideDeliveryLabelEn}
                    onChange={(e) =>
                      setDeliveryDraft((p) => ({ ...p, nationwideDeliveryLabelEn: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Delivery Instructions (BN)</label>
                  <input
                    type="text"
                    value={deliveryDraft.deliveryInstructionsBn}
                    onChange={(e) =>
                      setDeliveryDraft((p) => ({ ...p, deliveryInstructionsBn: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Courier Delivery Report" subtitle="Live breakdown from recorded orders">
            {courierStats.length === 0 ? (
              <p className="text-xs text-slate-500">No orders recorded yet.</p>
            ) : (
              <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                {courierStats.map(([courier, info]) => (
                  <div
                    key={courier}
                    className="p-3 rounded-xl border border-emerald-900/10 bg-[#F8FCF9] space-y-1"
                  >
                    <p className="font-extrabold text-[#0A3622]">{courier}</p>
                    <p className="text-slate-600 tabular-nums">
                      Orders: <strong>{info.orders}</strong> · Delivered: <strong>{info.delivered}</strong>
                    </p>
                    <p className="text-[#0F766E] font-bold tabular-nums">
                      Delivery Fees: {formatBDT(info.totalDeliveryFees, 'en')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      )}

      {/* 07. PAYMENT METHOD MANAGER */}
      {subTab === 'payments' && (
        <div className="space-y-4">
          <AdminCard
            title="Payment Methods Configuration"
            subtitle="Default: Cash on Delivery ON; bKash, Nagad & Rocket OFF. Disabled methods are hidden & rejected by backend."
          >
            <div className="space-y-3 text-xs">
              {state.paymentMethods
                .slice()
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((pm) => (
                  <div
                    key={pm.id}
                    className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                      pm.isEnabled
                        ? 'bg-[#F5FBF7] border-emerald-300/90'
                        : 'bg-slate-50/70 border-slate-200 opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#0A3622] text-white text-[10px] font-extrabold uppercase">
                          {pm.code}
                        </span>
                        <span className="font-extrabold text-sm text-[#0A3622]">
                          {pm.nameBn} ({pm.nameEn})
                        </span>
                      </div>
                      <AdminToggle
                        checked={pm.isEnabled}
                        onChange={(v) => {
                          updatePaymentMethod(pm, { isEnabled: v });
                          showToast(`${pm.nameEn} ${v ? 'enabled' : 'disabled'}`, 'success');
                        }}
                        ariaLabel={`Toggle ${pm.nameEn}`}
                        testId={`payment-toggle-${pm.code}`}
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={pm.nameBn}
                        onChange={(e) => updatePaymentMethod(pm, { nameBn: e.target.value })}
                        placeholder="Display Name (BN)"
                        className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        value={pm.accountNumber}
                        onChange={(e) => updatePaymentMethod(pm, { accountNumber: e.target.value })}
                        placeholder="Account Number (for MFS)"
                        className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono-num"
                      />
                      <input
                        type="text"
                        value={pm.accountType}
                        onChange={(e) => updatePaymentMethod(pm, { accountType: e.target.value })}
                        placeholder="Personal / Merchant / COD"
                        className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white"
                      />
                      <label className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                        <span className="font-semibold">Require TrxID</span>
                        <input
                          type="checkbox"
                          checked={pm.requiresTransactionId}
                          onChange={(e) =>
                            updatePaymentMethod(pm, { requiresTransactionId: e.target.checked })
                          }
                        />
                      </label>
                      <input
                        type="text"
                        value={pm.instructionsBn}
                        onChange={(e) => updatePaymentMethod(pm, { instructionsBn: e.target.value })}
                        placeholder="Customer Instructions (BN)"
                        className="sm:col-span-2 lg:col-span-4 h-8 px-2.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                  </div>
                ))}
            </div>
          </AdminCard>

          <AdminCard
            tone="sun"
            title="Manual Payment Verification Queue"
            subtitle="MFS transactions are never auto-marked Paid — verify TrxID manually here"
          >
            {pendingVerificationOrders.length === 0 ? (
              <p className="text-xs text-slate-600">No pending manual payment verifications.</p>
            ) : (
              <div className="divide-y divide-amber-200/70 text-xs">
                {pendingVerificationOrders.map((o) => (
                  <div key={o.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-num font-extrabold text-[#0A3622]">
                        {o.orderNumber} · {o.paymentMethodName} · {formatBDT(o.grandTotal, 'en')}
                      </p>
                      <p className="text-slate-600">
                        {o.customerName} ({o.customerPhone}) · TrxID:{' '}
                        <strong className="font-mono-num">{o.transactionId || 'N/A'}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <PaymentStatusPill status={o.paymentStatus} />
                      <button
                        type="button"
                        onClick={() => {
                          updateStoreState((prev) => ({
                            ...prev,
                            orders: prev.orders.map((x) =>
                              x.id === o.id ? { ...x, paymentStatus: 'Paid' } : x
                            ),
                          }));
                          void syncAdminMutation('updateOrder', { id: o.id, paymentStatus: 'Paid' });
                          showToast(`Order ${o.orderNumber} verified & marked Paid`, 'success');
                        }}
                        className="h-7 px-2.5 rounded-lg bg-[#15803D] text-white font-bold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Verify &amp; Paid
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateStoreState((prev) => ({
                            ...prev,
                            orders: prev.orders.map((x) =>
                              x.id === o.id ? { ...x, paymentStatus: 'Rejected' } : x
                            ),
                          }));
                          void syncAdminMutation('updateOrder', { id: o.id, paymentStatus: 'Rejected' });
                          showToast(`Payment rejected for ${o.orderNumber}`, 'info');
                        }}
                        className="h-7 px-2.5 rounded-lg border border-rose-300 text-rose-700 font-bold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      )}

      {/* 05. OFFERS, PROMOTIONS & COUPON SYSTEM */}
      {subTab === 'offers' && (
        <div className="space-y-4">
          <AdminCard
            tone="mint"
            title="Coupon Code System Master Control"
            subtitle="Default OFF — completely hides coupon fields from Checkout, Summary & Cart Drawer and rejects coupon codes on backend"
            action={
              <AdminToggle
                checked={storefrontConfig.checkout.couponSystemEnabled}
                onChange={(v) =>
                  void persistSettingsPatch(
                    {},
                    { checkout: { ...storefrontConfig.checkout, couponSystemEnabled: v } },
                    v ? 'Coupon System turned ON' : 'Coupon System turned OFF'
                  )
                }
                ariaLabel="Toggle coupon system"
                testId="master-coupon-toggle"
              />
            }
          >
            <p className="text-xs text-slate-700">
              Current Status:{' '}
              <strong className={storefrontConfig.checkout.couponSystemEnabled ? 'text-emerald-700' : 'text-amber-800'}>
                {storefrontConfig.checkout.couponSystemEnabled
                  ? 'ACTIVE — Coupon input visible in Cart & Checkout'
                  : 'HIDDEN (Default) — No coupon UI shown to customers'}
              </strong>
            </p>
          </AdminCard>

          <AdminCard title="Coupons Management">
            <form onSubmit={handleAddCoupon} className="grid sm:grid-cols-5 gap-2.5 text-xs mb-4">
              <input
                type="text"
                required
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                placeholder="CODE (e.g. WINTER15)"
                className="h-9 px-3 rounded-xl border border-slate-300 uppercase font-mono-num"
              />
              <select
                value={newCoupon.type}
                onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as Coupon['type'] })}
                className="h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (BDT)</option>
                <option value="free_delivery">Free Delivery</option>
              </select>
              <input
                type="number"
                min={0}
                value={newCoupon.value}
                onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                placeholder="Value"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <input
                type="number"
                min={0}
                value={newCoupon.minOrderAmount}
                onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })}
                placeholder="Min Order (BDT)"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-[#0A3622] text-white font-bold inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Coupon
              </button>
            </form>

            <div className="divide-y divide-slate-100 text-xs">
              {state.coupons.map((c) => (
                <div key={c.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono-num font-extrabold text-[#0B5B2A]">{c.code}</p>
                    <p className="text-slate-600">
                      {c.type} ({c.value}) · Min Order: ৳{c.minOrderAmount} · Used: {c.usedCount}/{c.usageLimit}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <AdminToggle
                      checked={c.isActive}
                      onChange={(v) => {
                        const updated = { ...c, isActive: v, updatedAt: new Date().toISOString() };
                        updateStoreState((prev) => ({
                          ...prev,
                          coupons: prev.coupons.map((x) => (x.id === c.id ? updated : x)),
                        }));
                        void syncAdminMutation('upsertCoupon', updated as unknown as Record<string, unknown>);
                      }}
                      ariaLabel={`Toggle coupon ${c.code}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateStoreState((prev) => ({
                          ...prev,
                          coupons: prev.coupons.filter((x) => x.id !== c.id),
                        }));
                        void syncAdminMutation('deleteCoupon', { id: c.id });
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard title="Campaign Promotions (Auto-Expiry)">
            <form onSubmit={handleAddPromo} className="grid sm:grid-cols-5 gap-2.5 text-xs mb-4">
              <input
                type="text"
                required
                value={newPromo.titleBn}
                onChange={(e) => setNewPromo({ ...newPromo, titleBn: e.target.value })}
                placeholder="Campaign Title (BN)"
                className="h-9 px-3 rounded-xl border border-slate-300 sm:col-span-2"
              />
              <input
                type="date"
                value={newPromo.startDate}
                onChange={(e) => setNewPromo({ ...newPromo, startDate: e.target.value })}
                className="h-9 px-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="date"
                value={newPromo.endDate}
                onChange={(e) => setNewPromo({ ...newPromo, endDate: e.target.value })}
                className="h-9 px-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-[#0F766E] text-white font-bold inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Create Promo
              </button>
            </form>
            <div className="divide-y divide-slate-100 text-xs">
              {state.promotions.map((pr) => {
                const live = pr.isActive && isWithinSchedule(pr.startDate, pr.endDate);
                return (
                  <div key={pr.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">
                        {pr.titleBn}{' '}
                        <span
                          className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            live ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {live ? 'Live' : 'Inactive/Expired'}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono-num">
                        {pr.startDate} → {pr.endDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateStoreState((prev) => ({
                          ...prev,
                          promotions: prev.promotions.filter((x) => x.id !== pr.id),
                        }));
                        void syncAdminMutation('deletePromotion', { id: pr.id });
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </AdminCard>
        </div>
      )}

      {/* POPUP MANAGER */}
      {subTab === 'popup' && (
        <AdminCard
          title="Promotional Popup Manager"
          subtitle="Scheduled, device-targeted, frequency-capped offer modal"
          action={
            <button
              type="button"
              onClick={() =>
                void persistSettingsPatch(
                  {
                    popupEnabled: popupDraft.popupEnabled,
                    popupTitleBn: popupDraft.popupTitleBn,
                    popupTitleEn: popupDraft.popupTitleEn,
                    popupBodyBn: popupDraft.popupBodyBn,
                    popupBodyEn: popupDraft.popupBodyEn,
                    popupCouponCode: popupDraft.popupCouponCode,
                  },
                  {
                    popup: {
                      image: popupDraft.image,
                      buttonTextBn: popupDraft.buttonTextBn,
                      buttonTextEn: popupDraft.buttonTextEn,
                      buttonLink: popupDraft.buttonLink,
                      bgColor: popupDraft.bgColor,
                      delaySeconds: popupDraft.delaySeconds,
                      frequency: popupDraft.frequency,
                      showMobile: popupDraft.showMobile,
                      showDesktop: popupDraft.showDesktop,
                      startDate: popupDraft.startDate,
                      endDate: popupDraft.endDate,
                    },
                  },
                  'Popup settings saved!'
                )
              }
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Popup</span>
            </button>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between">
              <div>
                <p className="font-extrabold text-[#0A3622]">Enable Promotional Popup</p>
                <p className="text-[11px] text-slate-600">Automatically respects delay, device &amp; date schedule</p>
              </div>
              <AdminToggle
                checked={popupDraft.popupEnabled}
                onChange={(v) => setPopupDraft((p) => ({ ...p, popupEnabled: v }))}
                ariaLabel="Toggle popup"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Popup Title (BN)</label>
                <input
                  type="text"
                  value={popupDraft.popupTitleBn}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, popupTitleBn: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Popup Title (EN)</label>
                <input
                  type="text"
                  value={popupDraft.popupTitleEn}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, popupTitleEn: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Message Body (BN)</label>
                <textarea
                  rows={2}
                  value={popupDraft.popupBodyBn}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, popupBodyBn: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                <label className="h-9 px-3 rounded-xl border border-emerald-300 bg-[#ECFDF5] text-[#0A3622] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{popupUploading ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handlePopupImageUpload(f);
                    }}
                  />
                </label>
                <input
                  type="text"
                  value={popupDraft.image}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, image: e.target.value }))}
                  placeholder="Popup Image URL (Optional)"
                  className="flex-1 h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Button Text (BN)</label>
                <input
                  type="text"
                  value={popupDraft.buttonTextBn}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, buttonTextBn: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Button Link</label>
                <input
                  type="text"
                  value={popupDraft.buttonLink}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, buttonLink: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Delay (Seconds)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={popupDraft.delaySeconds}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, delaySeconds: Number(e.target.value) }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Frequency</label>
                <select
                  value={popupDraft.frequency}
                  onChange={(e) =>
                    setPopupDraft((p) => ({
                      ...p,
                      frequency: e.target.value as 'once_session' | 'once_day' | 'always',
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="once_session">Once per Session</option>
                  <option value="once_day">Once per 24 Hours</option>
                  <option value="always">Every Page Visit</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Start Date</label>
                <input
                  type="date"
                  value={popupDraft.startDate}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, startDate: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">End Date</label>
                <input
                  type="date"
                  value={popupDraft.endDate}
                  onChange={(e) => setPopupDraft((p) => ({ ...p, endDate: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="p-3 rounded-xl bg-[#F5FBF7] flex items-center justify-between">
                <span className="font-bold">Show on Mobile</span>
                <AdminToggle
                  checked={popupDraft.showMobile}
                  onChange={(v) => setPopupDraft((p) => ({ ...p, showMobile: v }))}
                  ariaLabel="Show popup on mobile"
                />
              </div>
              <div className="p-3 rounded-xl bg-[#F5FBF7] flex items-center justify-between">
                <span className="font-bold">Show on Desktop</span>
                <AdminToggle
                  checked={popupDraft.showDesktop}
                  onChange={(v) => setPopupDraft((p) => ({ ...p, showDesktop: v }))}
                  ariaLabel="Show popup on desktop"
                />
              </div>
            </div>
          </div>
        </AdminCard>
      )}

      {/* SEO & TRACKING */}
      {subTab === 'seo' && (
        <AdminCard
          title="SEO, Meta Pixel, GA4 & Conversion Tracking"
          subtitle="Manage site SEO metadata, ad pixels, purchase deduplication & sitemap export"
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadSitemapXml}
                className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>sitemap.xml</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void persistSettingsPatch(
                    {
                      taglineBn: seoDraft.taglineBn,
                      taglineEn: seoDraft.taglineEn,
                      footerAboutBn: seoDraft.footerAboutBn,
                      footerAboutEn: seoDraft.footerAboutEn,
                      metaPixelId: seoDraft.metaPixelId,
                      metaPixelEnabled: seoDraft.metaPixelEnabled,
                      ga4Id: seoDraft.ga4Id,
                      ga4Enabled: seoDraft.ga4Enabled,
                      gtmId: seoDraft.gtmId,
                      gtmEnabled: seoDraft.gtmEnabled,
                    },
                    {
                      marketing: {
                        consentRequired: seoDraft.consentRequired,
                        dedupePurchaseEvents: seoDraft.dedupePurchaseEvents,
                      },
                    },
                    'SEO & Tracking settings saved!'
                  )
                }
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save SEO &amp; Pixels</span>
              </button>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Site Tagline / SEO Title Suffix (BN)</label>
                <input
                  type="text"
                  value={seoDraft.taglineBn}
                  onChange={(e) => setSeoDraft((p) => ({ ...p, taglineBn: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Site Tagline (EN)</label>
                <input
                  type="text"
                  value={seoDraft.taglineEn}
                  onChange={(e) => setSeoDraft((p) => ({ ...p, taglineEn: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Default Meta Description (BN)</label>
                <textarea
                  rows={2}
                  value={seoDraft.footerAboutBn}
                  onChange={(e) => setSeoDraft((p) => ({ ...p, footerAboutBn: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div className="p-3 rounded-xl border border-emerald-900/10 bg-[#F8FCF9] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#0A3622]">Meta Pixel</span>
                  <AdminToggle
                    checked={seoDraft.metaPixelEnabled}
                    onChange={(v) => setSeoDraft((p) => ({ ...p, metaPixelEnabled: v }))}
                    ariaLabel="Toggle Meta Pixel"
                  />
                </div>
                <input
                  type="text"
                  value={seoDraft.metaPixelId}
                  onChange={(e) => setSeoDraft((p) => ({ ...p, metaPixelId: e.target.value }))}
                  placeholder="Pixel ID"
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono-num"
                />
              </div>

              <div className="p-3 rounded-xl border border-emerald-900/10 bg-[#F8FCF9] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#0A3622]">Google Analytics 4</span>
                  <AdminToggle
                    checked={seoDraft.ga4Enabled}
                    onChange={(v) => setSeoDraft((p) => ({ ...p, ga4Enabled: v }))}
                    ariaLabel="Toggle GA4"
                  />
                </div>
                <input
                  type="text"
                  value={seoDraft.ga4Id}
                  onChange={(e) => setSeoDraft((p) => ({ ...p, ga4Id: e.target.value }))}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono-num"
                />
              </div>

              <div className="p-3 rounded-xl border border-emerald-900/10 bg-[#F8FCF9] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#0A3622]">Google Tag Manager</span>
                  <AdminToggle
                    checked={seoDraft.gtmEnabled}
                    onChange={(v) => setSeoDraft((p) => ({ ...p, gtmEnabled: v }))}
                    ariaLabel="Toggle GTM"
                  />
                </div>
                <input
                  type="text"
                  value={seoDraft.gtmId}
                  onChange={(e) => setSeoDraft((p) => ({ ...p, gtmId: e.target.value }))}
                  placeholder="GTM-XXXXXXX"
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono-num"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#0A3622]">Purchase Event Deduplication</p>
                  <p className="text-[11px] text-slate-600">Prevents duplicate Purchase pixels on refresh</p>
                </div>
                <AdminToggle
                  checked={seoDraft.dedupePurchaseEvents}
                  onChange={(v) => setSeoDraft((p) => ({ ...p, dedupePurchaseEvents: v }))}
                  ariaLabel="Toggle purchase deduplication"
                />
              </div>
              <div className="p-3 rounded-xl bg-[#F5FBF7] border border-emerald-100 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#0A3622]">Consent Guard Mode</p>
                  <p className="text-[11px] text-slate-600">Respects visitor tracking preference</p>
                </div>
                <AdminToggle
                  checked={seoDraft.consentRequired}
                  onChange={(v) => setSeoDraft((p) => ({ ...p, consentRequired: v }))}
                  ariaLabel="Toggle consent guard"
                />
              </div>
            </div>
          </div>
        </AdminCard>
      )}
    </div>
  );
};
