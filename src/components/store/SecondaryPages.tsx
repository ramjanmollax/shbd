import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sprout,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBDT, formatCount, formatDateDhaka, t } from '../../utils/formatters';
import { ProductCard } from './ProductCard';

export const AboutPage: React.FC = () => {
  const { state, lang, navigate } = useStore();
  const s = state.settings;
  const brandName = t(s.brandNameBn, s.brandNameEn, lang);

  return (
    <main className="max-w-4xl mx-auto px-2.5 sm:px-6 py-3 sm:py-5 pb-10 space-y-3.5">
      <section className="shbd-card rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-br from-[#083F21] via-[#105D31] to-[#167342] text-white p-4 sm:p-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 bg-white/12 px-2.5 py-1 rounded-lg mb-2">
            <Sprout className="w-3.5 h-3.5 text-[#86EFAC]" />
            <span>{lang === 'bn' ? 'আমাদের সম্পর্কে' : 'About Us'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">{brandName}</h1>
          <p className="text-xs sm:text-sm text-emerald-100 font-semibold mt-0.5">
            {t(s.footerTaglineBn || s.taglineBn, s.footerTaglineEn || s.taglineEn, lang)}
          </p>
        </div>

        <div className="p-4 sm:p-6">
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            {t(s.footerAboutBn, s.footerAboutEn, lang)}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 mt-4">
            {[
              {
                title: lang === 'bn' ? 'পরীক্ষিত বীজ' : 'Tested Seeds',
                sub: lang === 'bn' ? 'উচ্চ অঙ্কুরোদগম হার' : 'High germination quality',
                tone: 'shbd-band-mint text-[#0B5B2A]',
              },
              {
                title: lang === 'bn' ? '৬৪ জেলায় ডেলিভারি' : '64 Districts',
                sub: lang === 'bn' ? 'দ্রুত হোম ডেলিভারি' : 'Fast doorstep delivery',
                tone: 'shbd-band-sage text-[#0F766E]',
              },
              {
                title: lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery',
                sub: lang === 'bn' ? 'পণ্য হাতে পেয়ে পেমেন্ট' : 'Pay when you receive',
                tone: 'shbd-band-sun text-[#92400E]',
              },
              {
                title: lang === 'bn' ? 'চাষাবাদ সহায়তা' : 'Growing Support',
                sub: lang === 'bn' ? 'বাংলা গাইড ও পরামর্শ' : 'Practical Bangla guides',
                tone: 'shbd-band-lime text-[#365314]',
              },
            ].map((item) => (
              <div key={item.title} className={`rounded-xl p-2.5 sm:p-3 ${item.tone}`}>
                <CheckCircle2 className="w-4 h-4 mb-1" />
                <p className="text-xs font-extrabold text-slate-900">{item.title}</p>
                <p className="text-[10.5px] sm:text-[11px] text-slate-600 mt-0.5">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shbd-band-sun rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 text-xs sm:text-sm text-slate-700">
          <p className="flex items-center gap-2 font-bold text-[#78350F]">
            <MapPin className="w-4 h-4 text-[#D97706] shrink-0" />
            <span>{t(s.businessAddressBn, s.businessAddressEn, lang)}</span>
          </p>
          <p className="text-xs text-slate-600">
            {t(s.businessHoursBn, s.businessHoursEn, lang)} ·{' '}
            <span className="font-mono-num font-bold text-[#0B5B2A]">{s.supportPhone}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/catalog')}
          className="btn-shimmer-emerald h-10 px-5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <span>{lang === 'bn' ? 'সকল বীজ দেখুন' : 'Explore All Seeds'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </main>
  );
};

export const DeliveryPaymentPage: React.FC = () => {
  const { state, lang, navigate } = useStore();
  const activeZones = state.deliveryZones.filter((z) => z.isActive);
  const enabledPayments = state.paymentMethods.filter((pm) => pm.isEnabled);

  return (
    <main className="max-w-4xl mx-auto px-2.5 sm:px-6 py-3 sm:py-5 pb-10 space-y-3.5">
      <div className="shbd-card rounded-2xl overflow-hidden">
        <div className="shbd-band-mint p-4 sm:p-5 border-b border-emerald-900/10">
          <h1 className="text-lg sm:text-2xl font-extrabold text-[#083E1E]">
            {lang === 'bn' ? 'ডেলিভারি ও পেমেন্ট তথ্য' : 'Delivery & Payment Information'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-700 mt-1">
            {lang === 'bn'
              ? `বাংলাদেশের ৬৪ জেলায় নিরাপদ হোম ডেলিভারি। ${formatBDT(
                  state.settings.freeDeliveryThreshold,
                  lang
                )} বা তার বেশি অর্ডারে ফ্রি ডেলিভারি।`
              : `Reliable doorstep delivery across all 64 districts of Bangladesh. Free delivery on orders over ${formatBDT(
                  state.settings.freeDeliveryThreshold,
                  lang
                )}.`}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          {/* Delivery Zones */}
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center">
                <Truck className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                {lang === 'bn' ? 'ডেলিভারি চার্জ ও সময়' : 'Delivery Charges & Timeline'}
              </h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {activeZones.map((zone, idx) => {
                const band = ['shbd-band-mint', 'shbd-band-sage', 'shbd-band-sun'][idx % 3];
                return (
                  <div key={zone.id} className={`rounded-xl p-3 ${band}`}>
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {t(zone.nameBn, zone.nameEn, lang)}
                    </p>
                    <p className="text-lg font-extrabold text-[#0B5B2A] tabular-nums mt-0.5">
                      {formatBDT(zone.charge, lang)}
                    </p>
                    <p className="text-[11px] text-slate-700 mt-0.5">
                      {t(zone.estimatedDaysBn, zone.estimatedDaysEn, lang)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Methods */}
          <div className="mt-4 pt-4 border-t border-emerald-900/10">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                <CreditCard className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                {lang === 'bn' ? 'পেমেন্ট মাধ্যমসমূহ' : 'Available Payment Methods'}
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {enabledPayments.map((pm) => {
                const id = pm.id.toLowerCase();
                const accent = id.includes('bkash')
                  ? 'border-[#E2136E]/25 bg-[#FFF4F8]'
                  : id.includes('nagad')
                    ? 'border-[#F05A22]/25 bg-[#FFF5F0]'
                    : id.includes('rocket')
                      ? 'border-[#8C3494]/25 bg-[#FCF4FD]'
                      : 'border-emerald-900/15 bg-[#F2FBF5]';
                return (
                  <div key={pm.id} className={`rounded-xl border p-3 space-y-1 ${accent}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {t(pm.nameBn, pm.nameEn, lang)}
                      </p>
                      <ShieldCheck className="w-4 h-4 text-[#0B5B2A] shrink-0" />
                    </div>
                    {pm.accountNumber && (
                      <p className="text-xs font-mono-num font-extrabold text-[#0B5B2A]">
                        {pm.accountNumber}
                      </p>
                    )}
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {t(pm.instructionsBn, pm.instructionsEn, lang)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-emerald-900/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className="text-xs font-bold text-[#0B5B2A] hover:underline"
            >
              {lang === 'bn' ? 'অর্ডার ট্র্যাক করুন →' : 'Track an existing order →'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/policy/return-refund')}
              className="text-xs font-bold text-[#0B5B2A] hover:underline"
            >
              {lang === 'bn' ? 'রিটার্ন ও রিফান্ড নীতিমালা →' : 'Return & Refund Policy →'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

export const GuidesPage: React.FC = () => {
  const { state, lang } = useStore();
  return (
    <main className="max-w-4xl mx-auto px-2.5 sm:px-6 py-3 sm:py-5 pb-10">
      <div className="shbd-band-sage rounded-2xl p-4 sm:p-5 mb-3.5">
        <h1 className="text-lg sm:text-2xl font-extrabold text-[#0F4C45]">
          {lang === 'bn' ? 'ছাদবাগান ও বীজ রোপণ নির্দেশিকা' : 'Gardening & Seed Sowing Guides'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-700 mt-1">
          {lang === 'bn'
            ? 'বাংলাদেশের আবহাওয়া ও ছাদবাগানের উপযোগী সহজ চাষাবাদ গাইড।'
            : 'Practical container and homestead growing guides tailored for Bangladesh.'}
        </p>
      </div>
      <div className="space-y-3">
        {state.guides.map((g, idx) => {
          const kickerTone = [
            'bg-[#E5F7EC] text-[#0B5B2A]',
            'bg-[#FEF3C7] text-[#92400E]',
            'bg-[#CCFBF1] text-[#0F766E]',
          ][idx % 3];
          return (
            <article key={g.id} className="shbd-card rounded-2xl p-3.5 sm:p-5">
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold mb-2 ${kickerTone}`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t(g.seasonBn, g.seasonEn, lang)}</span>
                <span>·</span>
                <span>
                  {formatCount(g.readTimeMinutes, lang)} {lang === 'bn' ? 'মিনিট' : 'min read'}
                </span>
              </div>
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900">
                {t(g.titleBn, g.titleEn, lang)}
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 mt-1.5 leading-relaxed">
                {t(g.contentBn, g.contentEn, lang)}
              </p>
            </article>
          );
        })}
      </div>
    </main>
  );
};

export const PolicyViewPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { state, lang, navigate } = useStore();
  const policy = state.policies.find((p) => p.slug === slug);

  if (!policy) {
    return <NotFoundPage />;
  }

  return (
    <main className="max-w-3xl mx-auto px-2.5 sm:px-6 py-3 sm:py-5 pb-10">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="text-xs font-bold text-[#0B5B2A] hover:underline mb-2 inline-block"
      >
        ← {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Back to Home'}
      </button>
      <div className="shbd-card rounded-2xl overflow-hidden">
        <div className="shbd-band-mint p-4 sm:p-5 border-b border-emerald-900/10">
          <h1 className="text-lg sm:text-2xl font-extrabold text-[#083E1E]">
            {t(policy.titleBn, policy.titleEn, lang)}
          </h1>
          <p className="text-xs text-[#0B5B2A]/80 font-medium mt-1">
            {lang === 'bn' ? 'সর্বশেষ আপডেট:' : 'Last updated:'} {formatDateDhaka(policy.updatedAt, lang)}
          </p>
        </div>
        <div className="p-4 sm:p-6 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {t(policy.contentBn, policy.contentEn, lang)}
        </div>
      </div>
    </main>
  );
};

export const ContactPage: React.FC = () => {
  const { state, lang, submitSupport } = useStore();
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: '', message: '' });
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <main className="max-w-4xl mx-auto px-2.5 sm:px-6 py-3 sm:py-5 pb-10">
      <div className="shbd-card rounded-2xl overflow-hidden grid md:grid-cols-12">
        <div className="md:col-span-5 bg-gradient-to-br from-[#083F21] via-[#105D31] to-[#167342] text-white p-4 sm:p-6 space-y-3">
          <h1 className="text-lg sm:text-xl font-extrabold text-white">
            {lang === 'bn' ? 'যোগাযোগ ও গ্রাহক সহায়তা' : 'Contact & Customer Support'}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-50/90">
            {t(state.settings.businessAddressBn, state.settings.businessAddressEn, lang)}
          </p>
          <div className="space-y-2 text-xs sm:text-sm pt-1">
            <a
              href={`tel:${state.settings.supportPhone}`}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white font-semibold transition-colors"
            >
              <Phone className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="tabular-nums">{state.settings.supportPhone}</span>
            </a>
            {state.settings.whatsappNumber && (
              <a
                href={`https://wa.me/${state.settings.whatsappNumber.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#22C55E]/25 hover:bg-[#22C55E]/35 border border-emerald-300/30 text-white font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#86EFAC] shrink-0" />
                <span>WhatsApp Support</span>
              </a>
            )}
            <a
              href={`mailto:${state.settings.supportEmail}`}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white font-semibold transition-colors break-all"
            >
              <Mail className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{state.settings.supportEmail}</span>
            </a>
          </div>
          <p className="text-[11px] text-emerald-100/80 pt-1">
            {t(state.settings.businessHoursBn, state.settings.businessHoursEn, lang)}
          </p>
        </div>

        <form
          className="md:col-span-7 bg-[#F8FCF9] p-4 sm:p-6 space-y-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            const res = submitSupport(form);
            if (res.ok) {
              setForm({ name: '', phone: '', email: '', subject: '', message: '' });
              setFeedback(lang === 'bn' ? 'বার্তা পাঠানো হয়েছে।' : 'Support message received.');
            } else {
              setFeedback(res.error || 'Error');
            }
          }}
        >
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
            className="w-full h-10 px-3 rounded-xl border border-emerald-900/15 bg-white text-sm focus:outline-none focus:border-[#15803D]"
          />
          <div className="grid sm:grid-cols-2 gap-2.5">
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="017XXXXXXXX"
              className="w-full h-10 px-3 rounded-xl border border-emerald-900/15 bg-white text-sm focus:outline-none focus:border-[#15803D]"
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email (optional)"
              className="w-full h-10 px-3 rounded-xl border border-emerald-900/15 bg-white text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>
          <input
            type="text"
            required
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder={lang === 'bn' ? 'বিষয়' : 'Subject'}
            className="w-full h-10 px-3 rounded-xl border border-emerald-900/15 bg-white text-sm focus:outline-none focus:border-[#15803D]"
          />
          <textarea
            rows={4}
            required
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder={lang === 'bn' ? 'বিস্তারিত লিখুন...' : 'How can we help?'}
            className="w-full p-3 rounded-xl border border-emerald-900/15 bg-white text-sm focus:outline-none focus:border-[#15803D]"
          />
          {feedback && <p className="text-xs font-bold text-[#0B5B2A]">{feedback}</p>}
          <button
            type="submit"
            className="btn-shimmer-emerald h-10 px-6 rounded-xl text-sm font-extrabold"
          >
            {lang === 'bn' ? 'পাঠান' : 'Submit'}
          </button>
        </form>
      </div>
    </main>
  );
};

export const NotFoundPage: React.FC<{ variant?: 'page' | 'product' }> = ({
  variant = 'page',
}) => {
  const { lang, navigate, activeProducts } = useStore();
  const isProduct = variant === 'product';
  const suggested = isProduct ? activeProducts.slice(0, 4) : [];

  return (
    <main className="max-w-7xl mx-auto px-2.5 sm:px-6 py-5 sm:py-8 pb-12">
      <div className="max-w-xl mx-auto shbd-band-sun rounded-2xl p-5 sm:p-7 text-center shadow-sm">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white flex items-center justify-center mb-3 shadow-xs">
          <Sprout className="w-6 h-6" />
        </div>
        <p className="text-xs font-extrabold tracking-wider uppercase text-[#B45309] font-mono-num">
          404 · {isProduct ? (lang === 'bn' ? 'প্রোডাক্ট পাওয়া যায়নি' : 'Product Not Found') : 'Not Found'}
        </p>
        <h1 className="text-lg sm:text-2xl font-extrabold text-[#78350F] mt-1">
          {isProduct
            ? lang === 'bn'
              ? 'দুঃখিত, এই প্রোডাক্টটি পাওয়া যায়নি'
              : 'Sorry, This Product Was Not Found'
            : lang === 'bn'
              ? 'পৃষ্ঠাটি খুঁজে পাওয়া যায়নি'
              : 'Page Not Found'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-700 mt-1.5 mb-4 leading-relaxed">
          {isProduct
            ? lang === 'bn'
              ? 'প্রোডাক্টটি সরানো হয়েছে, স্টক থেকে আর্কাইভ করা হয়েছে অথবা লিংকটি সঠিক নয়। নিচে আমাদের জনপ্রিয় বীজগুলো দেখতে পারেন।'
              : 'This product may have been archived or the URL may be incorrect. Browse our available seeds below.'
            : lang === 'bn'
              ? 'আপনি যে লিংকটি খুঁজছেন তা সরানো হয়েছে বা সঠিক নয়।'
              : 'The page you requested does not exist or has been moved.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/catalog')}
            className="btn-shimmer-emerald h-10 px-5 rounded-xl text-xs sm:text-sm font-extrabold"
          >
            {lang === 'bn' ? 'সব বীজ দেখুন' : 'Browse All Seeds'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-cart-outline h-10 px-5 rounded-xl text-xs sm:text-sm font-bold"
          >
            {lang === 'bn' ? 'হোম পেজে যান' : 'Return Home'}
          </button>
        </div>
      </div>

      {suggested.length > 0 && (
        <section className="mt-5 shbd-band-mint rounded-2xl p-3 sm:p-4">
          <h2 className="text-sm sm:text-base font-extrabold text-[#083E1E] mb-2.5">
            {lang === 'bn' ? 'আপনার জন্য জনপ্রিয় বীজ' : 'Popular Seeds You May Like'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            {suggested.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
