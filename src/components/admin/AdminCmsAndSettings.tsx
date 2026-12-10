import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  MessageSquare,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Banner, Customer, FAQItem, GardeningGuide } from '../../types/ecommerce';
import { isHeroBannerEnabled, toggleHeroBannerSection } from '../../utils/cms';
import { formatBDT } from '../../utils/formatters';
import { isWithinSchedule } from '../../utils/storefrontConfig';
import { AdminCard, AdminToggle } from './AdminUiPrimitives';

type CmsSubTab = 'sections' | 'banners' | 'content' | 'reviews' | 'customers';

export const AdminCmsAndSettings: React.FC = () => {
  const { state, updateStoreState, syncAdminMutation, showToast } = useStore();
  const [subTab, setSubTab] = useState<CmsSubTab>('sections');

  // Content forms
  const [newFaq, setNewFaq] = useState({ questionBn: '', questionEn: '', answerBn: '', answerEn: '' });
  const [newGuide, setNewGuide] = useState({ titleBn: '', summaryBn: '', contentBn: '', season: 'সারা বছর' });
  const [newBanner, setNewBanner] = useState({
    titleBn: '',
    subtitleBn: '',
    image: '',
    mobileImage: '',
    ctaLink: '/catalog',
    placement: 'hero' as Banner['placement'],
    startDate: '',
    endDate: '',
  });

  // Review reply drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Customer search
  const [customerSearch, setCustomerSearch] = useState('');

  const heroBannerEnabled = isHeroBannerEnabled(state.homepageSections);

  const handleToggleHeroBanner = (nextEnabled: boolean) => {
    const { updatedSection } = toggleHeroBannerSection(state.homepageSections, nextEnabled);
    updateStoreState((prev) => ({
      ...prev,
      homepageSections: toggleHeroBannerSection(prev.homepageSections, nextEnabled).sections,
    }));
    showToast(nextEnabled ? 'Hero Banner turned ON' : 'Hero Banner turned OFF', 'success');
    void syncAdminMutation('upsertSection', updatedSection as unknown as Record<string, unknown>);
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const sorted = [...state.homepageSections].sort((a, b) => a.sortOrder - b.sortOrder);
    const target = index + dir;
    if (target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    const reindexed = sorted.map((s, idx) => ({ ...s, sortOrder: idx + 1 }));
    updateStoreState((prev) => ({ ...prev, homepageSections: reindexed }));
    reindexed.forEach((sec) => {
      void syncAdminMutation('upsertSection', sec as unknown as Record<string, unknown>, { silent: true });
    });
  };

  const handleAddBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBanner.titleBn.trim() || !newBanner.image.trim()) return;
    const now = new Date().toISOString();
    const banner: Banner = {
      id: `ban_${Date.now().toString(36)}`,
      titleBn: newBanner.titleBn.trim(),
      titleEn: newBanner.titleBn.trim(),
      subtitleBn: newBanner.subtitleBn.trim(),
      subtitleEn: newBanner.subtitleBn.trim(),
      image: newBanner.image.trim(),
      mobileImage: newBanner.mobileImage.trim() || undefined,
      ctaTextBn: 'অফার দেখুন',
      ctaTextEn: 'Explore Offer',
      ctaLink: newBanner.ctaLink.trim() || '/catalog',
      placement: newBanner.placement,
      startDate: newBanner.startDate || undefined,
      endDate: newBanner.endDate || undefined,
      sortOrder: state.banners.length + 1,
      isVisible: true,
      createdAt: now,
      updatedAt: now,
    };
    updateStoreState((prev) => ({ ...prev, banners: [banner, ...prev.banners] }));
    void syncAdminMutation('upsertBanner', banner as unknown as Record<string, unknown>);
    setNewBanner({
      titleBn: '',
      subtitleBn: '',
      image: '',
      mobileImage: '',
      ctaLink: '/catalog',
      placement: 'hero',
      startDate: '',
      endDate: '',
    });
    showToast('Banner added!', 'success');
  };

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaq.questionBn.trim()) return;
    const item: FAQItem = {
      id: `faq_${Date.now().toString(36)}`,
      questionBn: newFaq.questionBn,
      questionEn: newFaq.questionEn || newFaq.questionBn,
      answerBn: newFaq.answerBn,
      answerEn: newFaq.answerEn || newFaq.answerBn,
      sortOrder: state.faqs.length + 1,
      isVisible: true,
    };
    updateStoreState((prev) => ({ ...prev, faqs: [...prev.faqs, item] }));
    setNewFaq({ questionBn: '', questionEn: '', answerBn: '', answerEn: '' });
    showToast('FAQ added', 'success');
    void syncAdminMutation('upsertFaq', item as unknown as Record<string, unknown>);
  };

  const handleAddGuide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuide.titleBn.trim()) return;
    const guide: GardeningGuide = {
      id: `guide_${Date.now().toString(36)}`,
      slug: `guide-${Date.now().toString(36)}`,
      titleBn: newGuide.titleBn.trim(),
      titleEn: newGuide.titleBn.trim(),
      summaryBn: newGuide.summaryBn.trim(),
      summaryEn: newGuide.summaryBn.trim(),
      contentBn: newGuide.contentBn.trim(),
      contentEn: newGuide.contentBn.trim(),
      readTimeMinutes: 3,
      seasonBn: newGuide.season,
      seasonEn: newGuide.season,
    };
    updateStoreState((prev) => ({ ...prev, guides: [guide, ...prev.guides] }));
    setNewGuide({ titleBn: '', summaryBn: '', contentBn: '', season: 'সারা বছর' });
    showToast('Growing guide published', 'success');
  };

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return state.customers.filter(
      (c) => !q || `${c.name} ${c.phone} ${c.email || ''} ${c.notes || ''}`.toLowerCase().includes(q)
    );
  }, [state.customers, customerSearch]);

  const updateCustomer = (c: Customer, patch: Partial<Customer>) => {
    const updated = { ...c, ...patch };
    updateStoreState((prev) => ({
      ...prev,
      customers: prev.customers.map((x) => (x.id === c.id ? updated : x)),
    }));
    void syncAdminMutation('upsertCustomer', updated as unknown as Record<string, unknown>, { silent: true });
  };

  const exportCustomersCsv = () => {
    const headers = ['Name', 'Phone', 'Email', 'Status', 'TotalOrders', 'TotalSpent', 'Notes'];
    const rows = filteredCustomers.map((c) =>
      [
        `"${c.name.replace(/"/g, '""')}"`,
        c.phone,
        c.email || '',
        c.status || 'Active',
        c.totalOrders,
        c.totalSpent,
        `"${(c.notes || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shbd-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg sm:text-xl font-extrabold text-[#0A3622]">
          Website CMS, Banners, Content, Reviews &amp; Customers
        </h1>
        <p className="text-xs text-slate-600">
          Manage homepage sections, scheduled banners, policies, FAQs, verified reviews &amp; customer CRM.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['sections', LayoutTemplate, 'Homepage Sections'],
            ['banners', ImageIcon, 'Banners & Sliders'],
            ['content', FileText, 'Policies, FAQs & Guides'],
            ['reviews', Star, `Reviews (${state.reviews.length})`],
            ['customers', Users, `Customers (${state.customers.length})`],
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

      {/* HOMEPAGE SECTIONS */}
      {subTab === 'sections' && (
        <div className="space-y-4">
          <AdminCard
            tone="mint"
            title="Hero Banner Panel (হিরো ব্যানার)"
            subtitle="Turn the homepage hero slider ON or OFF with one tap"
            action={
              <AdminToggle
                checked={heroBannerEnabled}
                onChange={handleToggleHeroBanner}
                ariaLabel="Toggle Hero Banner"
                testId="cms-hero-banner-toggle"
              />
            }
          >
            <p className="text-xs text-slate-600">
              Active hero slides: <strong>{state.banners.filter((b) => b.placement === 'hero' && b.isVisible).length}</strong>
            </p>
          </AdminCard>

          <AdminCard title="Homepage Section Ordering, Titles & Limits">
            <div className="divide-y divide-slate-100 text-xs">
              {state.homepageSections
                .slice()
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((sec, idx) => (
                  <div key={sec.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex-1 min-w-[200px] grid sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={sec.titleBn}
                        onChange={(e) => {
                          const updated = { ...sec, titleBn: e.target.value };
                          updateStoreState((prev) => ({
                            ...prev,
                            homepageSections: prev.homepageSections.map((x) =>
                              x.id === sec.id ? updated : x
                            ),
                          }));
                        }}
                        onBlur={() =>
                          void syncAdminMutation('upsertSection', sec as unknown as Record<string, unknown>, { silent: true })
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-300 font-bold"
                      />
                      <input
                        type="number"
                        min={2}
                        max={24}
                        value={sec.cardLimit || 8}
                        onChange={(e) => {
                          const updated = { ...sec, cardLimit: Number(e.target.value) };
                          updateStoreState((prev) => ({
                            ...prev,
                            homepageSections: prev.homepageSections.map((x) =>
                              x.id === sec.id ? updated : x
                            ),
                          }));
                        }}
                        onBlur={() =>
                          void syncAdminMutation('upsertSection', sec as unknown as Record<string, unknown>, { silent: true })
                        }
                        title="Card limit"
                        placeholder="Limit"
                        className="h-8 px-2.5 rounded-lg border border-slate-300"
                      />
                      <span className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center text-[11px] font-mono-num text-slate-500">
                        {sec.key}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <AdminToggle
                        checked={sec.isVisible}
                        onChange={(nextVisible) => {
                          if (sec.key === 'hero_slider') {
                            handleToggleHeroBanner(nextVisible);
                            return;
                          }
                          const updated = { ...sec, isVisible: nextVisible };
                          updateStoreState((prev) => ({
                            ...prev,
                            homepageSections: prev.homepageSections.map((x) =>
                              x.id === sec.id ? updated : x
                            ),
                          }));
                          void syncAdminMutation('upsertSection', updated as unknown as Record<string, unknown>);
                        }}
                        ariaLabel={`Toggle ${sec.titleEn}`}
                      />
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </AdminCard>
        </div>
      )}

      {/* BANNERS & SLIDERS */}
      {subTab === 'banners' && (
        <div className="space-y-4">
          <AdminCard title="Add Scheduled Banner / Slider" subtitle="Supports separate desktop & mobile images and auto-expiry dates">
            <form onSubmit={handleAddBanner} className="grid sm:grid-cols-3 gap-2.5 text-xs">
              <input
                type="text"
                required
                value={newBanner.titleBn}
                onChange={(e) => setNewBanner({ ...newBanner, titleBn: e.target.value })}
                placeholder="Banner Heading (BN) *"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                required
                value={newBanner.image}
                onChange={(e) => setNewBanner({ ...newBanner, image: e.target.value })}
                placeholder="Desktop Image URL *"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                value={newBanner.mobileImage}
                onChange={(e) => setNewBanner({ ...newBanner, mobileImage: e.target.value })}
                placeholder="Mobile Image URL (Optional)"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <select
                value={newBanner.placement}
                onChange={(e) => setNewBanner({ ...newBanner, placement: e.target.value as Banner['placement'] })}
                className="h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="hero">Hero Slider</option>
                <option value="mid_promo">Mid-Page Promo</option>
                <option value="seasonal">Seasonal Strip</option>
              </select>
              <input
                type="date"
                value={newBanner.startDate}
                onChange={(e) => setNewBanner({ ...newBanner, startDate: e.target.value })}
                className="h-9 px-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="date"
                value={newBanner.endDate}
                onChange={(e) => setNewBanner({ ...newBanner, endDate: e.target.value })}
                className="h-9 px-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="sm:col-span-3 h-9 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Banner
              </button>
            </form>
          </AdminCard>

          <AdminCard title={`Active & Scheduled Banners (${state.banners.length})`}>
            <div className="space-y-2.5 text-xs">
              {state.banners.map((b) => {
                const inSchedule = isWithinSchedule(b.startDate, b.endDate);
                return (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl border border-emerald-900/10 bg-[#F8FCF9] flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#0A3622] text-white text-[10px] font-bold uppercase">
                          {b.placement}
                        </span>
                        <span className="font-extrabold text-slate-900 truncate">{b.titleBn}</span>
                        {!inSchedule && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Outside Schedule
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5 font-mono-num">
                        Link: {b.ctaLink} {b.startDate || b.endDate ? `· ${b.startDate || 'Now'} → ${b.endDate || 'Open'}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <AdminToggle
                        checked={b.isVisible}
                        onChange={(v) => {
                          const updated = { ...b, isVisible: v, updatedAt: new Date().toISOString() };
                          updateStoreState((prev) => ({
                            ...prev,
                            banners: prev.banners.map((x) => (x.id === b.id ? updated : x)),
                          }));
                          void syncAdminMutation('upsertBanner', updated as unknown as Record<string, unknown>);
                        }}
                        ariaLabel={`Toggle ${b.titleBn}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateStoreState((prev) => ({
                            ...prev,
                            banners: prev.banners.filter((x) => x.id !== b.id),
                          }));
                          void syncAdminMutation('deleteBanner', { id: b.id });
                        }}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </AdminCard>
        </div>
      )}

      {/* POLICIES, FAQS & GROWING GUIDES */}
      {subTab === 'content' && (
        <div className="space-y-4">
          <AdminCard title="Policy Pages (Privacy, Terms, Return & Refund)">
            <div className="space-y-3 text-xs">
              {state.policies.map((pol) => (
                <div key={pol.id} className="space-y-1.5 pb-3 border-b border-slate-100 last:border-0">
                  <p className="font-extrabold text-[#0A3622]">
                    {pol.titleBn} ({pol.titleEn})
                  </p>
                  <textarea
                    rows={2}
                    value={pol.contentBn}
                    onChange={(e) =>
                      updateStoreState((prev) => ({
                        ...prev,
                        policies: prev.policies.map((p) =>
                          p.id === pol.id
                            ? { ...p, contentBn: e.target.value, updatedAt: new Date().toISOString() }
                            : p
                        ),
                      }))
                    }
                    onBlur={() =>
                      void syncAdminMutation('upsertPolicy', pol as unknown as Record<string, unknown>)
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard title="FAQ Manager">
            <form onSubmit={handleAddFaq} className="grid sm:grid-cols-2 gap-2.5 text-xs mb-3">
              <input
                type="text"
                required
                value={newFaq.questionBn}
                onChange={(e) => setNewFaq({ ...newFaq, questionBn: e.target.value })}
                placeholder="Question (BN)"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                required
                value={newFaq.answerBn}
                onChange={(e) => setNewFaq({ ...newFaq, answerBn: e.target.value })}
                placeholder="Answer (BN)"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="sm:col-span-2 h-9 rounded-xl bg-[#0A3622] text-white font-bold inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </form>
            <div className="divide-y divide-slate-100 text-xs">
              {state.faqs.map((f) => (
                <div key={f.id} className="py-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">{f.questionBn}</p>
                    <p className="text-slate-600 mt-0.5">{f.answerBn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateStoreState((prev) => ({
                        ...prev,
                        faqs: prev.faqs.filter((x) => x.id !== f.id),
                      }));
                      void syncAdminMutation('deleteFaq', { id: f.id });
                    }}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard title="Growing Guides & Gardening Tips">
            <form onSubmit={handleAddGuide} className="grid sm:grid-cols-3 gap-2 text-xs mb-3">
              <input
                type="text"
                required
                value={newGuide.titleBn}
                onChange={(e) => setNewGuide({ ...newGuide, titleBn: e.target.value })}
                placeholder="Guide Title (BN)"
                className="h-9 px-3 rounded-xl border border-slate-300 sm:col-span-2"
              />
              <input
                type="text"
                value={newGuide.season}
                onChange={(e) => setNewGuide({ ...newGuide, season: e.target.value })}
                placeholder="Season"
                className="h-9 px-3 rounded-xl border border-slate-300"
              />
              <textarea
                rows={2}
                required
                value={newGuide.contentBn}
                onChange={(e) => setNewGuide({ ...newGuide, contentBn: e.target.value })}
                placeholder="Guide Instructions (BN)"
                className="sm:col-span-3 p-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="sm:col-span-3 h-9 rounded-xl bg-[#0F766E] text-white font-bold inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Publish Guide
              </button>
            </form>
            <div className="divide-y divide-slate-100 text-xs">
              {state.guides.map((g) => (
                <div key={g.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">{g.titleBn}</p>
                    <p className="text-[11px] text-slate-500">{g.seasonBn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateStoreState((prev) => ({
                        ...prev,
                        guides: prev.guides.filter((x) => x.id !== g.id),
                      }))
                    }
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>
      )}

      {/* REVIEW MODERATION WITH ADMIN REPLY */}
      {subTab === 'reviews' && (
        <AdminCard title="Verified Review Moderation & Replies" subtitle="Approve, reject, delete, or publish an official store reply">
          {state.reviews.length === 0 ? (
            <p className="text-xs text-slate-500">No customer reviews submitted yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs space-y-3">
              {state.reviews.map((r) => {
                const draft = replyDrafts[r.id] ?? r.adminReply ?? '';
                return (
                  <div key={r.id} className="pt-3 first:pt-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-slate-900">
                          {r.customerName} · <span className="text-amber-600">{r.rating}★</span> ·{' '}
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10.5px]">
                            {r.status}
                          </span>
                        </p>
                        <p className="text-slate-700 mt-1">{r.comment}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            updateStoreState((prev) => ({
                              ...prev,
                              reviews: prev.reviews.map((x) =>
                                x.id === r.id ? { ...x, status: 'Approved', adminReply: draft } : x
                              ),
                            }));
                            void syncAdminMutation('updateReview', {
                              id: r.id,
                              status: 'Approved',
                              adminReply: draft,
                            });
                            showToast('Review approved', 'success');
                          }}
                          className="h-7 px-2.5 rounded-lg bg-[#15803D] text-white font-bold"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateStoreState((prev) => ({
                              ...prev,
                              reviews: prev.reviews.map((x) =>
                                x.id === r.id ? { ...x, status: 'Rejected' } : x
                              ),
                            }));
                            void syncAdminMutation('updateReview', { id: r.id, status: 'Rejected' });
                            showToast('Review rejected', 'info');
                          }}
                          className="h-7 px-2.5 rounded-lg border border-amber-300 text-amber-800 font-bold"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateStoreState((prev) => ({
                              ...prev,
                              reviews: prev.reviews.filter((x) => x.id !== r.id),
                            }));
                            void syncAdminMutation('deleteReview', { id: r.id });
                            showToast('Review deleted', 'info');
                          }}
                          className="h-7 p-1.5 rounded-lg border border-rose-200 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setReplyDrafts((p) => ({ ...p, [r.id]: e.target.value }))}
                        placeholder="Write official Seed Haven BD reply..."
                        className="flex-1 h-8 px-2.5 rounded-lg border border-slate-300 bg-[#F8FCF9]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateStoreState((prev) => ({
                            ...prev,
                            reviews: prev.reviews.map((x) =>
                              x.id === r.id ? { ...x, adminReply: draft } : x
                            ),
                          }));
                          void syncAdminMutation('updateReview', {
                            id: r.id,
                            status: r.status,
                            adminReply: draft,
                          });
                          showToast('Admin reply saved', 'success');
                        }}
                        className="h-8 px-3 rounded-lg bg-[#0A3622] text-white font-bold"
                      >
                        Save Reply
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AdminCard>
      )}

      {/* CUSTOMERS CRM & SUPPORT INBOX */}
      {subTab === 'customers' && (
        <div className="space-y-4">
          <AdminCard
            title={`Customers Directory (${filteredCustomers.length})`}
            action={
              <button
                type="button"
                onClick={exportCustomersCsv}
                className="h-8 px-3 rounded-xl border border-emerald-900/15 bg-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            }
          >
            <div className="mb-3 relative max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customer name, phone, notes..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            {filteredCustomers.length === 0 ? (
              <p className="text-xs text-slate-500">No customers recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {filteredCustomers.map((c) => (
                  <div key={c.id} className="py-3 grid sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-4">
                      <p className="font-extrabold text-slate-900">{c.name}</p>
                      <p className="font-mono-num text-[#0B5B2A]">{c.phone}</p>
                      <p className="text-[11px] text-slate-500">
                        {c.totalOrders} orders · {formatBDT(c.totalSpent, 'en')}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={c.status || 'Active'}
                        onChange={(e) =>
                          updateCustomer(c, { status: e.target.value as Customer['status'] })
                        }
                        className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-bold"
                      >
                        <option value="Active">Active</option>
                        <option value="VIP">VIP</option>
                        <option value="Blocked">Blocked</option>
                      </select>
                    </div>
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        value={c.notes || ''}
                        onChange={(e) => updateCustomer(c, { notes: e.target.value })}
                        placeholder="Add CRM note..."
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-[#F8FCF9]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>

          <AdminCard title="Customer Support Inbox">
            {state.supportMessages.length === 0 ? (
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-slate-400" />
                No support inquiries received yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {state.supportMessages.map((m) => (
                  <div key={m.id} className="py-2.5">
                    <p className="font-bold text-slate-900">
                      {m.subject} — {m.name} ({m.phone})
                    </p>
                    <p className="text-slate-600 mt-0.5">{m.message}</p>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      )}
    </div>
  );
};
