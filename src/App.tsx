import React, { Suspense, lazy, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BrandLogo } from './components/common/BrandLogo';
import { OfflineIndicator } from './components/common/PWAInstallControl';
import { SafeImage } from './components/common/SafeImage';
import { AccountPage } from './components/store/AccountPage';
import { CartDrawer } from './components/store/CartDrawer';
import { CatalogPage } from './components/store/CatalogPage';
import { CheckoutPage } from './components/store/CheckoutPage';
import { Footer } from './components/store/Footer';
import { Header } from './components/store/Header';
import { HomePage } from './components/store/HomePage';
import { MobileBottomNav } from './components/store/MobileBottomNav';
import { ProductDetailPage } from './components/store/ProductDetailPage';
import {
  AboutPage,
  ContactPage,
  DeliveryPaymentPage,
  GuidesPage,
  NotFoundPage,
  PolicyViewPage,
} from './components/store/SecondaryPages';
import { TrackOrderPage } from './components/store/TrackOrderPage';
import { WishlistPage } from './components/store/WishlistPage';
import { StoreProvider, useStore } from './context/StoreContext';
import { initTrackingScripts, trackPageView } from './utils/analytics';
import { t } from './utils/formatters';
import { isAdminRouteAllowed } from './utils/navigation';
import { getEffectivePrice } from './utils/pricing';
import { resolveProductRoute } from './utils/productRouting';
import { updateDocumentSeo } from './utils/seo';
import { isWithinSchedule } from './utils/storefrontConfig';

const AdminShell =
  import.meta.env.VITE_APP_MODE === 'store'
    ? () => null
    : lazy(() =>
        import('./components/admin/AdminShell').then((m) => ({ default: m.AdminShell }))
      );

