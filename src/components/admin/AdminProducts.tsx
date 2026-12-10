import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Boxes,
  Check,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  FolderTree,
  Layers,
  Link2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { uploadImageToCloudinary } from '../../services/cloudinary';
import type {
  Category,
  CategoryColorKey,
  PackageSeedGuide,
  Product,
  ProductInfoTimelineRow,
} from '../../types/ecommerce';
import { build12StepRows } from '../../data/growingGuides/helpers';
import { formatBDT, formatDateDhaka } from '../../utils/formatters';
import { serializeCategoryForGas, serializeProductForGas } from '../../utils/gasMapper';
import { getEffectivePrice } from '../../utils/pricing';
import {
  buildCanonicalProductUrl,
  copyTextToClipboard,
  ensureUniqueProductSlug,
  mergePreviousSlugs,
  slugifyProductName,
} from '../../utils/productRouting';
import { CATEGORY_COLOR_PALETTE } from '../../utils/storefrontConfig';
import { SafeImage } from '../common/SafeImage';
import { AdminCard, AdminConfirmDialog, AdminToggle } from './AdminUiPrimitives';

type ProductsSubTab = 'products' | 'categories' | 'inventory';
type InfoTabKey = 'details' | 'growing' | 'package';

const COLOR_KEYS: CategoryColorKey[] = ['green', 'orange', 'pink', 'purple', 'teal', 'amber'];

