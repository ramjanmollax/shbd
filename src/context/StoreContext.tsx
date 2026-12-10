import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyOrderStatusTransition,
  buildGasSyncPayload,
  callGasApi,
  createSupportMessageLocal,
  createVerifiedReviewLocal,
  loadLocalStoreState,
  markPublicCacheFresh,
  saveLocalStoreState,
  submitOrderTransaction,
  syncAdminAction,
} from '../services/apiClient';
import { normalizeGasSnapshot, type RawGasSnapshot } from '../utils/gasMapper';
import type {
  AdminRole,
  CartItem,
  CheckoutPayload,
  Lang,
  Order,
  OrderStatus,
  Product,
  SavedAddress,
  StorefrontMasterConfig,
  StoreStateSnapshot,
} from '../types/ecommerce';
import {
  createPreviewAdminCredential,
  loadPreviewAdminCredential,
  savePreviewAdminCredential,
  verifyPreviewAdminCredential,
} from '../utils/adminAuth';
import { trackStoreEvent } from '../utils/analytics';
import { captureCurrentUrlAttribution } from '../utils/attribution';
import {
  calculateCartTotals,
  getCartItemKey,
  resolveProductPricing,
  type PriceBreakdown,
} from '../utils/pricing';
import { mergeStorefrontConfig } from '../utils/storefrontConfig';

interface CustomerSession {
  id: string;
  name: string;
  email: string;
  phone?: string;
  idToken?: string;
}

