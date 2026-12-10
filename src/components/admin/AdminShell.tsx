import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  Palette,
  RefreshCw,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  getRoleLabel,
  hasAdminPermission,
  type AdminModulePermission,
} from '../../utils/storefrontConfig';
import { BrandLogo } from '../common/BrandLogo';
import { PWAInstallButton } from '../common/PWAInstallControl';
import { AdminAppearanceAndStorefront } from './AdminAppearanceAndStorefront';
import { AdminCmsAndSettings } from './AdminCmsAndSettings';
import { AdminCommerceAndMarketing } from './AdminCommerceAndMarketing';
import { AdminDashboard } from './AdminDashboard';
import { AdminLogin } from './AdminLogin';
import { AdminOperationsAndSystem } from './AdminOperationsAndSystem';
import { AdminOrders } from './AdminOrders';
import { AdminProducts } from './AdminProducts';

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'storefront'
  | 'appearance'
  | 'commerce'
  | 'cms'
  | 'operations';

interface NavItem {
  key: AdminTab;
  label: string;
  shortLabel: string;
  permission: AdminModulePermission;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const AdminShell: React.FC = () => {
  const { appMode, state, adminSession, signOutAdmin, refreshFromGas, isSyncing, navigate } =
    useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const pendingOrdersCount = useMemo(
    () => state.orders.filter((o) => o.status === 'Pending').length,
    [state.orders]
  );

  useEffect(() => {
    if (
      adminSession?.idToken &&
      state.settings.gasApiUrl?.trim() &&
      (activeTab === 'orders' || activeTab === 'dashboard' || activeTab === 'cms')
    ) {
      void refreshFromGas();
    }
  }, [activeTab, adminSession?.idToken, state.settings.gasApiUrl, refreshFromGas]);

  if (!adminSession) {
    return <AdminLogin />;
  }

  const allNavItems: NavItem[] = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      shortLabel: 'Home',
      permission: 'dashboard',
      icon: LayoutDashboard,
    },
    {
      key: 'orders',
      label: 'Orders',
      shortLabel: 'Orders',
      permission: 'orders',
      icon: ShoppingCart,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    {
      key: 'products',
      label: 'Products & Stock',
      shortLabel: 'Products',
      permission: 'products',
      icon: Package,
    },
    {
      key: 'storefront',
      label: 'Storefront Controls',
      shortLabel: 'Storefront',
      permission: 'storefront',
      icon: SlidersHorizontal,
    },
    {
      key: 'appearance',
      label: 'Appearance & Theme',
      shortLabel: 'Theme',
      permission: 'appearance',
      icon: Palette,
    },
    {
      key: 'commerce',
      label: 'Delivery, Pay & Promos',
      shortLabel: 'Commerce',
      permission: 'marketing',
      icon: CreditCard,
    },
    {
      key: 'cms',
      label: 'CMS, Reviews & CRM',
      shortLabel: 'CMS',
      permission: 'content',
      icon: LayoutTemplate,
    },
    {
      key: 'operations',
      label: 'Reports, Media & System',
      shortLabel: 'System',
      permission: 'reports',
      icon: Settings,
    },
  ];

  const navItems = allNavItems.filter((item) =>
    hasAdminPermission(adminSession.role, item.permission)
  );