export const AdminProducts: React.FC<{ initialTab?: ProductsSubTab }> = ({
  initialTab = 'products',
}) => {
  const { state, updateStoreState, syncAdminMutation, adminSession, showToast } = useStore();
  const [subTab, setSubTab] = useState<ProductsSubTab>(initialTab);

  // Products state
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [editing, setEditing] = useState<Product | null>(null);
  const [editingOriginalSlug, setEditingOriginalSlug] = useState<string>('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState<boolean>(false);
  const [activeTimelineTab, setActiveTimelineTab] = useState<InfoTabKey>('details');
  const [expandedPkgSeedId, setExpandedPkgSeedId] = useState<string | null>(null);
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Categories state
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Inventory state
  const [invFilter, setInvFilter] = useState<'all' | 'low' | 'out'>('all');
  const [adjustTarget, setAdjustTarget] = useState<{
    productId: string;
    delta: number;
    reason: 'Restock' | 'ManualAdjustment';
  }>({
    productId: state.products[0]?.id || '',
    delta: 10,
    reason: 'Restock',
  });

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (stockFilter === 'low' && !(p.stockQty > 0 && p.stockQty <= p.lowStockThreshold)) return false;
      if (stockFilter === 'out' && p.stockQty > 0) return false;
      if (q) {
        const hay = `${p.nameEn} ${p.nameBn} ${p.sku} ${p.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.products, search, catFilter, stockFilter]);

  const getProductPublicUrl = (slug: string) =>
    buildCanonicalProductUrl(
      slug,
      import.meta.env.VITE_SITE_URL,
      typeof window !== 'undefined' ? window.location.origin : ''
    );

  const handleCopyLink = async (productId: string, slug: string) => {
    const clean = slugifyProductName(slug);
    const url = getProductPublicUrl(clean);
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedProductId(productId);
      showToast(`Copied: ${url}`, 'success');
      setTimeout(() => setCopiedProductId((curr) => (curr === productId ? null : curr)), 2200);
    } else {
      showToast('Unable to copy link automatically', 'error');
    }
  };

  const openEditor = (prod: Product, isNew: boolean) => {
    setEditing(structuredClone(prod));
    setEditingOriginalSlug(isNew ? '' : prod.slug);
    setSlugManuallyEdited(!isNew);
    setActiveTimelineTab('details');
  };

  const blankProduct = (): Product => {
    const now = new Date().toISOString();
    return {
      id: `prod_${Date.now().toString(36)}`,
      sku: `SHBD-${Math.floor(100 + Math.random() * 900)}`,
      slug: `seed-${Date.now().toString(36)}`,
      nameBn: '',
      nameEn: '',
      categoryId: state.categories[0]?.id || 'cat_veg',
      regularPrice: 120,
      salePrice: null,
      stockQty: 25,
      reservedQty: 0,
      lowStockThreshold: 5,
      images: [state.categories[0]?.image || ''],
      descriptionBn: '',
      descriptionEn: '',
      freeDelivery: false,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      isSeasonal: false,
      isVisible: true,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
  };

  const handleDuplicateProduct = (p: Product) => {
    const now = new Date().toISOString();
    const copySlug = ensureUniqueProductSlug(`${p.slug}-copy`, state.products);
    const copy: Product = {
      ...structuredClone(p),
      id: `prod_${Date.now().toString(36)}`,
      sku: `${p.sku}-COPY`,
      slug: copySlug,
      nameEn: `${p.nameEn} (Copy)`,
      nameBn: `${p.nameBn} (কপি)`,
      previousSlugs: undefined,
      createdAt: now,
      updatedAt: now,
    };
    updateStoreState((prev) => ({ ...prev, products: [copy, ...prev.products] }));
    void syncAdminMutation('upsertProduct', serializeProductForGas(copy));
    showToast(`Duplicated "${p.nameEn}"`, 'success');
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.nameEn.trim() || !editing.sku.trim() || editing.regularPrice <= 0) {
      showToast('Name, SKU, and valid Regular Price are required', 'error');
      return;
    }
    const now = new Date().toISOString();
    const existingProduct = state.products.find((p) => p.id === editing.id);
    const rawDesiredSlug =
      editing.slug.trim() || slugifyProductName(editing.nameEn, editing.sku);
    const uniqueSlug = ensureUniqueProductSlug(rawDesiredSlug, state.products, editing.id);
    const previousSlugs = existingProduct
      ? mergePreviousSlugs(existingProduct.slug, uniqueSlug, editing.previousSlugs)
      : editing.previousSlugs?.length
        ? editing.previousSlugs.filter((s) => s !== uniqueSlug)
        : undefined;

    const saved: Product = {
      ...editing,
      slug: uniqueSlug,
      previousSlugs: previousSlugs && previousSlugs.length > 0 ? previousSlugs : undefined,
      updatedAt: now,
    };

    updateStoreState((prev) => {
      const exists = prev.products.some((p) => p.id === saved.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev.products],
        auditLogs: [
          {
            id: `aud_${Date.now().toString(36)}`,
            actorEmail: adminSession?.email || 'admin',
            action: exists ? 'PRODUCT_UPDATED' : 'PRODUCT_CREATED',
            entityType: 'Products',
            entityId: saved.sku,
            summary: saved.nameEn,
            createdAt: now,
          },
          ...prev.auditLogs,
        ],
      };
    });
    setEditing(null);
    setEditingOriginalSlug('');
    showToast('Product saved & synced!', 'success');
    void syncAdminMutation('upsertProduct', serializeProductForGas(saved));
  };

  const handleImageUpload = async (file: File) => {
    if (!editing) return;
    try {
      setUploadProgress(10);
      const res = await uploadImageToCloudinary({
        file,
        cloudName: state.settings.cloudinaryCloudName,
        uploadPreset: state.settings.cloudinaryUploadPreset,
        gasApiUrl: state.settings.gasApiUrl,
        idToken: adminSession?.idToken,
        onProgress: setUploadProgress,
      });
      setEditing({
        ...editing,
        images: [res.secureUrl, ...editing.images.filter(Boolean)],
        imagePublicIds: [res.publicId, ...(editing.imagePublicIds || [])],
      });
      showToast('Image uploaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadProgress(null);
    }
  };

  // Timeline Tab Row Helpers inside Product Editor
  const getTimelineRows = (tabKey: InfoTabKey): ProductInfoTimelineRow[] =>
    editing?.infoTabs?.[tabKey]?.rows || [];

  const updateTimelineTab = (
    tabKey: InfoTabKey,
    updater: (rows: ProductInfoTimelineRow[]) => ProductInfoTimelineRow[]
  ) => {
    if (!editing) return;
    const currentTab = editing.infoTabs?.[tabKey] || { rows: [] };
    const nextRows = updater(currentTab.rows || []).map((r, i) => ({ ...r, sortOrder: i + 1 }));
    setEditing({
      ...editing,
      infoTabs: {
        ...(editing.infoTabs || {}),
        [tabKey]: {
          ...currentTab,
          rows: nextRows,
        },
      },
    });
  };

  const getPackageSeedGuides = (): PackageSeedGuide[] =>
    editing?.infoTabs?.growing?.packageSeedGuides || [];

  const updatePackageSeedGuides = (
    updater: (guides: PackageSeedGuide[]) => PackageSeedGuide[]
  ) => {
    if (!editing) return;
    const currentGrowing = editing.infoTabs?.growing || {
      titleBn: 'চাষ পদ্ধতি',
      titleEn: 'Growing Guide',
      isVisible: true,
      rows: [],
    };
    const nextGuides = updater(currentGrowing.packageSeedGuides || []).map((g, idx) => ({
      ...g,
      sortOrder: idx + 1,
      rows: (g.rows || []).map((r, rIdx) => ({ ...r, sortOrder: rIdx + 1 })),
    }));
    setEditing({
      ...editing,
      infoTabs: {
        ...(editing.infoTabs || {}),
        growing: {
          ...currentGrowing,
          packageSeedGuides: nextGuides,
        },
      },
    });
  };

  const addBlankPackageSeedGuide = () => {
    const id = `pkg_seed_${Date.now().toString(36)}`;
    const blankRows = build12StepRows(id, {
      sowingTimeBn: '',
      soilPrepBn: '',
      seedPrepBn: '',
      sowingMethodBn: '',
      germinationBn: '',
      transplantSpacingBn: '',
      sunWaterBn: '',
      fertilizerBn: '',
      plantCareBn: '',
      pestDiseaseBn: '',
      harvestBn: '',
      rooftopPotBn: '',
    });
    updatePackageSeedGuides((guides) => [
      ...guides,
      {
        id,
        seedNameBn: `নতুন বীজ ${guides.length + 1}`,
        seedNameEn: `New Seed ${guides.length + 1}`,
        sortOrder: guides.length + 1,
        isVisible: true,
        rows: blankRows,
      },
    ]);
    setExpandedPkgSeedId(id);
  };

  const exportProductsCsv = () => {
    const headers = ['id', 'sku', 'slug', 'nameBn', 'nameEn', 'categoryId', 'regularPrice', 'salePrice', 'stockQty'];
    const rows = state.products.map((p) =>
      [
        p.id,
        p.sku,
        p.slug,
        `"${p.nameBn.replace(/"/g, '""')}"`,
        `"${p.nameEn.replace(/"/g, '""')}"`,
        p.categoryId,
        p.regularPrice,
        p.salePrice ?? '',
        p.stockQty,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shbd-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Category CRUD with Delete-Guard
  const blankCategory = (): Category => ({
    id: `cat_${Date.now().toString(36)}`,
    slug: '',
    nameBn: '',
    nameEn: '',
    descriptionBn: '',
    descriptionEn: '',
    image: state.categories[0]?.image || '',
    colorKey: 'green',
    isPopular: false,
    sortOrder: state.categories.length + 1,
    isVisible: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat || !editingCat.nameEn.trim()) return;
    const cleanSlug =
      editingCat.slug.trim() ||
      editingCat.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const saved: Category = {
      ...editingCat,
      slug: cleanSlug,
      nameBn: editingCat.nameBn.trim() || editingCat.nameEn.trim(),
      nameEn: editingCat.nameEn.trim(),
    };
    updateStoreState((prev) => {
      const exists = prev.categories.some((c) => c.id === saved.id);
      return {
        ...prev,
        categories: exists
          ? prev.categories.map((c) => (c.id === saved.id ? saved : c))
          : [...prev.categories, saved],
      };
    });
    void syncAdminMutation('upsertCategory', serializeCategoryForGas(saved));
    setEditingCat(null);
    showToast('Category saved!', 'success');
  };

  const handleDeleteCategory = (catId: string) => {
    const linkedCount = state.products.filter((p) => p.categoryId === catId && !p.isArchived).length;
    if (linkedCount > 0) {
      showToast(
        `Cannot delete category: ${linkedCount} active product(s) are assigned to it. Reassign them first.`,
        'error'
      );
      setConfirmDeleteCatId(null);
      return;
    }
    updateStoreState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== catId),
    }));
    void syncAdminMutation('deleteCategory', { id: catId });
    setConfirmDeleteCatId(null);
    showToast('Category deleted', 'info');
  };

  // Inventory stock adjustment
  const handleStockAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    const target = state.products.find((p) => p.id === adjustTarget.productId);
    if (!target || adjustTarget.delta === 0) return;
    const now = new Date().toISOString();
    const nextQty = Math.max(0, target.stockQty + adjustTarget.delta);
    const updatedProd: Product = { ...target, stockQty: nextQty, updatedAt: now };
    updateStoreState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === target.id ? updatedProd : p)),
      stockHistory: [
        {
          id: `inv_${Date.now().toString(36)}`,
          productId: target.id,
          productName: target.nameEn,
          sku: target.sku,
          delta: nextQty - target.stockQty,
          previousQty: target.stockQty,
          newQty: nextQty,
          reason: adjustTarget.delta > 0 ? 'Restock' : 'ManualAdjustment',
          actor: adminSession?.email || 'admin',
          createdAt: now,
        },
        ...prev.stockHistory,
      ],
    }));
    void syncAdminMutation('upsertProduct', serializeProductForGas(updatedProd));
    showToast(`Stock updated for ${target.nameEn}: ${nextQty}`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#0A3622]">
            Products, Categories &amp; Inventory
          </h1>
          <p className="text-xs text-slate-600">
            Manage catalog items, Timeline Tabs, Free Delivery flags, Categories &amp; real-time stock.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white border border-emerald-900/10 p-1 gap-1">
          {(
            [
              ['products', Package, `Products (${state.products.length})`],
              ['categories', FolderTree, `Categories (${state.categories.length})`],
              ['inventory', Boxes, 'Inventory'],
            ] as const
          ).map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                subTab === key
                  ? 'bg-[#0A3622] text-white'
                  : 'text-slate-600 hover:text-[#0A3622]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: PRODUCTS
         ===================================================================== */}
      {subTab === 'products' && (
        <>
          <div className="rounded-2xl bg-gradient-to-r from-[#ECFDF5] via-[#F7FCFA] to-[#FFFBEB] border border-emerald-200/80 p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-4 h-4 text-emerald-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product, SKU, slug..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-emerald-900/15 bg-white text-xs"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="h-9 px-2.5 rounded-xl border border-emerald-900/15 bg-white text-xs font-semibold"
              >
                <option value="all">All Categories</option>
                {state.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as 'all' | 'low' | 'out')}
                className="h-9 px-2.5 rounded-xl border border-emerald-900/15 bg-white text-xs font-semibold"
              >
                <option value="all">All Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportProductsCsv}
                className="h-9 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs font-bold text-[#0A3622] inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => openEditor(blankProduct(), true)}
                className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-emerald-900/10 p-3 flex gap-3 shadow-2xs"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden border border-emerald-900/10 shrink-0 bg-[#EEF7F1]">
                  <SafeImage src={p.images[0]} alt={p.nameEn} width={140} />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{p.nameEn}</p>
                      <p className="text-[11px] text-slate-500 truncate">{p.nameBn}</p>
                    </div>
                    <span className="text-xs font-extrabold text-[#0B5B2A] tabular-nums shrink-0">
                      {formatBDT(getEffectivePrice(p), 'en')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px]">
                    <span className="font-mono-num text-slate-500">{p.sku}</span>
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded ${
                        p.stockQty <= 0
                          ? 'bg-rose-100 text-rose-700'
                          : p.stockQty <= p.lowStockThreshold
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      Stock: {p.stockQty}
                    </span>
                    {p.freeDelivery && (
                      <span className="bg-teal-100 text-teal-800 font-bold px-1.5 py-0.5 rounded">
                        Free Del
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditor(p, false)}
                      className="h-7 px-2.5 rounded-lg bg-[#0A3622] text-white text-[11px] font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyLink(p.id, p.slug)}
                      className="h-7 px-2 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700"
                    >
                      {copiedProductId === p.id ? 'Copied' : 'Link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateProduct(p)}
                      className="h-7 px-2 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-emerald-900/10 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F2F9F4] border-b border-emerald-900/10 text-[#0A3622]">
                  <tr>
                    <th className="p-3 text-left font-extrabold">Product</th>
                    <th className="p-3 text-left font-extrabold">SKU</th>
                    <th className="p-3 text-right font-extrabold">Price</th>
                    <th className="p-3 text-right font-extrabold">Stock</th>
                    <th className="p-3 text-left font-extrabold">Status</th>
                    <th className="p-3 text-right font-extrabold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F7FCF9]">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-lg border border-emerald-900/10 overflow-hidden shrink-0">
                            <SafeImage src={p.images[0]} alt={p.nameEn} width={120} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[240px]">{p.nameEn}</p>
                            <p className="text-[11px] text-slate-500 truncate max-w-[240px]">{p.nameBn}</p>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10.5px] font-mono-num text-[#0B5B2A] truncate max-w-[200px]">
                                /product/{p.slug}
                              </span>
                              {p.freeDelivery && (
                                <span className="px-1.5 py-0.2 rounded bg-teal-100 text-teal-800 text-[9.5px] font-bold">
                                  Free Del
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 font-mono-num text-slate-600">{p.sku}</td>
                      <td className="p-3 text-right tabular-nums">
                        <span className="font-extrabold text-[#0A3622]">
                          {formatBDT(getEffectivePrice(p), 'en')}
                        </span>
                        {p.salePrice && (
                          <span className="block text-[11px] text-slate-400 line-through">
                            {formatBDT(p.regularPrice, 'en')}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-extrabold tabular-nums">
                        <span
                          className={
                            p.stockQty <= 0
                              ? 'text-rose-600'
                              : p.stockQty <= p.lowStockThreshold
                                ? 'text-amber-700'
                                : 'text-emerald-800'
                          }
                        >
                          {p.stockQty}
                        </span>
                      </td>
                      <td className="p-3">
                        <AdminToggle
                          checked={p.isVisible && !p.isArchived}
                          onChange={(v) => {
                            const updated = {
                              ...p,
                              isVisible: v,
                              isArchived: false,
                              updatedAt: new Date().toISOString(),
                            };
                            updateStoreState((prev) => ({
                              ...prev,
                              products: prev.products.map((x) => (x.id === p.id ? updated : x)),
                            }));
                            void syncAdminMutation('upsertProduct', serializeProductForGas(updated));
                          }}
                          ariaLabel={`Toggle publish ${p.nameEn}`}
                          showStateText={false}
                        />
                      </td>
                      <td className="p-3 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(p.id, p.slug)}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 align-middle ${
                            copiedProductId === p.id
                              ? 'border-[#15803D] bg-[#ECFDF3] text-[#15803D]'
                              : 'border-slate-200 text-slate-700 hover:border-[#15803D]'
                          }`}
                        >
                          {copiedProductId === p.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedProductId === p.id ? 'Copied' : 'Link'}</span>
                        </button>
                        <button
                          type="button"
                          title="Duplicate Product"
                          onClick={() => handleDuplicateProduct(p)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:border-teal-500 align-middle"
                        >
                          <Layers className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${p.nameEn}`}
                          onClick={() => openEditor(p, false)}
                          className="p-1.5 rounded-lg border border-slate-200 text-[#0A3622] hover:border-[#15803D] align-middle"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Archive ${p.nameEn}`}
                          onClick={() => {
                            const updated = {
                              ...p,
                              isArchived: !p.isArchived,
                              updatedAt: new Date().toISOString(),
                            };
                            updateStoreState((prev) => ({
                              ...prev,
                              products: prev.products.map((x) => (x.id === p.id ? updated : x)),
                            }));
                            void syncAdminMutation('upsertProduct', serializeProductForGas(updated));
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 text-amber-700 hover:border-amber-500 align-middle"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${p.nameEn}`}
                          onClick={() => setConfirmDeleteId(p.id)}
                          className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 align-middle"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          SUB-TAB 2: CATEGORIES (COLOR THEME + POPULAR + DELETE-GUARD)
         ===================================================================== */}
      {subTab === 'categories' && (
        <AdminCard
          title="Category Management"
          subtitle="Assign theme colors, control Popular Categories status, and protect categories linked to products"
          action={
            <button
              type="button"
              onClick={() => setEditingCat(blankCategory())}
              className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Category
            </button>
          }
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {state.categories
              .slice()
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((cat) => {
                const palette = CATEGORY_COLOR_PALETTE[cat.colorKey || 'green'];
                const count = state.products.filter((p) => p.categoryId === cat.id && !p.isArchived).length;
                return (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-emerald-900/10 bg-[#F8FCF9] overflow-hidden flex flex-col"
                  >
                    <div className={`h-2 w-full ${palette.barBg}`} />
                    <div className="p-3.5 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                        <SafeImage src={cat.image} alt={cat.nameEn} width={120} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold text-[#0A3622] truncate">{cat.nameBn}</p>
                        <p className="text-[11px] text-slate-600 truncate">{cat.nameEn}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold">
                            {count} products
                          </span>
                          {cat.isPopular && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Popular
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="px-3.5 py-2 border-t border-emerald-900/8 bg-white flex items-center justify-between">
                      <span className={`text-[10.5px] font-bold ${palette.text}`}>
                        Theme: {palette.labelEn}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingCat(structuredClone(cat))}
                          className="p-1.5 rounded-lg border border-slate-200 text-[#0A3622] hover:bg-emerald-50"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCatId(cat.id)}
                          className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </AdminCard>
      )}

      {/* =====================================================================
          SUB-TAB 3: INVENTORY MANAGEMENT
         ===================================================================== */}
      {subTab === 'inventory' && (
        <div className="space-y-4">
          <AdminCard title="Quick Stock Adjustment" subtitle="Log restocks or manual stock corrections">
            <form onSubmit={handleStockAdjustment} className="grid sm:grid-cols-4 gap-2.5 text-xs">
              <select
                value={adjustTarget.productId}
                onChange={(e) => setAdjustTarget({ ...adjustTarget, productId: e.target.value })}
                className="sm:col-span-2 h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameEn} ({p.sku}) — Current: {p.stockQty}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={adjustTarget.delta}
                onChange={(e) => setAdjustTarget({ ...adjustTarget, delta: Number(e.target.value) })}
                placeholder="+10 or -5"
                className="h-9 px-3 rounded-xl border border-slate-300 font-mono-num font-bold"
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white font-extrabold"
              >
                Apply Stock Change
              </button>
            </form>
          </AdminCard>

          <AdminCard
            title="Live Stock Levels"
            action={
              <div className="flex items-center gap-1.5 text-xs">
                {(['all', 'low', 'out'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setInvFilter(f)}
                    className={`px-2.5 py-1 rounded-lg font-bold capitalize ${
                      invFilter === f ? 'bg-[#0A3622] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            }
          >
            <div className="divide-y divide-slate-100 text-xs">
              {state.products
                .filter((p) => {
                  if (invFilter === 'low') return p.stockQty > 0 && p.stockQty <= p.lowStockThreshold;
                  if (invFilter === 'out') return p.stockQty <= 0;
                  return true;
                })
                .map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{p.nameEn}</p>
                      <p className="text-[11px] text-slate-500 font-mono-num">
                        {p.sku} · Low alert ≤ {p.lowStockThreshold}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg font-extrabold tabular-nums ${
                        p.stockQty <= 0
                          ? 'bg-rose-100 text-rose-700'
                          : p.stockQty <= p.lowStockThreshold
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {p.stockQty} in stock
                    </span>
                  </div>
                ))}
            </div>
          </AdminCard>

          {state.stockHistory.length > 0 && (
            <AdminCard title="Recent Stock History">
              <div className="divide-y divide-slate-100 text-xs max-h-56 overflow-y-auto">
                {state.stockHistory.slice(0, 20).map((log) => (
                  <div key={log.id} className="py-2 flex justify-between gap-2">
                    <div>
                      <span className="font-mono-num font-bold text-[#0A3622]">{log.sku}</span>{' '}
                      <span className={log.delta >= 0 ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'}>
                        ({log.delta >= 0 ? `+${log.delta}` : log.delta})
                      </span>{' '}
                      → Balance: <strong>{log.newQty}</strong> · {log.reason}
                    </div>
                    <span className="text-[10.5px] text-slate-500 font-mono-num">
                      {formatDateDhaka(log.createdAt, 'en')}
                    </span>
                  </div>
                ))}
              </div>
            </AdminCard>
          )}
        </div>
      )}

      {/* Confirmation Dialogs */}
      <AdminConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete Product Permanently?"
        description="Consider archiving instead so historical orders remain intact. Permanently delete this product?"
        confirmLabel="Confirm Delete"
        danger
        onConfirm={() => {
          if (confirmDeleteId) {
            updateStoreState((prev) => ({
              ...prev,
              products: prev.products.filter((p) => p.id !== confirmDeleteId),
            }));
            void syncAdminMutation('deleteProduct', { id: confirmDeleteId });
            showToast('Product deleted', 'info');
          }
          setConfirmDeleteId(null);
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />

      <AdminConfirmDialog
        open={Boolean(confirmDeleteCatId)}
        title="Delete Category?"
        description="Categories with linked products are automatically protected. Proceed with deletion check?"
        confirmLabel="Delete Category"
        danger
        onConfirm={() => {
          if (confirmDeleteCatId) handleDeleteCategory(confirmDeleteCatId);
        }}
        onCancel={() => setConfirmDeleteCatId(null)}
      />

      {/* Category Editor Modal */}
      {editingCat && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCategory}
            className="bg-white rounded-2xl border border-emerald-900/15 w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h2 className="text-base font-extrabold text-[#0A3622]">Category Editor</h2>
              <button type="button" onClick={() => setEditingCat(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold mb-1">Name (BN) *</label>
                <input
                  type="text"
                  required
                  value={editingCat.nameBn}
                  onChange={(e) => setEditingCat({ ...editingCat, nameBn: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Name (EN) *</label>
                <input
                  type="text"
                  required
                  value={editingCat.nameEn}
                  onChange={(e) => setEditingCat({ ...editingCat, nameEn: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Slug</label>
                <input
                  type="text"
                  value={editingCat.slug}
                  onChange={(e) => setEditingCat({ ...editingCat, slug: e.target.value })}
                  placeholder="auto-generated"
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Card Theme Color</label>
                <select
                  value={editingCat.colorKey || 'green'}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, colorKey: e.target.value as CategoryColorKey })
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {COLOR_KEYS.map((ck) => (
                    <option key={ck} value={ck}>
                      {CATEGORY_COLOR_PALETTE[ck].labelEn} ({CATEGORY_COLOR_PALETTE[ck].labelBn})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Image URL</label>
                <input
                  type="text"
                  value={editingCat.image}
                  onChange={(e) => setEditingCat({ ...editingCat, image: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 font-mono-num"
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={Boolean(editingCat.isPopular)}
                    onChange={(e) => setEditingCat({ ...editingCat, isPopular: e.target.checked })}
                  />
                  <span>Mark as Popular Category</span>
                </label>
                <label className="inline-flex items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={editingCat.isVisible}
                    onChange={(e) => setEditingCat({ ...editingCat, isVisible: e.target.checked })}
                  />
                  <span>Visible</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditingCat(null)}
                className="h-9 px-4 rounded-xl border border-slate-300 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white font-extrabold"
              >
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product Editor Modal (Includes Free Delivery & Vertical Timeline Tabs Editor) */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-2.5 sm:p-6">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-2xl border border-emerald-900/15 w-full max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <h2 className="text-base font-extrabold text-[#0A3622]">Product Editor</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Name (Bengali) *</label>
                <input
                  type="text"
                  required
                  value={editing.nameBn}
                  onChange={(e) => setEditing({ ...editing, nameBn: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Name (English) *</label>
                <input
                  type="text"
                  required
                  value={editing.nameEn}
                  onChange={(e) => {
                    const nextNameEn = e.target.value;
                    if (!slugManuallyEdited && !editingOriginalSlug) {
                      const nextSlug = ensureUniqueProductSlug(
                        slugifyProductName(nextNameEn, editing.sku),
                        state.products,
                        editing.id
                      );
                      setEditing({ ...editing, nameEn: nextNameEn, slug: nextSlug });
                    } else {
                      setEditing({ ...editing, nameEn: nextNameEn });
                    }
                  }}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>

              {/* Permanent SEO Product URL Slug */}
              <div className="sm:col-span-2 p-3 rounded-xl border border-emerald-900/15 bg-[#F4FAF6] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-[#084C24] inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Permanent Product URL Slug</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const autoSlug = ensureUniqueProductSlug(
                          slugifyProductName(editing.nameEn || editing.nameBn, editing.sku),
                          state.products,
                          editing.id
                        );
                        setSlugManuallyEdited(true);
                        setEditing({ ...editing, slug: autoSlug });
                      }}
                      className="h-7 px-2 rounded-lg border border-emerald-900/20 bg-white text-[#0B5B2A] text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Auto
                    </button>
                    <a
                      href={`/product/${slugifyProductName(editing.slug || 'product')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 px-2 rounded-lg bg-[#0A3622] text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <span>Preview</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden">
                  <span className="px-2.5 text-[11px] text-slate-500 bg-slate-50 border-r border-slate-200 h-9 inline-flex items-center font-mono-num shrink-0">
                    /product/
                  </span>
                  <input
                    type="text"
                    required
                    value={editing.slug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      setEditing({
                        ...editing,
                        slug: e.target.value
                          .toLowerCase()
                          .replace(/\s+/g, '-')
                          .replace(/[^a-z0-9-]/g, ''),
                      });
                    }}
                    className="flex-1 h-9 px-2.5 text-xs font-mono-num focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Category *</label>
                <select
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameBn} ({c.nameEn})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Regular Price (BDT) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editing.regularPrice}
                  onChange={(e) => setEditing({ ...editing, regularPrice: Number(e.target.value) })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Sale Price (Optional)</label>
                <input
                  type="number"
                  min={0}
                  value={editing.salePrice ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      salePrice: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Stock Qty</label>
                <input
                  type="number"
                  min={0}
                  value={editing.stockQty}
                  onChange={(e) => setEditing({ ...editing, stockQty: Number(e.target.value) })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex items-end">
                <label className="w-full h-9 px-3 rounded-xl border border-teal-200 bg-[#F0FDFA] flex items-center justify-between font-bold text-[#0F766E] cursor-pointer">
                  <span>Product Free Delivery</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editing.freeDelivery)}
                    onChange={(e) => setEditing({ ...editing, freeDelivery: e.target.checked })}
                  />
                </label>
              </div>

              {/* Gallery Upload */}
              <div className="sm:col-span-2 space-y-2">
                <label className="block font-bold">Product Images (Cloudinary / URLs)</label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="h-9 px-3 rounded-xl border border-emerald-300 bg-[#ECFDF5] text-[#0A3622] inline-flex items-center gap-1.5 cursor-pointer font-bold">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadProgress !== null ? `Uploading ${uploadProgress}%` : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImageUpload(f);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={editing.images[0] || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        images: [e.target.value, ...editing.images.slice(1)],
                      })
                    }
                    placeholder="Primary Image URL"
                    className="flex-1 h-9 px-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {/* Package Options Builder with Per-Package Free Delivery */}
              <div className="sm:col-span-2 p-3 rounded-xl border border-emerald-900/10 bg-[#F8FAF9] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-[#0A3622]">Package Options (প্যাকেজ অপশন)</p>
                    <p className="text-[11px] text-slate-500">
                      Multi-pack options with individual pricing &amp; per-package free delivery flag.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (editing.packages || []).length + 1;
                      setEditing({
                        ...editing,
                        packages: [
                          ...(editing.packages || []),
                          {
                            id: `pkg_${Date.now().toString(36)}_${nextIdx}`,
                            labelBn: `${nextIdx === 1 ? '১' : nextIdx === 2 ? '৩' : '৫'} প্যাকেট`,
                            labelEn: `${nextIdx === 1 ? 1 : nextIdx === 2 ? 3 : 5} Pack`,
                            packCount: nextIdx === 1 ? 1 : nextIdx === 2 ? 3 : 5,
                            price: editing.salePrice || editing.regularPrice || 100,
                            regularPrice: editing.regularPrice || null,
                            freeDelivery: false,
                          },
                        ],
                      });
                    }}
                    className="h-8 px-2.5 rounded-lg bg-[#0A3622] text-white font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Package
                  </button>
                </div>

                {(editing.packages || []).map((pkg, idx) => (
                  <div
                    key={pkg.id}
                    className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center bg-white p-2 rounded-xl border border-slate-200"
                  >
                    <input
                      type="text"
                      value={pkg.labelBn}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          packages: (editing.packages || []).map((x, i) =>
                            i === idx ? { ...x, labelBn: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Label BN"
                      className="sm:col-span-3 h-8 px-2 rounded-lg border border-slate-300"
                    />
                    <input
                      type="number"
                      min={1}
                      value={pkg.packCount}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          packages: (editing.packages || []).map((x, i) =>
                            i === idx ? { ...x, packCount: Math.max(1, Number(e.target.value)) } : x
                          ),
                        })
                      }
                      title="Pack Count"
                      className="sm:col-span-2 h-8 px-2 rounded-lg border border-slate-300"
                    />
                    <input
                      type="number"
                      min={1}
                      value={pkg.price}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          packages: (editing.packages || []).map((x, i) =>
                            i === idx ? { ...x, price: Number(e.target.value) } : x
                          ),
                        })
                      }
                      title="Package Price"
                      className="sm:col-span-3 h-8 px-2 rounded-lg border border-slate-300"
                    />
                    <label className="sm:col-span-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F766E]">
                      <input
                        type="checkbox"
                        checked={Boolean(pkg.freeDelivery)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            packages: (editing.packages || []).map((x, i) =>
                              i === idx ? { ...x, freeDelivery: e.target.checked } : x
                            ),
                          })
                        }
                      />
                      <span>Free Del</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          packages: (editing.packages || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="sm:col-span-1 h-8 rounded-lg border border-rose-200 text-rose-600 flex items-center justify-center hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* 04. PRODUCT INFORMATION TABS VERTICAL TIMELINE EDITOR */}
              <div className="sm:col-span-2 p-3.5 rounded-2xl border border-emerald-200 bg-[#ECFDF5]/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-[#0A3622]">
                      Product Information Tabs Timeline Editor (১, ২, ৩, ৪)
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Author custom numbered timeline steps for each tab. Leave empty to auto-build from structured product fields.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg bg-white border border-emerald-200 p-0.5 gap-0.5">
                    {(
                      [
                        ['details', 'বিস্তারিত'],
                        ['growing', 'চাষ পদ্ধতি'],
                        ['package', 'প্যাকেজ তথ্য'],
                      ] as [InfoTabKey, string][]
                    ).map(([tk, label]) => (
                      <button
                        key={tk}
                        type="button"
                        onClick={() => setActiveTimelineTab(tk)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                          activeTimelineTab === tk
                            ? 'bg-[#15803D] text-white'
                            : 'text-slate-600 hover:text-[#0A3622]'
                        }`}
                      >
                        {label} ({getTimelineRows(tk).length})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {getTimelineRows(activeTimelineTab).map((row, idx, arr) => (
                    <div
                      key={row.id}
                      className="p-2.5 rounded-xl bg-white border border-emerald-200/80 grid sm:grid-cols-12 gap-2 items-start"
                    >
                      <div className="sm:col-span-4 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-[#15803D] text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={row.titleBn}
                            onChange={(e) =>
                              updateTimelineTab(activeTimelineTab, (rows) =>
                                rows.map((r) =>
                                  r.id === row.id
                                    ? { ...r, titleBn: e.target.value, titleEn: r.titleEn || e.target.value }
                                    : r
                                )
                              )
                            }
                            placeholder={`Step ${idx + 1} Title (BN)`}
                            className="w-full h-8 px-2 rounded-lg border border-slate-300 font-bold"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-6">
                        <textarea
                          rows={2}
                          value={row.descriptionBn}
                          onChange={(e) =>
                            updateTimelineTab(activeTimelineTab, (rows) =>
                              rows.map((r) =>
                                r.id === row.id
                                  ? { ...r, descriptionBn: e.target.value, descriptionEn: r.descriptionEn || e.target.value }
                                  : r
                              )
                            )
                          }
                          placeholder="Step description (BN)"
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs leading-relaxed"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label={`Move step ${idx + 1} up`}
                          disabled={idx === 0}
                          onClick={() =>
                            updateTimelineTab(activeTimelineTab, (rows) => {
                              const copy = [...rows];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              return copy;
                            })
                          }
                          className="p-1.5 rounded border border-slate-200 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move step ${idx + 1} down`}
                          disabled={idx === arr.length - 1}
                          onClick={() =>
                            updateTimelineTab(activeTimelineTab, (rows) => {
                              const copy = [...rows];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              return copy;
                            })
                          }
                          className="p-1.5 rounded border border-slate-200 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete step ${idx + 1}`}
                          onClick={() =>
                            updateTimelineTab(activeTimelineTab, (rows) =>
                              rows.filter((r) => r.id !== row.id)
                            )
                          }
                          className="p-1.5 rounded border border-rose-200 text-rose-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateTimelineTab(activeTimelineTab, (rows) => [
                        ...rows,
                        {
                          id: `step_${Date.now().toString(36)}`,
                          titleBn: '',
                          titleEn: '',
                          descriptionBn: '',
                          descriptionEn: '',
                          sortOrder: rows.length + 1,
                          isVisible: true,
                        },
                      ])
                    }
                    className="h-8 px-3 rounded-lg bg-[#15803D] text-white font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Numbered Step
                  </button>
                </div>

                {/* Package Per-Seed Separate Cultivation Guides Editor */}
                {activeTimelineTab === 'growing' && (
                  <div className="pt-3 mt-3 border-t border-emerald-200/80 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-[#0A3622] text-xs">
                          Seed Package Individual Cultivation Guides ({getPackageSeedGuides().length})
                        </p>
                        <p className="text-[11px] text-slate-600">
                          বীজ প্যাকেজের প্রতিটি বীজের জন্য আলাদা ১২-পয়েন্ট চাষ পদ্ধতি যোগ, সম্পাদনা, মুছে ফেলা বা ক্রম পরিবর্তন করুন।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addBlankPackageSeedGuide}
                        className="h-8 px-3 rounded-lg bg-[#0B4F27] text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Seed Guide
                      </button>
                    </div>

                    {getPackageSeedGuides().length > 0 && (
                      <div className="space-y-2">
                        {getPackageSeedGuides().map((guide, gIdx, gArr) => {
                          const isOpen = expandedPkgSeedId === guide.id;
                          return (
                            <div
                              key={guide.id}
                              className="rounded-xl bg-white border border-emerald-200 overflow-hidden"
                            >
                              <div className="p-2.5 flex flex-wrap items-center gap-2 bg-emerald-50/50">
                                <span className="w-5 h-5 rounded-full bg-[#0B4F27] text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0">
                                  {gIdx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={guide.seedNameBn}
                                  onChange={(e) =>
                                    updatePackageSeedGuides((guides) =>
                                      guides.map((g) =>
                                        g.id === guide.id ? { ...g, seedNameBn: e.target.value } : g
                                      )
                                    )
                                  }
                                  placeholder="বীজের নাম (বাংলা)"
                                  className="h-8 px-2 rounded-lg border border-slate-300 font-bold text-xs flex-1 min-w-[120px]"
                                />
                                <input
                                  type="text"
                                  value={guide.seedNameEn}
                                  onChange={(e) =>
                                    updatePackageSeedGuides((guides) =>
                                      guides.map((g) =>
                                        g.id === guide.id ? { ...g, seedNameEn: e.target.value } : g
                                      )
                                    )
                                  }
                                  placeholder="Seed Name (EN)"
                                  className="h-8 px-2 rounded-lg border border-slate-300 text-xs flex-1 min-w-[120px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => setExpandedPkgSeedId(isOpen ? null : guide.id)}
                                  className="h-8 px-2.5 rounded-lg border border-emerald-300 bg-white text-[#0B4F27] text-[11px] font-bold"
                                >
                                  {isOpen ? 'Hide Steps' : `Edit Steps (${guide.rows.length})`}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move seed guide ${gIdx + 1} up`}
                                  disabled={gIdx === 0}
                                  onClick={() =>
                                    updatePackageSeedGuides((guides) => {
                                      const copy = [...guides];
                                      [copy[gIdx - 1], copy[gIdx]] = [copy[gIdx], copy[gIdx - 1]];
                                      return copy;
                                    })
                                  }
                                  className="p-1.5 rounded border border-slate-200 bg-white disabled:opacity-30"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move seed guide ${gIdx + 1} down`}
                                  disabled={gIdx === gArr.length - 1}
                                  onClick={() =>
                                    updatePackageSeedGuides((guides) => {
                                      const copy = [...guides];
                                      [copy[gIdx + 1], copy[gIdx]] = [copy[gIdx], copy[gIdx + 1]];
                                      return copy;
                                    })
                                  }
                                  className="p-1.5 rounded border border-slate-200 bg-white disabled:opacity-30"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete seed guide ${guide.seedNameBn || gIdx + 1}`}
                                  onClick={() =>
                                    updatePackageSeedGuides((guides) =>
                                      guides.filter((g) => g.id !== guide.id)
                                    )
                                  }
                                  className="p-1.5 rounded border border-rose-200 bg-white text-rose-600"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>

                              {isOpen && (
                                <div className="p-2.5 space-y-2 border-t border-emerald-100">
                                  {guide.rows.map((sRow, rIdx, rArr) => (
                                    <div
                                      key={sRow.id}
                                      className="p-2 rounded-lg bg-slate-50 border border-slate-200 grid sm:grid-cols-12 gap-2 items-start"
                                    >
                                      <div className="sm:col-span-4 flex items-center gap-1.5">
                                        <span className="w-5 h-5 rounded-full bg-[#15803D] text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                                          {rIdx + 1}
                                        </span>
                                        <input
                                          type="text"
                                          value={sRow.titleBn}
                                          onChange={(e) =>
                                            updatePackageSeedGuides((guides) =>
                                              guides.map((g) =>
                                                g.id !== guide.id
                                                  ? g
                                                  : {
                                                      ...g,
                                                      rows: g.rows.map((r) =>
                                                        r.id === sRow.id
                                                          ? { ...r, titleBn: e.target.value, titleEn: r.titleEn || e.target.value }
                                                          : r
                                                      ),
                                                    }
                                              )
                                            )
                                          }
                                          placeholder={`Step ${rIdx + 1} Title (BN)`}
                                          className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-bold text-xs"
                                        />
                                      </div>
                                      <div className="sm:col-span-6">
                                        <textarea
                                          rows={2}
                                          value={sRow.descriptionBn}
                                          onChange={(e) =>
                                            updatePackageSeedGuides((guides) =>
                                              guides.map((g) =>
                                                g.id !== guide.id
                                                  ? g
                                                  : {
                                                      ...g,
                                                      rows: g.rows.map((r) =>
                                                        r.id === sRow.id
                                                          ? { ...r, descriptionBn: e.target.value, descriptionEn: r.descriptionEn || e.target.value }
                                                          : r
                                                      ),
                                                    }
                                              )
                                            )
                                          }
                                          placeholder="Step description (BN)"
                                          className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs leading-relaxed"
                                        />
                                      </div>
                                      <div className="sm:col-span-2 flex items-center justify-end gap-1">
                                        <button
                                          type="button"
                                          aria-label={`Move seed step ${rIdx + 1} up`}
                                          disabled={rIdx === 0}
                                          onClick={() =>
                                            updatePackageSeedGuides((guides) =>
                                              guides.map((g) => {
                                                if (g.id !== guide.id) return g;
                                                const copy = [...g.rows];
                                                [copy[rIdx - 1], copy[rIdx]] = [copy[rIdx], copy[rIdx - 1]];
                                                return { ...g, rows: copy };
                                              })
                                            )
                                          }
                                          className="p-1.5 rounded border border-slate-200 bg-white disabled:opacity-30"
                                        >
                                          <ArrowUp className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={`Move seed step ${rIdx + 1} down`}
                                          disabled={rIdx === rArr.length - 1}
                                          onClick={() =>
                                            updatePackageSeedGuides((guides) =>
                                              guides.map((g) => {
                                                if (g.id !== guide.id) return g;
                                                const copy = [...g.rows];
                                                [copy[rIdx + 1], copy[rIdx]] = [copy[rIdx], copy[rIdx + 1]];
                                                return { ...g, rows: copy };
                                              })
                                            )
                                          }
                                          className="p-1.5 rounded border border-slate-200 bg-white disabled:opacity-30"
                                        >
                                          <ArrowDown className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={`Delete seed step ${rIdx + 1}`}
                                          onClick={() =>
                                            updatePackageSeedGuides((guides) =>
                                              guides.map((g) =>
                                                g.id !== guide.id
                                                  ? g
                                                  : { ...g, rows: g.rows.filter((r) => r.id !== sRow.id) }
                                              )
                                            )
                                          }
                                          className="p-1.5 rounded border border-rose-200 bg-white text-rose-600"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePackageSeedGuides((guides) =>
                                        guides.map((g) =>
                                          g.id !== guide.id
                                            ? g
                                            : {
                                                ...g,
                                                rows: [
                                                  ...g.rows,
                                                  {
                                                    id: `${guide.id}_step_${Date.now().toString(36)}`,
                                                    titleBn: '',
                                                    titleEn: '',
                                                    descriptionBn: '',
                                                    descriptionEn: '',
                                                    sortOrder: g.rows.length + 1,
                                                    isVisible: true,
                                                  },
                                                ],
                                              }
                                        )
                                      )
                                    }
                                    className="h-7 px-2.5 rounded-lg bg-[#15803D] text-white text-[11px] font-bold inline-flex items-center gap-1"
                                  >
                                    <Plus className="w-3 h-3" /> Add Step for {guide.seedNameBn || 'Seed'}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Description (Bengali)</label>
                <textarea
                  rows={2}
                  value={editing.descriptionBn}
                  onChange={(e) => setEditing({ ...editing, descriptionBn: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Growing Instructions (Bengali)</label>
                <textarea
                  rows={2}
                  value={editing.growingInstructionsBn || ''}
                  onChange={(e) => setEditing({ ...editing, growingInstructionsBn: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">SEO Title</label>
                <input
                  type="text"
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">SEO Description</label>
                <input
                  type="text"
                  value={editing.seoDescription || ''}
                  onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                {[
                  ['isVisible', 'Published'],
                  ['isFeatured', 'Featured'],
                  ['isBestSeller', 'Best Seller'],
                  ['isNewArrival', 'New Arrival'],
                  ['isSeasonal', 'Seasonal'],
                ].map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={Boolean(editing[key as keyof Product])}
                      onChange={(e) => setEditing({ ...editing, [key]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 px-4 rounded-xl border border-slate-300 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white font-extrabold"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
