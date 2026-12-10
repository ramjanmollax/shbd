import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  CloudUpload,
  Copy,
  Database,
  Download,
  Image as ImageIcon,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { DEFAULT_BRAND_LOGO } from '../../data/seedCatalog';
import { callGasApi } from '../../services/apiClient';
import { uploadImageToCloudinary } from '../../services/cloudinary';
import type { AdminRole, AdminUser, StoreSettings, StoreStateSnapshot } from '../../types/ecommerce';
import { computeDashboardMetrics } from '../../utils/analytics';
import { formatBDT, formatDateDhaka } from '../../utils/formatters';
import { serializeSettingsForGas } from '../../utils/gasMapper';
import { copyTextToClipboard } from '../../utils/productRouting';
import { DEFAULT_STOREFRONT_CONFIG, getRoleLabel, isOwnerRole } from '../../utils/storefrontConfig';
import { SafeImage } from '../common/SafeImage';
import { AdminCard, AdminConfirmDialog, AdminToggle } from './AdminUiPrimitives';

type OperationsSubTab = 'media' | 'reports' | 'settings' | 'security';

const ALL_ROLES: AdminRole[] = [
  'owner',
  'super_admin',
  'manager',
  'order_manager',
  'product_manager',
  'content_manager',
  'staff',
];