  const activeItem = navItems.find((n) => n.key === activeTab) || navItems[0];
  const resolvedTab = activeItem?.key || 'dashboard';

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F2F7F4] flex overflow-x-hidden">
      {/* Desktop Dark Forest Green Sidebar */}
      <aside
        className={`hidden md:flex flex-col bg-gradient-to-b from-[#072B1B] via-[#0A3622] to-[#0D442B] text-white transition-all shrink-0 no-print shadow-xl ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="h-15 px-3.5 border-b border-white/10 flex items-center justify-between gap-2">
          {!collapsed ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size="sm" tone="dark" className="bg-white !rounded-xl shrink-0" />
              <div className="min-w-0">
                <p className="font-extrabold text-white text-sm leading-tight truncate">
                  {state.settings.brandNameEn || state.settings.brandNameBn}
                </p>
                <p className="text-[10px] text-emerald-200/80 font-semibold truncate">
                  Admin Control Center
                </p>
              </div>
            </div>
          ) : (
            <BrandLogo size="xs" tone="dark" className="bg-white !rounded-lg mx-auto" />
          )}
          <button
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-emerald-100/80 hover:bg-white/10 hover:text-white shrink-0"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Admin sidebar navigation" className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = resolvedTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectTab(item.key)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#082F19] shadow-md'
                    : 'text-emerald-50/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      active ? 'bg-[#082F19] text-amber-300' : 'bg-amber-400 text-[#082F19]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          {!collapsed && (
            <div className="px-2.5 py-2 rounded-xl bg-white/8 text-[11px] space-y-0.5">
              <p className="font-bold text-white truncate">{adminSession.name || adminSession.email}</p>
              <p className="text-emerald-200/80 truncate">{getRoleLabel(adminSession.role, 'en')}</p>
            </div>
          )}
          <button
            type="button"
            onClick={signOutAdmin}
            className="w-full flex items-center justify-center md:justify-start gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Android-App-Like Slide Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[84vw] bg-gradient-to-b from-[#072B1B] via-[#0A3622] to-[#0D442B] text-white h-full flex flex-col shadow-2xl">
            <div className="px-4 h-14 border-b border-white/12 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo size="sm" tone="dark" className="bg-white !rounded-xl shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white truncate">
                    {state.settings.brandNameEn}
                  </p>
                  <p className="text-[10.5px] text-emerald-200/80 truncate">
                    {getRoleLabel(adminSession.role, 'en')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-white/80 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = resolvedTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectTab(item.key)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold ${
                      active
                        ? 'bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#082F19]'
                        : 'text-emerald-50 hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-[#082F19] text-[10px] font-extrabold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-white/12 space-y-2">
              {appMode === 'combined' && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    navigate('/');
                  }}
                  className="w-full h-9 rounded-xl bg-white/12 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <span>View Storefront</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={signOutAdmin}
                className="w-full h-9 rounded-xl bg-rose-500/20 text-rose-100 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 bg-white/95 backdrop-blur-sm border-b border-emerald-900/10 px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30 no-print shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open admin menu"
              className="md:hidden w-9 h-9 rounded-xl bg-[#ECFDF5] border border-emerald-200 text-[#0A3622] flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#0A3622] truncate">
                <span className="truncate">{activeItem?.label || 'Dashboard'}</span>
              </div>
              <p className="hidden sm:block text-[10.5px] font-semibold text-emerald-700">
                {state.settings.gasApiUrl ? 'Google Sheets Live Sync' : 'Local Preview Mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => void refreshFromGas()}
              disabled={isSyncing}
              className="h-8 px-2.5 rounded-xl border border-emerald-900/15 bg-[#F5FBF7] hover:bg-emerald-100 text-xs font-bold text-[#0A3622] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            {appMode === 'combined' && (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="h-8 px-2.5 rounded-xl bg-[#0A3622] hover:bg-[#0F4C2F] text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span className="hidden sm:inline">Storefront</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* Active Workspace View */}
        <main className="flex-1 p-3 sm:p-5 lg:p-6 pb-20 md:pb-8 max-w-7xl w-full mx-auto">
          {resolvedTab === 'dashboard' && (
            <AdminDashboard onNavigateTab={(tab) => handleSelectTab(tab as AdminTab)} />
          )}
          {resolvedTab === 'orders' && <AdminOrders />}
          {resolvedTab === 'products' && <AdminProducts />}
          {resolvedTab === 'storefront' && <AdminAppearanceAndStorefront mode="storefront" />}
          {resolvedTab === 'appearance' && <AdminAppearanceAndStorefront mode="appearance" />}
          {resolvedTab === 'commerce' && <AdminCommerceAndMarketing />}
          {resolvedTab === 'cms' && <AdminCmsAndSettings />}
          {resolvedTab === 'operations' && <AdminOperationsAndSystem />}
        </main>
      </div>

      {/* Mobile App-Like Bottom Quick Navigation */}
      <nav
        aria-label="Mobile admin navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-emerald-900/12 h-15 px-1 flex items-center justify-around no-print shadow-[0_-4px_16px_-8px_rgba(6,59,31,0.18)]"
      >
        {[
          { key: 'dashboard' as AdminTab, label: 'Home', icon: LayoutDashboard },
          { key: 'orders' as AdminTab, label: 'Orders', icon: ShoppingCart, badge: pendingOrdersCount },
          { key: 'products' as AdminTab, label: 'Products', icon: Package },
          { key: 'storefront' as AdminTab, label: 'Controls', icon: SlidersHorizontal },
        ].map((item) => {
          const Icon = item.icon;
          const active = resolvedTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSelectTab(item.key)}
              className={`relative flex flex-col items-center justify-center min-w-[58px] h-12 rounded-xl text-[10.5px] font-bold transition-colors ${
                active ? 'text-[#0A3622] bg-[#ECFDF5]' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-4 h-4 mb-0.5 ${active ? 'text-[#15803D]' : ''}`} />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-1 right-2 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex flex-col items-center justify-center min-w-[58px] h-12 rounded-xl text-[10.5px] font-bold text-slate-500"
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
};
