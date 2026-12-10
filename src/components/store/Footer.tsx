import React from 'react';
import {
  Banknote,
  ChevronRight,
  Link2,
  RefreshCw,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { DEFAULT_FOOTER_QUICK_LINKS } from '../../data/seedCatalog';
import { t } from '../../utils/formatters';
import { BrandLogo } from '../common/BrandLogo';

const FacebookIcon: React.FC = () => (
  <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
    <circle cx="18" cy="18" r="18" fill="#1877F2" />
    <path
      d="M20.2 28.5v-9.6h3.2l.5-3.7h-3.7v-2.4c0-1.1.3-1.8 1.9-1.8H24V7.7c-.4-.1-1.6-.2-3-.2-3 0-5 1.8-5 5.1v2.6h-3.3v3.7H16v9.6h4.2z"
      fill="#fff"
    />
  </svg>
);

const YouTubeIcon: React.FC = () => (
  <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
    <circle cx="18" cy="18" r="18" fill="#FF0000" />
    <path
      d="M27.4 13.7a2.5 2.5 0 0 0-1.8-1.8c-1.5-.4-7.6-.4-7.6-.4s-6.1 0-7.6.4a2.5 2.5 0 0 0-1.8 1.8c-.4 1.6-.4 4.3-.4 4.3s0 2.7.4 4.3a2.5 2.5 0 0 0 1.8 1.8c1.5.4 7.6.4 7.6.4s6.1 0 7.6-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.3.4-4.3s0-2.7-.4-4.3zM16 20.8v-5.6l5 2.8-5 2.8z"
      fill="#fff"
    />
  </svg>
);

const WhatsAppIcon: React.FC = () => (
  <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
    <circle cx="18" cy="18" r="18" fill="#25D366" />
    <path
      d="M25.1 10.9A9.9 9.9 0 0 0 9.4 22.8L8 28l5.3-1.4a9.9 9.9 0 0 0 11.8-15.7zm-7.1 15.1a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.1.8.8-3-.2-.3a8.2 8.2 0 1 1 7 3.8zm4.5-6.1c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.3 0-.5.1-.6.1-.1.2-.3.4-.4.1-.1.2-.2.2-.4.1-.2 0-.3 0-.4-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.2-.9.9-.9 2.1s.9 2.5 1 2.6c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.4-.6 1.7-1.1.2-.6.2-1.1.1-1.2 0-.1-.2-.1-.4-.2z"
      fill="#fff"
    />
  </svg>
);

const TelegramIcon: React.FC = () => (
  <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
    <circle cx="18" cy="18" r="18" fill="#229ED9" />
    <path
      d="M25.7 11.2c.3-.1.6.2.5.6l-2.8 13.1c-.2.8-.7 1-1.4.6l-3.9-2.9-1.9 1.8c-.2.2-.4.4-.8.4l.3-4 7.3-6.6c.3-.3-.1-.4-.5-.2l-9 5.7-3.9-1.2c-.8-.3-.8-.8.2-1.2l15.9-6.1z"
      fill="#fff"
    />
  </svg>
);

const TikTokIcon: React.FC = () => (
  <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
    <circle cx="18" cy="18" r="18" fill="#0B1315" />
    <path
      d="M22.2 13.7a4.9 4.9 0 0 0 2.9.9v-2.5a2.9 2.9 0 0 1-2.1-.9 2.9 2.9 0 0 1-.8-2h-2.4v11.6a2.1 2.1 0 1 1-1.5-2v-2.5a4.6 4.6 0 1 0 3.9 4.5v-8.1z"
      fill="#25F4EE"
      transform="translate(-0.7 -0.6)"
    />
    <path
      d="M22.2 13.7a4.9 4.9 0 0 0 2.9.9v-2.5a2.9 2.9 0 0 1-2.1-.9 2.9 2.9 0 0 1-.8-2h-2.4v11.6a2.1 2.1 0 1 1-1.5-2v-2.5a4.6 4.6 0 1 0 3.9 4.5v-8.1z"
      fill="#FE2C55"
      transform="translate(0.7 0.6)"
    />
    <path
      d="M22.2 13.7a4.9 4.9 0 0 0 2.9.9v-2.5a2.9 2.9 0 0 1-2.1-.9 2.9 2.9 0 0 1-.8-2h-2.4v11.6a2.1 2.1 0 1 1-1.5-2v-2.5a4.6 4.6 0 1 0 3.9 4.5v-8.1z"
      fill="#fff"
    />
  </svg>
);

const buildWhatsAppHref = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits.startsWith('0') ? `88${digits}` : digits}`;
};

export const Footer: React.FC = () => {
  const { state, lang, navigate } = useStore();
  const s = state.settings;

  const brandName = t(s.brandNameBn, s.brandNameEn, lang);
  const tagline = t(
    s.footerTaglineBn || s.taglineBn || 'বীজে গড়ে তুলুন সবুজ বাংলাদেশ',
    s.footerTaglineEn || s.taglineEn || 'Growing a Greener Bangladesh from Every Seed',
    lang
  );
  const aboutText = t(s.footerAboutBn, s.footerAboutEn, lang);

  const showBrand = s.footerShowBrand !== false;
  const showQuickLinks = s.footerShowQuickLinks !== false;
  const showSocial = s.footerShowSocial !== false;
  const showTrust = s.footerShowTrust !== false;
  const showCopyright = s.footerShowCopyright !== false;

  const quickLinks = (
    Array.isArray(s.footerQuickLinks) && s.footerQuickLinks.length > 0
      ? s.footerQuickLinks
      : DEFAULT_FOOTER_QUICK_LINKS
  ).filter((link) => link.isVisible && link.path && !link.path.startsWith('/admin'));

  const socialItems = [
    {
      key: 'facebook',
      label: 'Facebook',
      href: s.facebookUrl?.trim() || '',
      icon: <FacebookIcon />,
    },
    {
      key: 'youtube',
      label: 'YouTube',
      href: s.youtubeUrl?.trim() || '',
      icon: <YouTubeIcon />,
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      href: buildWhatsAppHref(s.whatsappNumber || ''),
      icon: <WhatsAppIcon />,
    },
    {
      key: 'telegram',
      label: 'Telegram',
      href: s.telegramUrl?.trim() || '',
      icon: <TelegramIcon />,
    },
    {
      key: 'tiktok',
      label: 'TikTok',
      href: s.tiktokUrl?.trim() || '',
      icon: <TikTokIcon />,
    },
  ].filter((item) => Boolean(item.href));

  const trustItems = [
    {
      key: 'delivery',
      Icon: Truck,
      label: lang === 'bn' ? 'সারা দেশে ডেলিভারি' : 'Nationwide Delivery',
    },
    {
      key: 'cod',
      Icon: Banknote,
      label: lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery',
    },
    {
      key: 'payment',
      Icon: ShieldCheck,
      label: lang === 'bn' ? 'নিরাপদ পেমেন্ট' : 'Secure Payment',
    },
    {
      key: 'return',
      Icon: RefreshCw,
      label: t(
        s.footerReturnLabelBn || '২৪ ঘণ্টা রিটার্ন',
        s.footerReturnLabelEn || '24h Return Policy',
        lang
      ),
    },
  ];

  const copyrightSuffix = t(
    s.footerCopyrightBn || 'সর্বস্বত্ব সংরক্ষিত।',
    s.footerCopyrightEn || 'All rights reserved.',
    lang
  );

  const handleFooterNav = (path: string) => {
    if (/^https?:\/\//i.test(path)) {
      return;
    }
    navigate(path);
  };

  return (
    <footer
      data-testid="store-footer"
      className="relative mt-4 sm:mt-6 bg-[#063B1F] text-white overflow-hidden"
    >
      {/* Top Layered Green Wave */}
      <div className="w-full overflow-hidden leading-none bg-[#F3F8F4]" aria-hidden="true">
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="block w-full h-6 sm:h-9 lg:h-11"
        >
          <path
            d="M0,48 C260,-8 580,2 920,30 C1140,48 1320,38 1440,18 L1440,72 L0,72 Z"
            fill="#70C738"
          />
          <path
            d="M0,62 C260,8 580,18 920,44 C1140,60 1320,50 1440,30 L1440,72 L0,72 Z"
            fill="#063B1F"
          />
        </svg>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-2.5 sm:pt-4 lg:pt-5">
        {/* Mobile & Tablet (< lg) Layout matching Reference 1 */}
        <div className="lg:hidden">
          <div className="grid grid-cols-[1.22fr_1fr] gap-3.5 sm:gap-6 items-start">
            {/* Left Column: Brand + About + Social */}
            <div className="min-w-0 space-y-2.5">
              {showBrand && (
                <>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/');
                    }}
                    className="flex items-center gap-2 min-w-0"
                  >
                    <BrandLogo
                      size="md"
                      tone="dark"
                      className="shrink-0 !w-9 !h-9 sm:!w-10 sm:!h-10 !rounded-xl border-white/15 bg-white"
                    />
                    <div className="min-w-0">
                      <p className="text-[15px] sm:text-lg font-extrabold tracking-tight text-white leading-tight truncate">
                        {brandName}
                      </p>
                      <p className="text-[10.5px] sm:text-xs text-emerald-100/85 leading-snug mt-0.5 line-clamp-1">
                        {tagline}
                      </p>
                    </div>
                  </a>

                  {aboutText && (
                    <p className="text-[11px] sm:text-xs text-emerald-50/85 leading-relaxed">
                      {aboutText}
                    </p>
                  )}
                </>
              )}

              {showSocial && socialItems.length > 0 && (
                <div className="pt-1">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Send className="w-3.5 h-3.5 text-[#84E147] shrink-0" />
                    <h3 className="text-xs sm:text-sm font-bold text-white">
                      {lang === 'bn' ? 'আমাদের সাথে থাকুন' : 'Stay Connected'}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {socialItems.map((item) => (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                        className="rounded-full transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#84E147] shadow-sm"
                      >
                        <span className="block w-7 h-7 sm:w-8 sm:h-8 [&>svg]:w-full [&>svg]:h-full">
                          {item.icon}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Quick Links */}
            {showQuickLinks && quickLinks.length > 0 && (
              <div className="min-w-0 pl-1 sm:pl-2">
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Link2 className="w-4 h-4 text-[#84E147] shrink-0" />
                  <h3 className="text-[13px] sm:text-sm font-bold text-white">
                    {lang === 'bn' ? 'দ্রুত লিংক' : 'Quick Links'}
                  </h3>
                </div>
                <ul className="space-y-1.5 sm:space-y-2">
                  {quickLinks.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.path}
                        onClick={(e) => {
                          e.preventDefault();
                          handleFooterNav(link.path);
                        }}
                        className="group inline-flex items-center gap-1 text-[11.5px] sm:text-[13px] text-emerald-50/90 hover:text-[#84E147] transition-colors leading-snug"
                      >
                        <ChevronRight className="w-3.5 h-3.5 text-emerald-200/80 group-hover:text-[#84E147] shrink-0" />
                        <span>{t(link.labelBn, link.labelEn, lang)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Mobile Horizontal Trust Strip */}
          {showTrust && (
            <div className="mt-4 pt-4 border-t border-white/25">
              <div className="grid grid-cols-4 divide-x divide-white/25 text-center">
                {trustItems.map(({ key, Icon, label }) => (
                  <div
                    key={key}
                    className="px-1 sm:px-2 flex flex-col items-center justify-start gap-1.5"
                  >
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-[#84E147] stroke-[1.9]" />
                    <span className="text-[10px] sm:text-xs font-semibold text-white leading-tight">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Desktop (lg+) 4-Column Horizontal Layout matching Reference 2 */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:items-stretch">
          {/* Col 1: Brand + Tagline + About */}
          {showBrand && (
            <div className="lg:col-span-4 pr-7 border-r border-white/20 flex flex-col justify-center">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="flex items-center gap-3 mb-3"
              >
                <BrandLogo
                  size="lg"
                  tone="dark"
                  className="shrink-0 !rounded-xl border-white/15 bg-white"
                />
                <div className="min-w-0">
                  <p className="text-xl font-extrabold tracking-tight text-white leading-tight">
                    {brandName}
                  </p>
                  <p className="text-xs text-emerald-100/85 mt-0.5">{tagline}</p>
                </div>
              </a>
              {aboutText && (
                <p className="text-[13px] text-emerald-50/85 leading-relaxed">{aboutText}</p>
              )}
            </div>
          )}

          {/* Col 2: Quick Links */}
          {showQuickLinks && quickLinks.length > 0 && (
            <div className="lg:col-span-3 px-7 border-r border-white/20 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-3">
                <Link2 className="w-4 h-4 text-[#84E147] shrink-0" />
                <h3 className="text-[15px] font-bold text-white">
                  {lang === 'bn' ? 'দ্রুত লিংক' : 'Quick Links'}
                </h3>
              </div>
              <ul className="space-y-2">
                {quickLinks.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.path}
                      onClick={(e) => {
                        e.preventDefault();
                        handleFooterNav(link.path);
                      }}
                      className="group inline-flex items-center gap-1.5 text-[13.5px] text-emerald-50/90 hover:text-[#84E147] transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-emerald-200/80 group-hover:text-[#84E147] shrink-0" />
                      <span>{t(link.labelBn, link.labelEn, lang)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Col 3: Social Media */}
          {showSocial && socialItems.length > 0 && (
            <div className="lg:col-span-2 px-6 border-r border-white/20 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 mb-3">
                <Send className="w-4 h-4 text-[#84E147] shrink-0" />
                <h3 className="text-[14.5px] font-bold text-white whitespace-nowrap">
                  {lang === 'bn' ? 'আমাদের সাথে থাকুন' : 'Stay Connected'}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {socialItems.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="rounded-full transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#84E147] shadow-sm"
                  >
                    {item.icon}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Col 4: Vertical 4-Row Trust Section */}
          {showTrust && (
            <div className="lg:col-span-3 pl-7 flex flex-col justify-center">
              <div className="divide-y divide-white/20">
                {trustItems.map(({ key, Icon, label }) => (
                  <div key={key} className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3">
                    <Icon className="w-5 h-5 text-[#84E147] stroke-[1.9] shrink-0" />
                    <span className="text-[13.5px] font-semibold text-white">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Divider Above Bottom Wave */}
      <div className="hidden lg:block max-w-7xl mx-auto px-6 mt-5">
        <div className="border-t border-white/20" />
      </div>

      {/* Bottom Green Wave with Centered Sprout */}
      <div className="relative mt-4 sm:mt-5" aria-hidden="true">
        <svg
          viewBox="0 0 1440 76"
          preserveAspectRatio="none"
          className="block w-full h-11 sm:h-14"
        >
          {/* Right mid-green wave sweeping smoothly from center valley to right edge */}
          <path
            d="M680,62 C920,62 1180,22 1440,28 L1440,56 C1180,48 920,72 680,66 Z"
            fill="#3B9B2C"
          />
          {/* Left bright lime-green wave sweeping smoothly from left edge to center valley */}
          <path
            d="M0,40 C260,12 500,38 720,62 C740,64 760,65 780,65 C520,66 260,34 0,62 Z"
            fill="#7AD23F"
          />
        </svg>

        {/* Centered Sprout Emblem sitting on the wave valley */}
        <div className="absolute left-1/2 bottom-2.5 sm:bottom-3 -translate-x-1/2">
          <svg
            viewBox="0 0 64 52"
            className="w-10 h-8 sm:w-12 sm:h-10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)]"
          >
            {/* Stem */}
            <path
              d="M32 48 C32 34 32 28 32 22"
              stroke="#7AD23F"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            {/* Left Leaf */}
            <path
              d="M31 32 C17 30 10 20 12 10 C22 10 31 18 31 32 Z"
              fill="#6BC637"
            />
            {/* Right Leaf */}
            <path
              d="M33 28 C33 12 43 4 54 5 C53 18 45 27 33 28 Z"
              fill="#8CE24B"
            />
          </svg>
        </div>
      </div>

      {/* Copyright Bar (mobile pb-20 keeps clear of MobileBottomNav) */}
      {showCopyright && (
        <div className="max-w-7xl mx-auto px-4 pt-1 pb-20 md:pb-5 text-center">
          <p className="text-[11.5px] sm:text-xs font-medium text-emerald-50/90 tracking-[0.01em]">
            © {new Date().getFullYear()} {brandName}. {copyrightSuffix}
          </p>
        </div>
      )}
    </footer>
  );
};