const StorePromoPopup: React.FC = () => {
  const { state, storefrontConfig, lang, navigate } = useStore();
  const [open, setOpen] = useState(false);
  const popupCfg = storefrontConfig.popup;
  const enabled = Boolean(state.settings.popupEnabled);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setOpen(false);
      return;
    }
    if (!isWithinSchedule(popupCfg.startDate, popupCfg.endDate)) return;

    const isMobile = window.innerWidth < 768;
    if (isMobile && !popupCfg.showMobile) return;
    if (!isMobile && !popupCfg.showDesktop) return;

    const storageKey = 'shbd_promo_popup_seen_v2';
    if (popupCfg.frequency === 'once_session' && window.sessionStorage.getItem(storageKey) === '1') {
      return;
    }
    if (popupCfg.frequency === 'once_day') {
      const last = Number(window.localStorage.getItem(storageKey) || '0');
      if (Date.now() - last < 24 * 60 * 60 * 1000) return;
    }

    const delayMs = Math.max(0, (popupCfg.delaySeconds ?? 8) * 1000);
    const timer = window.setTimeout(() => {
      setOpen(true);
      if (popupCfg.frequency === 'once_session') {
        window.sessionStorage.setItem(storageKey, '1');
      } else if (popupCfg.frequency === 'once_day') {
        window.localStorage.setItem(storageKey, String(Date.now()));
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    enabled,
    popupCfg.delaySeconds,
    popupCfg.endDate,
    popupCfg.frequency,
    popupCfg.showDesktop,
    popupCfg.showMobile,
    popupCfg.startDate,
  ]);

  if (!open || !enabled) return null;

  const title = t(state.settings.popupTitleBn, state.settings.popupTitleEn, lang);
  const body = t(state.settings.popupBodyBn, state.settings.popupBodyEn, lang);
  const btnText = t(popupCfg.buttonTextBn, popupCfg.buttonTextEn, lang);
  const showCoupon =
    storefrontConfig.checkout.couponSystemEnabled && Boolean(state.settings.popupCouponCode?.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Promotion'}
    >
      <div
        className="relative w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-emerald-900/15"
        style={{ backgroundColor: popupCfg.bgColor || '#FFFFFF' }}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close popup"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 text-slate-700 hover:bg-white shadow flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>

        {popupCfg.image && (
          <div className="aspect-[16/9] w-full bg-[#ECFDF5] overflow-hidden">
            <SafeImage src={popupCfg.image} alt={title} width={640} />
          </div>
        )}

        <div className="p-5 text-center space-y-2.5">
          {title && <h2 className="text-lg font-extrabold text-[#083E1E]">{title}</h2>}
          {body && <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{body}</p>}
          {showCoupon && (
            <div className="inline-block px-3 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 font-mono-num text-xs font-extrabold">
              {state.settings.popupCouponCode}
            </div>
          )}
          <div className="pt-1 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (popupCfg.buttonLink) navigate(popupCfg.buttonLink);
              }}
              className="btn-shimmer-emerald h-10 px-6 rounded-xl text-xs sm:text-sm font-extrabold"
            >
              {btnText || (lang === 'bn' ? 'অফার দেখুন' : 'Explore Offer')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { appMode, currentPath, state, lang, toast, isInitialSyncPending } = useStore();
  const cleanPath = currentPath.split('?')[0] || '/';
  const isAdminRoute = isAdminRouteAllowed(appMode, cleanPath);

  useEffect(() => {
    if (isAdminRoute) return;
    initTrackingScripts(state.settings);
  }, [
    isAdminRoute,
    state.settings.metaPixelEnabled,
    state.settings.metaPixelId,
    state.settings.ga4Enabled,
    state.settings.ga4Id,
    state.settings.gtmEnabled,
    state.settings.gtmId,
  ]);

  useEffect(() => {
    if (isAdminRoute) return;
    trackPageView(currentPath, state.settings);
  }, [isAdminRoute, currentPath, state.settings]);

  useEffect(() => {
    const activeBrandName = t(state.settings.brandNameBn, state.settings.brandNameEn, lang);
    const adminBrandName = state.settings.brandNameEn || state.settings.brandNameBn;
    const logoUrl = state.settings.logoUrl;
    const faviconUrl = state.settings.faviconUrl || state.settings.logoUrl;

    if (isAdminRoute) {
      updateDocumentSeo({
        title: `${adminBrandName} – Admin Panel`,
        description: `Merchant administration console for ${adminBrandName}.`,
        canonicalPath: '/admin',
        siteName: adminBrandName,
        logoUrl,
        faviconUrl,
        noIndex: true,
      });
      return;
    }

    if (cleanPath.startsWith('/product/')) {
      const rawSlug = cleanPath.replace('/product/', '');
      const resolution = resolveProductRoute(rawSlug, state.products);
      const prod = resolution.product;
      if (prod) {
        const category = state.categories.find((c) => c.id === prod.categoryId);
        const approvedReviews = state.reviews.filter(
          (r) => r.productId === prod.id && r.status === 'Approved'
        );
        const ratingValue =
          approvedReviews.length > 0
            ? approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length
            : undefined;
        const productName = t(prod.nameBn, prod.nameEn, lang);
        updateDocumentSeo({
          title: prod.seoTitle || `${productName} | ${activeBrandName}`,
          description: prod.seoDescription || t(prod.descriptionBn, prod.descriptionEn, lang),
          canonicalPath: `/product/${prod.slug}`,
          siteName: activeBrandName,
          logoUrl,
          faviconUrl,
          ogType: 'product',
          ogImage: prod.images[0] || logoUrl,
          ogImageAlt: productName,
          productSchema: {
            name: productName,
            sku: prod.sku,
            price: getEffectivePrice(prod),
            currency: 'BDT',
            inStock: prod.stockQty > 0,
            image: prod.images[0] || logoUrl,
            brand: activeBrandName,
            category: category ? t(category.nameBn, category.nameEn, lang) : undefined,
            ratingValue,
            reviewCount: approvedReviews.length || undefined,
          },
        });
        return;
      }

      if (!isInitialSyncPending) {
        updateDocumentSeo({
          title: `${lang === 'bn' ? 'প্রোডাক্ট পাওয়া যায়নি' : 'Product Not Found'} | ${activeBrandName}`,
          description:
            lang === 'bn'
              ? 'আপনি যে প্রোডাক্টটি খুঁজছেন তা বর্তমানে উপলব্ধ নয়।'
              : 'The product you requested is currently unavailable.',
          canonicalPath: cleanPath,
          siteName: activeBrandName,
          logoUrl,
          faviconUrl,
          noIndex: true,
        });
        return;
      }
    }

    const noIndex = cleanPath === '/account' || cleanPath === '/checkout' || cleanPath === '/wishlist';
    updateDocumentSeo({
      title: `${activeBrandName} – ${t(
        state.settings.taglineBn,
        state.settings.taglineEn,
        lang
      )}`,
      description: t(state.settings.footerAboutBn, state.settings.footerAboutEn, lang),
      canonicalPath: cleanPath,
      siteName: activeBrandName,
      logoUrl,
      faviconUrl,
      ogType: 'website',
      ogImage: logoUrl,
      noIndex,
    });
  }, [
    isAdminRoute,
    cleanPath,
    state.products,
    state.categories,
    state.reviews,
    state.settings,
    lang,
    isInitialSyncPending,
  ]);

  if (isAdminRoute) {
    return (
      <>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#F2F7F4] text-sm text-slate-600">
              Loading Admin Console...
            </div>
          }
        >
          <AdminShell />
        </Suspense>
        <OfflineIndicator />
        {toast && (
          <div
            role="status"
            className={`fixed bottom-16 md:bottom-5 right-4 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-lg ${
              toast.tone === 'error'
                ? 'bg-red-600'
                : toast.tone === 'success'
                  ? 'bg-[#0F4C2F]'
                  : 'bg-slate-900'
            }`}
          >
            {toast.message}
          </div>
        )}
      </>
    );
  }

  if (state.settings.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[#F3F8F4] flex items-center justify-center p-4 text-center">
        <div className="max-w-md shbd-band-mint rounded-2xl p-6 sm:p-8 space-y-3 flex flex-col items-center shadow-sm">
          <BrandLogo size="lg" />
          <h1 className="text-xl font-bold text-[#0B5B2A]">
            {t(state.settings.brandNameBn, state.settings.brandNameEn, lang)}
          </h1>
          <p className="text-sm text-slate-700">
            {t(state.settings.maintenanceMessageBn, state.settings.maintenanceMessageEn, lang)}
          </p>
        </div>
      </div>
    );
  }

  const renderStorePage = () => {
    if (cleanPath === '/' || cleanPath === '') return <HomePage />;
    if (cleanPath === '/catalog') return <CatalogPage />;
    if (cleanPath.startsWith('/category/')) {
      return <CatalogPage categorySlug={cleanPath.replace('/category/', '')} />;
    }
    if (cleanPath.startsWith('/product/')) {
      return <ProductDetailPage slug={cleanPath.replace('/product/', '')} />;
    }
    if (cleanPath === '/checkout' || cleanPath === '/cart') return <CheckoutPage />;
    if (cleanPath === '/track-order') return <TrackOrderPage />;
    if (cleanPath === '/account') return <AccountPage />;
    if (cleanPath === '/wishlist') return <WishlistPage />;
    if (cleanPath === '/about') return <AboutPage />;
    if (cleanPath === '/delivery-payment') return <DeliveryPaymentPage />;
    if (cleanPath === '/guides') return <GuidesPage />;
    if (cleanPath === '/contact') return <ContactPage />;
    if (cleanPath.startsWith('/policy/')) {
      return <PolicyViewPage slug={cleanPath.replace('/policy/', '')} />;
    }
    return <NotFoundPage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sh-canvas,#F3F8F4)] text-slate-900">
      <Header />
      <div className="flex-1">{renderStorePage()}</div>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
      <StorePromoPopup />
      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          className={`shbd-toast fixed bottom-16 md:bottom-5 right-3 sm:right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-xl border border-white/15 ${
            toast.tone === 'error'
              ? 'bg-gradient-to-r from-rose-600 to-red-600'
              : toast.tone === 'success'
                ? 'bg-gradient-to-r from-[#127337] to-[#084C24]'
                : 'bg-gradient-to-r from-slate-800 to-slate-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