interface AdminSession {
  email: string;
  name: string;
  role: AdminRole;
  idToken: string;
  expiresAt: number;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  appMode: 'combined' | 'store' | 'admin';
  state: StoreStateSnapshot;
  storefrontConfig: StorefrontMasterConfig;
  lang: Lang;
  setLang: (lang: Lang) => void;
  currentPath: string;
  navigate: (path: string) => void;
  replaceRoute: (path: string) => void;
  cart: CartItem[];
  wishlist: string[];
  recentSearches: string[];
  appliedCouponCode: string;
  setAppliedCouponCode: (code: string) => void;
  selectedDistrict: string;
  setSelectedDistrict: (district: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (productId: string, qty?: number, openDrawer?: boolean, packageId?: string) => void;
  updateCartQty: (productId: string, qty: number, packageId?: string) => void;
  removeFromCart: (productId: string, packageId?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  addRecentSearch: (term: string) => void;
  cartCount: number;
  cartTotals: PriceBreakdown;
  placeOrder: (payload: Omit<CheckoutPayload, 'items'>) => Promise<{ ok: boolean; order?: Order; error?: string }>;
  lastConfirmedOrder: Order | null;
  setLastConfirmedOrder: (order: Order | null) => void;
  customerSession: CustomerSession | null;
  signInCustomerDemo: (name: string, email: string, phone: string, idToken?: string) => void;
  signOutCustomer: () => void;
  saveCustomerAddress: (addr: Omit<SavedAddress, 'id' | 'customerId' | 'createdAt' | 'updatedAt'>) => void;
  deleteCustomerAddress: (id: string) => void;
  adminSession: AdminSession | null;
  signInAdminWithGoogle: (idToken: string) => Promise<{ ok: boolean; error?: string }>;
  claimPreviewAdmin: (email: string, passphrase: string) => Promise<{ ok: boolean; error?: string }>;
  signInAdminPreview: (email: string, passphrase: string) => Promise<{ ok: boolean; error?: string }>;
  signOutAdmin: () => void;
  updateStoreState: (updater: (prev: StoreStateSnapshot) => StoreStateSnapshot) => void;
  changeOrderStatus: (orderId: string, nextStatus: OrderStatus, note?: string) => void;
  syncAdminMutation: (
    action: string,
    payload: Record<string, unknown>,
    options?: { silent?: boolean; successToast?: string }
  ) => Promise<boolean>;
  pushSnapshotToSheet: () => Promise<boolean>;
  submitReview: (params: { orderNumber: string; phone: string; productId: string; rating: number; comment: string }) => { ok: boolean; error?: string };
  submitSupport: (params: { name: string; phone: string; email?: string; subject: string; message: string }) => { ok: boolean; error?: string };
  refreshFromGas: () => Promise<boolean>;
  isSyncing: boolean;
  isInitialSyncPending: boolean;
  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  activeProducts: Product[];
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'shbd_cart_v1';
const WISHLIST_KEY = 'shbd_wishlist_v1';
const RECENT_SEARCH_KEY = 'shbd_recent_searches_v1';
const LANG_KEY = 'shbd_lang_v1';
const CUSTOMER_KEY = 'shbd_customer_session_v1';

function detectAppMode(): 'combined' | 'store' | 'admin' {
  const envMode = import.meta.env.VITE_APP_MODE;
  if (envMode === 'store' || envMode === 'admin') return envMode;
  if (typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')) {
    return 'admin';
  }
  return 'combined';
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const appMode = detectAppMode();
  const [state, setState] = useState<StoreStateSnapshot>(() => loadLocalStoreState());
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === 'undefined') return 'bn';
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'bn';
  });

  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    const p = `${window.location.pathname || '/'}${window.location.search || ''}`;
    if (appMode === 'admin' && !window.location.pathname.startsWith('/admin')) return '/admin';
    return p;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(window.localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(window.localStorage.getItem(WISHLIST_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(window.localStorage.getItem(RECENT_SEARCH_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [appliedCouponCode, setAppliedCouponCode] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Dhaka');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<Order | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isInitialSyncPending, setIsInitialSyncPending] = useState<boolean>(() =>
    Boolean(state.settings.gasApiUrl?.trim())
  );
  const [toast, setToast] = useState<ToastState | null>(null);

  const [customerSession, setCustomerSession] = useState<CustomerSession | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(CUSTOMER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Admin session is kept strictly in memory (never localStorage) for security
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_KEY, next);
      document.documentElement.lang = next;
    }
  }, []);

  const navigate = useCallback(
    (path: string) => {
      const target = appMode === 'admin' && !path.startsWith('/admin') ? '/admin' : path;
      setCurrentPath(target);
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', target);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [appMode]
  );

  const replaceRoute = useCallback(
    (path: string) => {
      const target = appMode === 'admin' && !path.startsWith('/admin') ? '/admin' : path;
      setCurrentPath(target);
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', target);
      }
    },
    [appMode]
  );

  useEffect(() => {
    captureCurrentUrlAttribution();
    const onPopState = () => {
      setCurrentPath(`${window.location.pathname || '/'}${window.location.search || ''}`);
      captureCurrentUrlAttribution();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    captureCurrentUrlAttribution();
  }, [currentPath]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }
  }, [cart]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    }
  }, [wishlist]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(recentSearches));
    }
  }, [recentSearches]);

  const storefrontConfig = useMemo(
    () => mergeStorefrontConfig(state.settings.storefrontConfig),
    [state.settings.storefrontConfig]
  );

  // Clear applied coupon automatically if coupon system is disabled in Admin Panel
  useEffect(() => {
    if (!storefrontConfig.checkout.couponSystemEnabled && appliedCouponCode) {
      setAppliedCouponCode('');
    }
  }, [storefrontConfig.checkout.couponSystemEnabled, appliedCouponCode]);

  // Apply safe clamped Appearance Manager CSS variables to document root
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const ap = storefrontConfig.appearance;
    const root = document.documentElement;
    root.style.setProperty('--sh-primary', ap.primaryColor);
    root.style.setProperty('--sh-secondary', ap.secondaryColor);
    root.style.setProperty('--sh-accent', ap.accentColor);
    root.style.setProperty('--sh-canvas', ap.canvasBg);
    root.style.setProperty('--sh-card', ap.cardBg);
    root.style.setProperty('--sh-pastel', ap.pastelBg);
    root.style.setProperty('--sh-text', ap.textColor);
    root.style.setProperty('--sh-heading', ap.headingColor);
    root.style.setProperty('--sh-border', ap.borderColor);
    root.style.setProperty('--sh-font-scale', String(ap.fontScale));
    const radiusMap = { sm: '0.5rem', md: '0.875rem', lg: '1.125rem', xl: '1.5rem' } as const;
    root.style.setProperty('--sh-radius', radiusMap[ap.borderRadius] || '0.875rem');
    root.dataset.animations = ap.animationsEnabled ? 'on' : 'off';
    root.dataset.shimmer = ap.shimmerEnabled ? 'on' : 'off';
  }, [storefrontConfig.appearance]);

  const activeProducts = useMemo(
    () => state.products.filter((p) => !p.isArchived && p.isVisible),
    [state.products]
  );

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);

  const cartTotals = useMemo(
    () =>
      calculateCartTotals({
        items: cart,
        products: state.products,
        district: selectedDistrict,
        zones: state.deliveryZones,
        coupons: state.coupons,
        couponCode: storefrontConfig.checkout.couponSystemEnabled ? appliedCouponCode : '',
        couponSystemEnabled: storefrontConfig.checkout.couponSystemEnabled,
        globalFreeDeliveryThreshold: state.settings.freeDeliveryThreshold,
        nationwideDeliveryCharge: storefrontConfig.checkout.nationwideDeliveryCharge,
        freeDeliveryEnabled: storefrontConfig.checkout.freeDeliveryEnabled,
        deliveryServiceEnabled: storefrontConfig.checkout.deliveryServiceEnabled,
      }),
    [
      cart,
      state.products,
      selectedDistrict,
      state.deliveryZones,
      state.coupons,
      appliedCouponCode,
      state.settings.freeDeliveryThreshold,
      storefrontConfig.checkout,
    ]
  );

  const addToCart = useCallback(
    (productId: string, qty = 1, openDrawer = true, packageId?: string) => {
      const prod = state.products.find((p) => p.id === productId);
      if (!prod || prod.stockQty <= 0) {
        showToast(lang === 'bn' ? 'দুঃখিত, পণ্যটি স্টকে নেই' : 'Sorry, out of stock', 'error');
        return;
      }
      const resolved = resolveProductPricing(prod, packageId);
      const validPackageId = resolved.packageOption?.id;
      const targetKey = getCartItemKey(productId, validPackageId);
      const maxUnits = Math.max(1, Math.floor(prod.stockQty / resolved.packCount));

      setCart((prev) => {
        const existing = prev.find((i) => getCartItemKey(i.productId, i.packageId) === targetKey);
        const nextQty = Math.min(maxUnits, (existing?.quantity ?? 0) + qty);
        if (existing) {
          return prev.map((i) =>
            getCartItemKey(i.productId, i.packageId) === targetKey ? { ...i, quantity: nextQty } : i
          );
        }
        return [
          ...prev,
          validPackageId ? { productId, quantity: nextQty, packageId: validPackageId } : { productId, quantity: nextQty },
        ];
      });
      trackStoreEvent(
        'AddToCart',
        {
          content_type: 'product',
          content_ids: [prod.id],
          contents: [
            {
              id: prod.id,
              quantity: qty,
              item_price: resolved.unitPrice,
            },
          ],
          content_name: prod.nameEn,
          num_items: qty,
          value: resolved.unitPrice * qty,
          currency: 'BDT',
        },
        state.settings
      );
      if (openDrawer) {
        setIsCartOpen(true);
      } else {
        showToast(lang === 'bn' ? 'কার্টে যোগ হয়েছে' : 'Added to cart', 'success');
      }
    },
    [state.products, state.settings, lang, showToast]
  );

  const updateCartQty = useCallback(
    (productId: string, qty: number, packageId?: string) => {
      const prod = state.products.find((p) => p.id === productId);
      const targetKey = getCartItemKey(productId, packageId);
      if (qty <= 0) {
        setCart((prev) => prev.filter((i) => getCartItemKey(i.productId, i.packageId) !== targetKey));
        return;
      }
      const resolved = prod ? resolveProductPricing(prod, packageId) : null;
      const maxUnits =
        prod && resolved ? Math.max(1, Math.floor(prod.stockQty / resolved.packCount)) : qty;
      const capped = Math.min(maxUnits, qty);
      setCart((prev) =>
        prev.map((i) =>
          getCartItemKey(i.productId, i.packageId) === targetKey ? { ...i, quantity: capped } : i
        )
      );
    },
    [state.products]
  );

  const removeFromCart = useCallback((productId: string, packageId?: string) => {
    const targetKey = getCartItemKey(productId, packageId);
    setCart((prev) => prev.filter((i) => getCartItemKey(i.productId, i.packageId) !== targetKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode('');
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
        showToast(
          exists
            ? lang === 'bn'
              ? 'উইশলিস্ট থেকে সরানো হয়েছে'
              : 'Removed from wishlist'
            : lang === 'bn'
              ? 'উইশলিস্টে সংরক্ষিত হয়েছে'
              : 'Saved to wishlist',
          'info'
        );
        return next;
      });
    },
    [lang, showToast]
  );

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((t) => t !== clean)].slice(0, 6));
  }, []);

  const placeOrder = useCallback(
    async (payload: Omit<CheckoutPayload, 'items'>) => {
      const fullPayload: CheckoutPayload = {
        ...payload,
        items: cart,
        customerId: customerSession?.id,
      };
      const result = await submitOrderTransaction(state, fullPayload);
      if (!result.ok || !result.order) {
        return { ok: false, error: result.error };
      }
      if (result.nextState) {
        setState(result.nextState);
      }
      setLastConfirmedOrder(result.order);
      clearCart();
      const dedupeKey = `shbd_purchase_tracked_${result.order.orderNumber}`;
      const alreadyTracked =
        storefrontConfig.marketing.dedupePurchaseEvents &&
        typeof window !== 'undefined' &&
        window.sessionStorage.getItem(dedupeKey) === '1';
      if (!alreadyTracked) {
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(dedupeKey, '1');
        }
        trackStoreEvent(
          'Purchase',
          {
            transaction_id: result.order.orderNumber,
            content_type: 'product',
            content_ids: Array.from(new Set(result.order.items.map((item) => item.productId))),
            contents: result.order.items.map((item) => ({
              id: item.productId,
              quantity: item.quantity,
              item_price: item.unitPrice,
            })),
            num_items: result.order.items.reduce((sum, item) => sum + item.quantity, 0),
            value: result.order.grandTotal,
            currency: 'BDT',
          },
          state.settings
        );
      }
      return { ok: true, order: result.order };
    },
    [cart, customerSession, state, clearCart, storefrontConfig.marketing.dedupePurchaseEvents]
  );

  const signInCustomerDemo = useCallback(
    (name: string, email: string, phone: string, idToken?: string) => {
      const session: CustomerSession = {
        id: `cust_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        name,
        email,
        phone,
        idToken,
      };
      setCustomerSession(session);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(CUSTOMER_KEY, JSON.stringify(session));
      }
      showToast(lang === 'bn' ? 'সফলভাবে সাইন ইন হয়েছে' : 'Signed in successfully', 'success');
    },
    [lang, showToast]
  );

  const signOutCustomer = useCallback(() => {
    setCustomerSession(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(CUSTOMER_KEY);
    }
    showToast(lang === 'bn' ? 'সাইন আউট সম্পন্ন হয়েছে' : 'Signed out', 'info');
  }, [lang, showToast]);

  const commitState = useCallback((updater: (prev: StoreStateSnapshot) => StoreStateSnapshot) => {
    setState((prev) => {
      const next = updater(prev);
      saveLocalStoreState(next);
      return next;
    });
  }, []);

  const updateStoreState = useCallback(
    (updater: (prev: StoreStateSnapshot) => StoreStateSnapshot) => {
      if (!adminSession || adminSession.expiresAt <= Date.now()) {
        showToast(
          lang === 'bn'
            ? 'অনুমোদিত অ্যাডমিন সেশন প্রয়োজন।'
            : 'Administrator authentication required.',
          'error'
        );
        return;
      }
      commitState(updater);
    },
    [adminSession, commitState, lang, showToast]
  );

  const saveCustomerAddress = useCallback(
    (addr: Omit<SavedAddress, 'id' | 'customerId' | 'createdAt' | 'updatedAt'>) => {
      if (!customerSession) return;
      const now = new Date().toISOString();
      const newAddr: SavedAddress = {
        ...addr,
        id: `addr_${Date.now().toString(36)}`,
        customerId: customerSession.id,
        createdAt: now,
        updatedAt: now,
      };
      commitState((prev) => ({
        ...prev,
        addresses: [
          newAddr,
          ...prev.addresses.map((a) =>
            addr.isDefault && a.customerId === customerSession.id ? { ...a, isDefault: false } : a
          ),
        ],
      }));
      showToast(lang === 'bn' ? 'ঠিকানা সংরক্ষিত হয়েছে' : 'Address saved', 'success');
    },
    [customerSession, commitState, lang, showToast]
  );

  const deleteCustomerAddress = useCallback(
    (id: string) => {
      if (!customerSession) return;
      commitState((prev) => ({
        ...prev,
        addresses: prev.addresses.filter(
          (a) => !(a.id === id && a.customerId === customerSession.id)
        ),
      }));
    },
    [customerSession, commitState]
  );

  const signInAdminWithGoogle = useCallback(
    async (idToken: string): Promise<{ ok: boolean; error?: string }> => {
      if (!state.settings.gasApiUrl) {
        return {
          ok: false,
          error: 'Google Apps Script backend URL is required to verify Google ID tokens on the server.',
        };
      }
      const res = await callGasApi<
        RawGasSnapshot & {
          admin?: { email: string; name: string; role: AdminRole };
        }
      >(state.settings.gasApiUrl, 'POST', 'adminBootstrap', {}, idToken);

      if (!res.ok || !res.data?.admin) {
        return {
          ok: false,
          error: res.error?.message || 'Server rejected administrator authorization.',
        };
      }

      const { admin, ...remoteSnapshot } = res.data;
      commitState((prev) => {
        const normalized = normalizeGasSnapshot(remoteSnapshot, prev, true);
        return {
          ...prev,
          ...normalized,
          settings: normalized.settings ?? prev.settings,
        };
      });

      setAdminSession({
        email: admin.email,
        name: admin.name,
        role: admin.role,
        idToken,
        expiresAt: Date.now() + 8 * 60 * 60 * 1000,
      });
      return { ok: true };
    },
    [state.settings.gasApiUrl, commitState]
  );

  const claimPreviewAdmin = useCallback(
    async (email: string, passphrase: string): Promise<{ ok: boolean; error?: string }> => {
      if (state.settings.gasApiUrl || state.settings.googleClientId) {
        return {
          ok: false,
          error: 'Local preview claim is disabled when backend OAuth is configured.',
        };
      }
      if (loadPreviewAdminCredential()) {
        return {
          ok: false,
          error: 'An administrator credential is already configured for this browser.',
        };
      }
      try {
        const cred = await createPreviewAdminCredential(email, passphrase);
        savePreviewAdminCredential(cred);
        setAdminSession({
          email: cred.email,
          name: cred.name,
          role: 'owner',
          idToken: '',
          expiresAt: Date.now() + 8 * 60 * 60 * 1000,
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to configure admin credential.',
        };
      }
    },
    [state.settings.gasApiUrl, state.settings.googleClientId]
  );

  const signInAdminPreview = useCallback(
    async (email: string, passphrase: string): Promise<{ ok: boolean; error?: string }> => {
      if (state.settings.gasApiUrl || state.settings.googleClientId) {
        return {
          ok: false,
          error: 'Use Google Sign-In when backend authentication is active.',
        };
      }
      const stored = loadPreviewAdminCredential();
      const valid = await verifyPreviewAdminCredential(email, passphrase, stored);
      if (!valid || !stored) {
        return {
          ok: false,
          error: 'Invalid administrator email or passphrase.',
        };
      }
      setAdminSession({
        email: stored.email,
        name: stored.name,
        role: stored.role,
        idToken: '',
        expiresAt: Date.now() + 8 * 60 * 60 * 1000,
      });
      return { ok: true };
    },
    [state.settings.gasApiUrl, state.settings.googleClientId]
  );

  const signOutAdmin = useCallback(() => {
    setAdminSession(null);
  }, []);

  const refreshFromGas = useCallback(async () => {
    const gasUrl = state.settings.gasApiUrl?.trim();
    if (!gasUrl) {
      markPublicCacheFresh();
      return true;
    }
    setIsSyncing(true);
    try {
      const hasAdminToken = Boolean(adminSession?.idToken && adminSession.expiresAt > Date.now());
      if (hasAdminToken && adminSession) {
        const res = await callGasApi<RawGasSnapshot>(
          gasUrl,
          'POST',
          'adminBootstrap',
          {},
          adminSession.idToken
        );
        if (res.ok && res.data) {
          commitState((prev) => {
            const normalized = normalizeGasSnapshot(res.data!, prev, true);
            return {
              ...prev,
              ...normalized,
              settings: normalized.settings ?? prev.settings,
            };
          });
          markPublicCacheFresh();
          return true;
        }
        return false;
      }

      const res = await callGasApi<RawGasSnapshot>(gasUrl, 'GET', 'publicBootstrap');
      if (res.ok && res.data) {
        commitState((prev) => {
          const normalized = normalizeGasSnapshot(res.data!, prev, false);
          return {
            ...prev,
            ...normalized,
            settings: normalized.settings ?? prev.settings,
          };
        });
        markPublicCacheFresh();
        return true;
      }
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [state.settings.gasApiUrl, adminSession, commitState]);

  const initialHydratedRef = useRef(false);
  useEffect(() => {
    if (initialHydratedRef.current) return;
    initialHydratedRef.current = true;
    if (state.settings.gasApiUrl?.trim()) {
      void refreshFromGas().finally(() => setIsInitialSyncPending(false));
    } else {
      setIsInitialSyncPending(false);
    }
  }, [state.settings.gasApiUrl, refreshFromGas]);

  const syncAdminMutation = useCallback(
    async (
      action: string,
      payload: Record<string, unknown>,
      options?: { silent?: boolean; successToast?: string }
    ): Promise<boolean> => {
      const gasUrl = state.settings.gasApiUrl?.trim();
      if (!gasUrl || !adminSession?.idToken) {
        return true;
      }
      const res = await syncAdminAction(gasUrl, adminSession.idToken, action, payload);
      if (!res.ok) {
        if (!options?.silent) {
          showToast(
            res.error?.message || 'Google Sheets sync failed. Check backend permissions.',
            'error'
          );
        }
        return false;
      }
      if (options?.successToast) {
        showToast(options.successToast, 'success');
      }
      return true;
    },
    [state.settings.gasApiUrl, adminSession, showToast]
  );

  const pushSnapshotToSheet = useCallback(async (): Promise<boolean> => {
    const gasUrl = state.settings.gasApiUrl?.trim();
    if (!gasUrl || !adminSession?.idToken) {
      showToast('Configure Google Apps Script URL and sign in with Google first.', 'error');
      return false;
    }
    setIsSyncing(true);
    try {
      const payload = buildGasSyncPayload(state);
      const res = await syncAdminAction<{ syncedTabs?: string[] }>(
        gasUrl,
        adminSession.idToken,
        'syncSnapshotToSheet',
        payload
      );
      if (!res.ok) {
        showToast(res.error?.message || 'Failed to sync catalog to Google Sheet', 'error');
        return false;
      }
      showToast(
        `Synced to Google Sheet: ${(res.data?.syncedTabs || []).join(', ') || 'Success'}`,
        'success'
      );
      return true;
    } finally {
      setIsSyncing(false);
    }
  }, [state, adminSession, showToast]);

  const changeOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus, note?: string) => {
      if (!adminSession || adminSession.expiresAt <= Date.now()) {
        showToast(
          lang === 'bn'
            ? 'অর্ডার আপডেট করতে অ্যাডমিন লগইন আবশ্যক।'
            : 'Administrator sign-in required to update orders.',
          'error'
        );
        return;
      }
      const actor = adminSession.email;
      setState((prev) => applyOrderStatusTransition(prev, orderId, nextStatus, actor, note));
      showToast(
        lang === 'bn' ? `অর্ডার স্ট্যাটাস ${nextStatus} করা হয়েছে` : `Order updated to ${nextStatus}`,
        'success'
      );

      if (state.settings.gasApiUrl?.trim() && adminSession.idToken) {
        void syncAdminMutation(
          'updateOrder',
          {
            id: orderId,
            status: nextStatus,
            statusNote: note || '',
          },
          { silent: false }
        ).then((ok) => {
          if (!ok) void refreshFromGas();
        });
      }
    },
    [adminSession, lang, showToast, state.settings.gasApiUrl, syncAdminMutation, refreshFromGas]
  );

  const submitReview = useCallback(
    (params: { orderNumber: string; phone: string; productId: string; rating: number; comment: string }) => {
      const res = createVerifiedReviewLocal(state, params);
      if (!res.ok && !state.settings.gasApiUrl?.trim()) {
        return { ok: false, error: res.error };
      }
      if (res.nextState) setState(res.nextState);
      if (state.settings.gasApiUrl?.trim()) {
        void callGasApi(state.settings.gasApiUrl.trim(), 'POST', 'submitReview', params).then((remote) => {
          if (!remote.ok) {
            showToast(remote.error?.message || 'রিভিউ সার্ভারে জমা দেওয়া যায়নি।', 'error');
          }
        });
      }
      showToast(
        lang === 'bn'
          ? 'রিভিউ জমা হয়েছে। অ্যাডমিন অনুমোদনের পর প্রকাশিত হবে।'
          : 'Review submitted for moderation.',
        'success'
      );
      return { ok: true };
    },
    [state, lang, showToast]
  );

  const submitSupport = useCallback(
    (params: { name: string; phone: string; email?: string; subject: string; message: string }) => {
      const res = createSupportMessageLocal(state, params);
      if (!res.ok) return { ok: false, error: res.error };
      if (res.nextState) setState(res.nextState);
      if (state.settings.gasApiUrl?.trim()) {
        void callGasApi(state.settings.gasApiUrl.trim(), 'POST', 'submitContact', params).then((remote) => {
          if (!remote.ok) {
            showToast(remote.error?.message || 'বার্তা সার্ভারে পাঠানো যায়নি।', 'error');
          }
        });
      }
      showToast(lang === 'bn' ? 'আপনার বার্তা পাঠানো হয়েছে।' : 'Message sent to support.', 'success');
      return { ok: true };
    },
    [state, lang, showToast]
  );

  const value: StoreContextValue = {
    appMode,
    state,
    storefrontConfig,
    lang,
    setLang,
    currentPath,
    navigate,
    replaceRoute,
    cart,
    wishlist,
    recentSearches,
    appliedCouponCode,
    setAppliedCouponCode,
    selectedDistrict,
    setSelectedDistrict,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    toggleWishlist,
    addRecentSearch,
    cartCount,
    cartTotals,
    placeOrder,
    lastConfirmedOrder,
    setLastConfirmedOrder,
    customerSession,
    signInCustomerDemo,
    signOutCustomer,
    saveCustomerAddress,
    deleteCustomerAddress,
    adminSession,
    signInAdminWithGoogle,
    claimPreviewAdmin,
    signInAdminPreview,
    signOutAdmin,
    updateStoreState,
    changeOrderStatus,
    syncAdminMutation,
    pushSnapshotToSheet,
    submitReview,
    submitSupport,
    refreshFromGas,
    isSyncing,
    isInitialSyncPending,
    toast,
    showToast,
    activeProducts,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