export const AdminOperationsAndSystem: React.FC = () => {
  const {
    state,
    adminSession,
    updateStoreState,
    syncAdminMutation,
    pushSnapshotToSheet,
    isSyncing,
    showToast,
  } = useStore();

  const [subTab, setSubTab] = useState<OperationsSubTab>('reports');
  const [mediaSearch, setMediaSearch] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadedGallery, setUploadedGallery] = useState<string[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(state.settings);
  const [logoUploading, setLogoUploading] = useState(false);

  const [newAdmin, setNewAdmin] = useState({
    email: '',
    name: '',
    role: 'order_manager' as AdminRole,
  });

  const [confirmResetStorefront, setConfirmResetStorefront] = useState(false);
  const [pendingRestoreSnapshot, setPendingRestoreSnapshot] = useState<StoreStateSnapshot | null>(
    null
  );

  // =========================================================================
  // MEDIA LIBRARY AGGREGATION + USAGE COUNT
  // =========================================================================
  const mediaItems = useMemo(() => {
    const map = new Map<string, { url: string; usedIn: string[] }>();
    const add = (url: string | undefined, label: string) => {
      const clean = (url || '').trim();
      if (!clean) return;
      const existing = map.get(clean) || { url: clean, usedIn: [] };
      if (!existing.usedIn.includes(label)) existing.usedIn.push(label);
      map.set(clean, existing);
    };
    add(state.settings.logoUrl, 'Brand Logo');
    state.products.forEach((p) => p.images.forEach((img) => add(img, `Product: ${p.nameEn}`)));
    state.categories.forEach((c) => add(c.image, `Category: ${c.nameEn}`));
    state.banners.forEach((b) => {
      add(b.image, `Banner: ${b.titleEn || b.id}`);
      if (b.mobileImage) add(b.mobileImage, `Mobile Banner: ${b.titleEn || b.id}`);
    });
    uploadedGallery.forEach((u) => add(u, 'Uploaded Asset'));

    const q = mediaSearch.trim().toLowerCase();
    return Array.from(map.values()).filter(
      (item) =>
        !q ||
        item.url.toLowerCase().includes(q) ||
        item.usedIn.some((u) => u.toLowerCase().includes(q))
    );
  }, [state.settings.logoUrl, state.products, state.categories, state.banners, uploadedGallery, mediaSearch]);

  const handleUploadMedia = async (file: File) => {
    setUploadingMedia(true);
    try {
      const res = await uploadImageToCloudinary({
        file,
        cloudName: state.settings.cloudinaryCloudName,
        uploadPreset: state.settings.cloudinaryUploadPreset,
        gasApiUrl: state.settings.gasApiUrl,
        idToken: adminSession?.idToken,
        folder: 'seed-haven-bd/media',
      });
      setUploadedGallery((prev) => [res.secureUrl, ...prev]);
      showToast('Uploaded to Media Library!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  // =========================================================================
  // REAL ANALYTICS & REPORTS
  // =========================================================================
  const metrics = useMemo(
    () => computeDashboardMetrics(state.orders, state.products),
    [state.orders, state.products]
  );

  const categorySales = useMemo(() => {
    const map = new Map<string, { name: string; units: number; revenue: number }>();
    for (const o of state.orders) {
      if (o.status === 'Cancelled' || o.status === 'Returned') continue;
      for (const item of o.items) {
        const prod = state.products.find((p) => p.id === item.productId);
        const cat = state.categories.find((c) => c.id === prod?.categoryId);
        const key = cat?.id || 'uncategorized';
        const curr = map.get(key) || { name: cat?.nameEn || 'Other', units: 0, revenue: 0 };
        curr.units += item.quantity;
        curr.revenue += item.lineTotal;
        map.set(key, curr);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [state.orders, state.products, state.categories]);

  const paymentReport = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const o of state.orders) {
      const curr = map.get(o.paymentMethodName) || { count: 0, total: 0 };
      curr.count += 1;
      curr.total += o.grandTotal;
      map.set(o.paymentMethodName, curr);
    }
    return Array.from(map.entries());
  }, [state.orders]);

  const exportReportCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // BUSINESS SETTINGS & LOGO UPLOAD
  // =========================================================================
  const handleLogoUpload = async (file: File) => {
    setLogoUploading(true);
    try {
      const uploaded = await uploadImageToCloudinary({
        file,
        cloudName: settingsDraft.cloudinaryCloudName,
        uploadPreset: settingsDraft.cloudinaryUploadPreset,
        gasApiUrl: settingsDraft.gasApiUrl,
        idToken: adminSession?.idToken,
        folder: 'seed-haven-bd/brand',
      });
      setSettingsDraft((p) => ({
        ...p,
        logoUrl: uploaded.secureUrl,
        faviconUrl: uploaded.secureUrl,
      }));
      showToast('Logo uploaded — click Save Business Settings', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Logo upload failed', 'error');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleSaveBusinessSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextSettings: StoreSettings = {
      ...state.settings,
      ...settingsDraft,
      storefrontConfig: state.settings.storefrontConfig,
    };
    updateStoreState((prev) => ({ ...prev, settings: nextSettings }));
    if (nextSettings.gasApiUrl && adminSession?.idToken) {
      const res = await callGasApi<StoreSettings>(
        nextSettings.gasApiUrl,
        'POST',
        'saveSettings',
        serializeSettingsForGas(nextSettings),
        adminSession.idToken
      );
      if (!res.ok) {
        showToast(res.error?.message || 'Saved locally, Google Sheets sync failed', 'error');
        return;
      }
    }
    showToast('Business settings saved & published!', 'success');
  };

  // =========================================================================
  // RBAC & BACKUP HANDLERS
  // =========================================================================
  const handleAddAdminUser = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newAdmin.email.trim().toLowerCase();
    if (!cleanEmail.includes('@')) return;
    const record: AdminUser = {
      id: `adm_${Date.now().toString(36)}`,
      email: cleanEmail,
      name: newAdmin.name.trim() || cleanEmail.split('@')[0],
      role: newAdmin.role,
      isActive: true,
    };
    updateStoreState((prev) => ({
      ...prev,
      adminUsers: [record, ...prev.adminUsers.filter((u) => u.email !== cleanEmail)],
    }));
    void syncAdminMutation('upsertAdminUser', record as unknown as Record<string, unknown>);
    setNewAdmin({ email: '', name: '', role: 'order_manager' });
    showToast(`Admin user ${cleanEmail} saved`, 'success');
  };

  const downloadBackupJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shbd-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as StoreStateSnapshot;
      if (!Array.isArray(parsed.products) || !parsed.settings) {
        showToast('Invalid Seed Haven BD backup JSON file', 'error');
        return;
      }
      setPendingRestoreSnapshot(parsed);
    } catch {
      showToast('Failed to parse JSON backup file', 'error');
    }
  };

  const canManageSecurity = isOwnerRole(adminSession?.role);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg sm:text-xl font-extrabold text-[#0A3622]">
          Media Library, Reports, Business Settings &amp; Security
        </h1>
        <p className="text-xs text-slate-600">
          Asset library, real database analytics exports, core integrations, RBAC &amp; disaster recovery backups.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['reports', BarChart3, 'Analytics & Reports'],
            ['media', ImageIcon, 'Media Library'],
            ['settings', Settings, 'Business & Integrations'],
            ['security', Shield, 'Security, RBAC & Backup'],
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

      {/* ANALYTICS & REPORTS */}
      {subTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-end gap-2 no-print">
            <button
              type="button"
              onClick={() =>
                exportReportCsv(
                  `shbd-sales-report-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Date', 'Orders', 'RevenueBDT'],
                  metrics.dailySeries.map((d) => [d.date, d.orders, d.revenue])
                )
              }
              className="h-9 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Sales CSV
            </button>
            <button
              type="button"
              onClick={() =>
                exportReportCsv(
                  `shbd-inventory-report-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['SKU', 'Product', 'StockQty', 'LowThreshold', 'RegularPrice'],
                  state.products.map((p) => [p.sku, p.nameEn, p.stockQty, p.lowStockThreshold, p.regularPrice])
                )
              }
              className="h-9 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Inventory CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3.5 rounded-xl bg-[#0A3622] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <AdminCard title="Category-Wise Sales Report" subtitle="Excludes cancelled/returned orders">
              {categorySales.length === 0 ? (
                <p className="text-xs text-slate-500">No completed sales data yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {categorySales.map((c) => (
                    <div key={c.name} className="py-2 flex justify-between">
                      <span className="font-bold text-slate-800">{c.name}</span>
                      <span className="tabular-nums font-extrabold text-[#0B5B2A]">
                        {c.units} units · {formatBDT(c.revenue, 'en')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>

            <AdminCard title="Payment Method Breakdown" subtitle="All recorded orders by payment type">
              {paymentReport.length === 0 ? (
                <p className="text-xs text-slate-500">No payment transactions yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {paymentReport.map(([name, info]) => (
                    <div key={name} className="py-2 flex justify-between">
                      <span className="font-bold text-slate-800">{name}</span>
                      <span className="tabular-nums font-extrabold text-[#0F766E]">
                        {info.count} orders · {formatBDT(info.total, 'en')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          <AdminCard title="Top Products Revenue Report">
            {metrics.bestSellingProducts.length === 0 ? (
              <p className="text-xs text-slate-500">No product sales recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F2F9F4] text-left">
                    <tr>
                      <th className="p-2.5 font-bold">Product</th>
                      <th className="p-2.5 font-bold">SKU</th>
                      <th className="p-2.5 text-right font-bold">Units Sold</th>
                      <th className="p-2.5 text-right font-bold">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metrics.bestSellingProducts.map((bp) => (
                      <tr key={bp.productId}>
                        <td className="p-2.5 font-bold text-slate-900">{bp.nameEn}</td>
                        <td className="p-2.5 font-mono-num text-slate-600">{bp.sku}</td>
                        <td className="p-2.5 text-right tabular-nums">{bp.unitsSold}</td>
                        <td className="p-2.5 text-right font-extrabold text-[#0B5B2A] tabular-nums">
                          {formatBDT(bp.revenue, 'en')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminCard>
        </div>
      )}

      {/* MEDIA LIBRARY */}
      {subTab === 'media' && (
        <AdminCard
          title={`Media Library (${mediaItems.length} Assets)`}
          subtitle="Upload via Cloudinary, copy URLs, and inspect where each asset is used"
          action={
            <label className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingMedia ? 'Uploading...' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploadingMedia}
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadMedia(f);
                }}
              />
            </label>
          }
        >
          <div className="mb-3 relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={mediaSearch}
              onChange={(e) => setMediaSearch(e.target.value)}
              placeholder="Search images by product, category, URL..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {mediaItems.map((item) => (
              <div
                key={item.url}
                className="rounded-xl border border-emerald-900/10 bg-[#F8FCF9] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-white overflow-hidden">
                  <SafeImage src={item.url} alt={item.usedIn[0] || 'Asset'} width={320} />
                </div>
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2 text-[11px]">
                  <div>
                    <p className="font-bold text-slate-800 truncate">{item.usedIn[0]}</p>
                    <p className="text-[10px] text-emerald-700 font-semibold">
                      Used in {item.usedIn.length} place(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(item.url);
                      if (ok) {
                        setCopiedUrl(item.url);
                        showToast('Image URL copied!', 'success');
                        setTimeout(() => setCopiedUrl(null), 1800);
                      }
                    }}
                    className="h-7 w-full rounded-lg bg-white border border-emerald-900/15 hover:border-[#15803D] font-bold text-[#0A3622] inline-flex items-center justify-center gap-1"
                  >
                    {copiedUrl === item.url ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedUrl === item.url ? 'Copied' : 'Copy URL'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </AdminCard>
      )}

      {/* BUSINESS SETTINGS & INTEGRATIONS */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveBusinessSettings} className="space-y-4">
          <AdminCard
            title="Business Identity, Logo & Contact Details"
            action={
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Settings
              </button>
            }
          >
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Brand Name (BN)</label>
                <input
                  type="text"
                  value={settingsDraft.brandNameBn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, brandNameBn: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Brand Name (EN)</label>
                <input
                  type="text"
                  value={settingsDraft.brandNameEn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, brandNameEn: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Support Phone</label>
                <input
                  type="text"
                  value={settingsDraft.supportPhone}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Support Email</label>
                <input
                  type="email"
                  value={settingsDraft.supportEmail}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Business Hours (BN)</label>
                <input
                  type="text"
                  value={settingsDraft.businessHoursBn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, businessHoursBn: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block font-bold mb-1">Business Address (BN)</label>
                <input
                  type="text"
                  value={settingsDraft.businessAddressBn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, businessAddressBn: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              {/* Logo Upload Row */}
              <div className="sm:col-span-2 lg:col-span-3 p-3.5 rounded-xl bg-[#F5FBF7] border border-emerald-200 flex flex-wrap items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 overflow-hidden shrink-0">
                  <img src={settingsDraft.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                </div>
                <input
                  type="text"
                  value={settingsDraft.logoUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value, faviconUrl: e.target.value })
                  }
                  className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-slate-300 bg-white font-mono-num"
                  placeholder="Logo URL"
                />
                <label className="h-9 px-3 rounded-xl bg-[#0A3622] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{logoUploading ? 'Uploading...' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleLogoUpload(f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSettingsDraft({
                      ...settingsDraft,
                      logoUrl: DEFAULT_BRAND_LOGO,
                      faviconUrl: DEFAULT_BRAND_LOGO,
                    })
                  }
                  className="h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                >
                  Default
                </button>
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Backend Integrations & Maintenance Mode">
            <div className="space-y-3 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Google Apps Script Web App URL</label>
                  <input
                    type="url"
                    value={settingsDraft.gasApiUrl}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, gasApiUrl: e.target.value })}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Google OAuth Client ID</label>
                  <input
                    type="text"
                    value={settingsDraft.googleClientId}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, googleClientId: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Cloudinary Cloud Name</label>
                  <input
                    type="text"
                    value={settingsDraft.cloudinaryCloudName}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, cloudinaryCloudName: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Cloudinary Upload Preset</label>
                  <input
                    type="text"
                    value={settingsDraft.cloudinaryUploadPreset}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, cloudinaryUploadPreset: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold text-rose-900">Storefront Maintenance Mode</p>
                  <p className="text-[11px] text-rose-700">
                    Temporarily replaces the customer storefront with your maintenance notice
                  </p>
                </div>
                <AdminToggle
                  checked={settingsDraft.maintenanceMode}
                  onChange={(v) => setSettingsDraft({ ...settingsDraft, maintenanceMode: v })}
                  ariaLabel="Toggle maintenance mode"
                />
              </div>
              {settingsDraft.maintenanceMode && (
                <input
                  type="text"
                  value={settingsDraft.maintenanceMessageBn}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, maintenanceMessageBn: e.target.value })
                  }
                  placeholder="Maintenance message (BN)"
                  className="w-full h-9 px-3 rounded-xl border border-rose-300"
                />
              )}
            </div>
          </AdminCard>
        </form>
      )}

      {/* SECURITY, RBAC & BACKUP */}
      {subTab === 'security' && (
        <div className="space-y-4">
          <AdminCard
            title="Admin Users & Role-Based Access Control (RBAC)"
            subtitle="Roles are enforced server-side in Google Apps Script as well as in the Admin UI"
          >
            {!canManageSecurity ? (
              <p className="text-xs text-amber-800 font-semibold">
                Only Owner / Super Admin accounts can modify administrator roles.
              </p>
            ) : (
              <div className="space-y-4 text-xs">
                <form onSubmit={handleAddAdminUser} className="grid sm:grid-cols-4 gap-2">
                  <input
                    type="email"
                    required
                    value={newAdmin.email}
                    onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                    placeholder="admin@gmail.com"
                    className="h-9 px-3 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    value={newAdmin.name}
                    onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                    placeholder="Full Name"
                    className="h-9 px-3 rounded-xl border border-slate-300"
                  />
                  <select
                    value={newAdmin.role}
                    onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value as AdminRole })}
                    className="h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {getRoleLabel(r, 'en')}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="h-9 rounded-xl bg-[#0A3622] text-white font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save Admin
                  </button>
                </form>

                <div className="divide-y divide-slate-100">
                  {state.adminUsers.map((u) => (
                    <div key={u.email} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">
                          {u.name} <span className="font-mono-num text-slate-500">({u.email})</span>
                        </p>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10.5px] font-bold">
                          {getRoleLabel(u.role, 'en')}
                        </span>
                      </div>
                      {u.email !== adminSession?.email && (
                        <button
                          type="button"
                          onClick={() => {
                            updateStoreState((prev) => ({
                              ...prev,
                              adminUsers: prev.adminUsers.filter((x) => x.email !== u.email),
                            }));
                            void syncAdminMutation('deleteAdminUser', { email: u.email });
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </AdminCard>

          <AdminCard
            tone="teal"
            title="Backup, Sync & Recovery"
            subtitle="Download complete JSON snapshots, sync to Google Sheets, or restore safely"
          >
            <div className="flex flex-wrap gap-2.5 text-xs">
              <button
                type="button"
                onClick={downloadBackupJson}
                className="h-9 px-3.5 rounded-xl bg-white border border-teal-300 text-[#0A3622] font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Download JSON Backup
              </button>
              <label className="h-9 px-3.5 rounded-xl bg-white border border-teal-300 text-[#0A3622] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Restore JSON Backup
                <input
                  type="file"
                  accept="application/json"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleRestoreFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void pushSnapshotToSheet()}
                className="h-9 px-3.5 rounded-xl bg-[#0F766E] text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <CloudUpload className="w-3.5 h-3.5" /> Push Snapshot to Google Sheet
              </button>
              <button
                type="button"
                onClick={() => void syncAdminMutation('triggerBackup', {}, { successToast: 'Google Drive backup created!' })}
                className="h-9 px-3.5 rounded-xl bg-[#0A3622] text-white font-bold inline-flex items-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" /> Trigger Drive Backup
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetStorefront(true)}
                className="h-9 px-3.5 rounded-xl border border-rose-300 text-rose-700 bg-white font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Storefront Config
              </button>
            </div>
          </AdminCard>

          <AdminCard title="Admin Activity Audit Logs" subtitle="Latest 25 recorded administrative mutations">
            {state.auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No audit entries recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs max-h-64 overflow-y-auto">
                {state.auditLogs.slice(0, 25).map((log) => (
                  <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-extrabold text-[#0B5B2A]">{log.action}</span>{' '}
                      <span className="text-slate-700">· {log.summary}</span>
                      <p className="text-[10.5px] text-slate-500">{log.actorEmail}</p>
                    </div>
                    <span className="font-mono-num text-[10.5px] text-slate-500">
                      {formatDateDhaka(log.createdAt, 'en')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      )}

      <AdminConfirmDialog
        open={confirmResetStorefront}
        title="Reset Storefront Configuration?"
        description="Resets Order Form, PDP, Filters, Product Card, Popular Categories & Appearance back to recommended defaults. Products and Orders will NOT be deleted."
        confirmLabel="Reset Config"
        danger
        onConfirm={() => {
          const nextSettings = {
            ...state.settings,
            storefrontConfig: structuredClone(DEFAULT_STOREFRONT_CONFIG),
          };
          updateStoreState((prev) => ({ ...prev, settings: nextSettings }));
          void syncAdminMutation('saveSettings', serializeSettingsForGas(nextSettings));
          setConfirmResetStorefront(false);
          showToast('Storefront configuration reset to defaults', 'success');
        }}
        onCancel={() => setConfirmResetStorefront(false)}
      />

      <AdminConfirmDialog
        open={Boolean(pendingRestoreSnapshot)}
        title="Restore Full Store Snapshot?"
        description="This will replace your current local state with the uploaded JSON backup file. Ensure you downloaded a backup first."
        confirmLabel="Restore Snapshot"
        danger
        onConfirm={() => {
          if (pendingRestoreSnapshot) {
            updateStoreState(() => pendingRestoreSnapshot);
            showToast('Backup snapshot restored! Click Push Snapshot to sync to Google Sheet.', 'success');
          }
          setPendingRestoreSnapshot(null);
        }}
        onCancel={() => setPendingRestoreSnapshot(null)}
      />
    </div>
  );
};
