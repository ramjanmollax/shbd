import React, { useMemo, useState } from 'react';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BANGLADESH_DISTRICTS } from '../../data/bangladeshGeo';
import { formatBDT, formatDateDhaka } from '../../utils/formatters';
import { normalizeBangladeshPhone } from '../../utils/validation';
import { PremiumSelect } from '../common/PremiumSelect';

export const AccountPage: React.FC = () => {
  const {
    state,
    lang,
    customerSession,
    signInCustomerDemo,
    signOutCustomer,
    saveCustomerAddress,
    deleteCustomerAddress,
    wishlist,
    navigate,
  } = useStore();

  const [loginForm, setLoginForm] = useState({ name: '', email: '', phone: '' });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: customerSession?.name || '',
    phone: customerSession?.phone || '',
    district: 'Dhaka',
    upazila: 'Mirpur',
    addressDetail: '',
    isDefault: true,
  });

  const districtObj = useMemo(
    () => BANGLADESH_DISTRICTS.find((d) => d.nameEn === addrForm.district) || BANGLADESH_DISTRICTS[0],
    [addrForm.district]
  );

  const myOrders = useMemo(() => {
    if (!customerSession) return [];
    return state.orders.filter(
      (o) =>
        o.customerId === customerSession.id ||
        (customerSession.phone && o.customerPhone === customerSession.phone)
    );
  }, [state.orders, customerSession]);

  const myAddresses = useMemo(() => {
    if (!customerSession) return [];
    return state.addresses.filter((a) => a.customerId === customerSession.id);
  }, [state.addresses, customerSession]);

  if (!customerSession) {
    return (
      <main className="max-w-md mx-auto px-3 py-5 sm:py-8 pb-14">
        <div className="shbd-card rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-br from-[#083F21] via-[#105D31] to-[#167342] text-white p-4 sm:p-5">
            <div className="w-10 h-10 rounded-xl bg-white/15 text-amber-300 flex items-center justify-center mb-2.5">
              <User className="w-5 h-5" />
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-white">
              {lang === 'bn' ? 'গ্রাহক অ্যাকাউন্ট' : 'Customer Account'}
            </h1>
            <p className="text-[11.5px] sm:text-xs text-emerald-50/90 mt-1">
              {lang === 'bn'
                ? 'আপনার অর্ডার ইতিহাস ও সংরক্ষিত ঠিকানা দেখতে সাইন ইন করুন। গেস্ট হিসেবেও সরাসরি চেকআউট করতে পারবেন।'
                : 'Sign in to view your order history and saved addresses. Guest checkout is always available.'}
            </p>
          </div>

          <div className="p-4 sm:p-5">
            {!state.settings.googleClientId && (
              <div className="mb-3.5 p-2.5 rounded-xl shbd-band-sun text-xs font-medium text-[#92400E]">
                {lang === 'bn'
                  ? 'প্রিভিউ মোড: Google OAuth Client ID সেট না থাকায় লোকাল প্রোফাইল সাইন-ইন সক্রিয় রয়েছে।'
                  : 'Preview Mode: Configure VITE_GOOGLE_CLIENT_ID for live Google Sign-In.'}
              </div>
            )}

            <form
              className="space-y-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                setLoginError(null);
                const p = normalizeBangladeshPhone(loginForm.phone);
                if (!p.valid) {
                  setLoginError(lang === 'bn' ? 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।' : 'Enter a valid 11-digit BD mobile number.');
                  return;
                }
                signInCustomerDemo(loginForm.name.trim(), loginForm.email.trim(), p.normalized);
              }}
            >
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {lang === 'bn' ? 'আপনার নাম *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={loginForm.name}
                  onChange={(e) => setLoginForm({ ...loginForm, name: e.target.value })}
                  className="w-full h-9 sm:h-10 px-3 rounded-xl border border-emerald-900/15 bg-[#F8FCF9] focus:bg-white text-sm focus:outline-none focus:border-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {lang === 'bn' ? 'ইমেইল *' : 'Email *'}
                </label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="w-full h-9 sm:h-10 px-3 rounded-xl border border-emerald-900/15 bg-[#F8FCF9] focus:bg-white text-sm focus:outline-none focus:border-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                </label>
                <input
                  type="tel"
                  required
                  value={loginForm.phone}
                  onChange={(e) => setLoginForm({ ...loginForm, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                  className="w-full h-9 sm:h-10 px-3 rounded-xl border border-emerald-900/15 bg-[#F8FCF9] focus:bg-white text-sm font-mono-num focus:outline-none focus:border-[#15803D]"
                />
              </div>
              {loginError && <p className="text-xs font-semibold text-rose-600">{loginError}</p>}
              <button
                type="submit"
                className="btn-shimmer-emerald w-full h-10 rounded-xl text-sm font-extrabold"
              >
                {lang === 'bn' ? 'সাইন ইন করুন' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-2.5 sm:px-6 py-3 sm:py-5 pb-12 space-y-3.5 sm:space-y-4">
      {/* Colorful Profile Header */}
      <div className="shbd-band-mint rounded-2xl p-3.5 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#083E1E]">{customerSession.name}</h1>
          <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
            {customerSession.email} · <span className="font-mono-num font-semibold">{customerSession.phone}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            className="h-9 px-3 rounded-xl bg-white border border-rose-200 text-xs font-bold text-[#9F1239] hover:bg-rose-50 inline-flex items-center gap-1.5 transition-colors"
          >
            <Heart className="w-3.5 h-3.5 text-[#E11D48] fill-[#E11D48]" />
            <span>{lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'} ({wishlist.length})</span>
          </button>
          <button
            type="button"
            onClick={signOutCustomer}
            className="h-9 px-3 rounded-xl bg-white border border-red-200 text-xs font-bold text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'লগআউট' : 'Logout'}</span>
          </button>
        </div>
      </div>

      {/* Orders & Addresses */}
      <div className="grid lg:grid-cols-12 gap-3.5 sm:gap-4">
        <section className="lg:col-span-7 shbd-card rounded-2xl p-3.5 sm:p-5">
          <h2 className="text-sm sm:text-base font-extrabold text-[#083E1E] flex items-center gap-2 mb-3">
            <span className="w-7 h-7 rounded-lg bg-[#E4F6EA] text-[#0B5B2A] inline-flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
            <span>{lang === 'bn' ? 'আমার অর্ডারসমূহ' : 'My Orders'}</span>
          </h2>
          {myOrders.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-600">
              {lang === 'bn' ? 'এখনো কোনো অর্ডার পাওয়া যায়নি।' : 'No orders placed under this account yet.'}
            </p>
          ) : (
            <div className="divide-y divide-emerald-950/[0.06]">
              {myOrders.map((order) => (
                <div key={order.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold font-mono-num text-[#0B5B2A]">{order.orderNumber}</p>
                    <p className="text-xs text-slate-600">
                      {formatDateDhaka(order.createdAt, lang)} · <strong className="text-[#92400E]">{order.status}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {formatBDT(order.grandTotal, lang)}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(`/track-order?order=${encodeURIComponent(order.orderNumber)}`)}
                      className="text-xs font-bold text-[#0B5B2A] hover:underline"
                    >
                      {lang === 'bn' ? 'ট্র্যাক করুন' : 'Track'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 shbd-band-sun rounded-2xl p-3.5 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm sm:text-base font-extrabold text-[#78350F] flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-200/80 text-[#92400E] inline-flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </span>
              <span>{lang === 'bn' ? 'সংরক্ষিত ঠিকানা' : 'Saved Addresses'}</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowAddressForm((v) => !v)}
              className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-bold text-[#92400E] hover:bg-amber-100 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'নতুন ঠিকানা' : 'Add'}</span>
            </button>
          </div>

          {showAddressForm && (
            <form
              className="mb-3 p-3 rounded-xl bg-white border border-amber-200 space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const norm = normalizeBangladeshPhone(addrForm.phone);
                if (!norm.valid) return;
                saveCustomerAddress({ ...addrForm, phone: norm.normalized });
                setShowAddressForm(false);
              }}
            >
              <input
                type="text"
                required
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                placeholder="Label (Home / Rooftop)"
                className="w-full h-9 px-2.5 rounded-lg border border-emerald-900/15 text-xs bg-[#F8FCF9]"
              />
              <input
                type="text"
                required
                value={addrForm.recipientName}
                onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                placeholder="Recipient Name"
                className="w-full h-9 px-2.5 rounded-lg border border-emerald-900/15 text-xs bg-[#F8FCF9]"
              />
              <input
                type="tel"
                required
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                placeholder="017XXXXXXXX"
                className="w-full h-9 px-2.5 rounded-lg border border-emerald-900/15 text-xs bg-[#F8FCF9]"
              />
              <div className="grid grid-cols-2 gap-2">
                <PremiumSelect
                  size="sm"
                  searchable
                  ariaLabel={lang === 'bn' ? 'জেলা' : 'District'}
                  searchPlaceholder={lang === 'bn' ? 'জেলা খুঁজুন...' : 'Search district...'}
                  value={addrForm.district}
                  onChange={(val) => {
                    const nextDist = BANGLADESH_DISTRICTS.find((d) => d.nameEn === val);
                    setAddrForm({
                      ...addrForm,
                      district: val,
                      upazila: nextDist?.upazilas[0] || '',
                    });
                  }}
                  options={BANGLADESH_DISTRICTS.map((d) => ({
                    value: d.nameEn,
                    label: lang === 'bn' ? d.nameBn : d.nameEn,
                  }))}
                />
                <PremiumSelect
                  size="sm"
                  searchable={districtObj.upazilas.length > 6}
                  ariaLabel={lang === 'bn' ? 'উপজেলা' : 'Upazila'}
                  value={addrForm.upazila}
                  onChange={(val) => setAddrForm({ ...addrForm, upazila: val })}
                  options={districtObj.upazilas.map((u) => ({ value: u, label: u }))}
                />
              </div>
              <input
                type="text"
                required
                value={addrForm.addressDetail}
                onChange={(e) => setAddrForm({ ...addrForm, addressDetail: e.target.value })}
                placeholder="House / Road / Area"
                className="w-full h-9 px-2.5 rounded-lg border border-emerald-900/15 text-xs bg-[#F8FCF9]"
              />
              <button
                type="submit"
                className="btn-shimmer-emerald w-full h-9 rounded-lg text-xs font-bold"
              >
                {lang === 'bn' ? 'ঠিকানা সংরক্ষণ করুন' : 'Save Address'}
              </button>
            </form>
          )}

          {myAddresses.length === 0 ? (
            <p className="text-xs text-slate-600">
              {lang === 'bn' ? 'কোনো সংরক্ষিত ঠিকানা নেই।' : 'No saved addresses yet.'}
            </p>
          ) : (
            <div className="space-y-2">
              {myAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-2.5 rounded-xl bg-white border border-amber-200/80 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {addr.label} · {addr.recipientName}
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      {addr.addressDetail}, {addr.upazila}, {addr.district}
                    </p>
                    <p className="text-[#0B5B2A] font-semibold font-mono-num mt-0.5">{addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete address"
                    onClick={() => deleteCustomerAddress(addr.id)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
