import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Package,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { computeDashboardMetrics } from '../../utils/analytics';
import { formatBDT, formatDateDhaka } from '../../utils/formatters';
import { AdminCard, OrderStatusPill } from './AdminUiPrimitives';

interface AdminDashboardProps {
  onNavigateTab: (tab: string) => void;
}

type Timeframe = 'daily' | 'weekly' | 'monthly';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigateTab }) => {
  const { state } = useStore();
  const [timeframe, setTimeframe] = useState<Timeframe>('daily');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        state.orders,
        state.products,
        rangeStart || undefined,
        rangeEnd || undefined
      ),
    [state.orders, state.products, rangeStart, rangeEnd]
  );

  // Extended real DB counts for complete KPI coverage
  const extraStats = useMemo(() => {
    const processing = state.orders.filter(
      (o) => o.status === 'Processing' || o.status === 'Packed'
    ).length;
    const shipped = state.orders.filter((o) => o.status === 'Shipped').length;
    const returned = state.orders.filter((o) => o.status === 'Returned').length;
    const activeProducts = state.products.filter((p) => !p.isArchived).length;
    return {
      totalOrders: state.orders.length,
      processing,
      shipped,
      returned,
      activeProducts,
      totalCustomers: state.customers.length,
    };
  }, [state.orders, state.products, state.customers]);

  // Bucket dailySeries into Daily / Weekly / Monthly for chart toggle
  const chartSeries = useMemo(() => {
    if (timeframe === 'daily') return metrics.dailySeries.slice(-14);
    const map = new Map<string, { label: string; revenue: number; orders: number }>();
    for (const day of metrics.dailySeries) {
      const key =
        timeframe === 'monthly'
          ? day.date.slice(0, 7)
          : `${day.date.slice(0, 4)}-W${String(Math.ceil(Number(day.date.slice(8, 10)) / 7)).padStart(2, '0')}-${day.date.slice(5, 7)}`;
      const label = timeframe === 'monthly' ? day.date.slice(0, 7) : day.date.slice(5);
      const curr = map.get(key) || { label, revenue: 0, orders: 0 };
      curr.revenue += day.revenue;
      curr.orders += day.orders;
      map.set(key, curr);
    }
    return Array.from(map.entries()).map(([date, val]) => ({
      date,
      label: val.label,
      revenue: val.revenue,
      orders: val.orders,
    }));
  }, [metrics.dailySeries, timeframe]);

  const maxChartRev = Math.max(1, ...chartSeries.map((d) => d.revenue));

  const statusBreakdown = useMemo(() => {
    const total = Math.max(1, state.orders.length);
    const list: { label: string; count: number; color: string }[] = [
      { label: 'Pending', count: metrics.pendingOrders, color: 'bg-amber-500' },
      { label: 'Confirmed', count: metrics.confirmedOrders, color: 'bg-sky-500' },
      { label: 'Processing / Packed', count: extraStats.processing, color: 'bg-indigo-500' },
      { label: 'Shipped', count: extraStats.shipped, color: 'bg-teal-600' },
      { label: 'Delivered', count: metrics.deliveredOrders, color: 'bg-emerald-600' },
      { label: 'Cancelled / Returned', count: metrics.cancelledOrders + extraStats.returned, color: 'bg-rose-500' },
    ];
    return list.map((item) => ({
      ...item,
      pct: Math.round((item.count / total) * 100),
    }));
  }, [state.orders.length, metrics, extraStats]);

  const kpiCards = [
    {
      label: 'Total Sales',
      value: formatBDT(metrics.totalSales, 'en'),
      sub: `Paid: ${formatBDT(metrics.collectedPayments, 'en')} · Due: ${formatBDT(metrics.outstandingPayments, 'en')}`,
      icon: Wallet,
      tint: 'from-emerald-600 to-teal-700',
      cardBg: 'from-[#ECFDF5] to-[#FFFFFF] border-emerald-200/80',
    },
    {
      label: "Today's / Total Orders",
      value: `${metrics.todayOrders} / ${extraStats.totalOrders}`,
      sub: `Pending: ${metrics.pendingOrders} · Confirmed: ${metrics.confirmedOrders}`,
      icon: ShoppingBag,
      tint: 'from-amber-500 to-orange-600',
      cardBg: 'from-[#FFFBEB] to-[#FFFFFF] border-amber-200/80',
    },
    {
      label: 'In Transit / Delivered',
      value: `${extraStats.processing + extraStats.shipped} / ${metrics.deliveredOrders}`,
      sub: `Shipped: ${extraStats.shipped} · Delivered: ${metrics.deliveredOrders}`,
      icon: Truck,
      tint: 'from-teal-600 to-cyan-700',
      cardBg: 'from-[#F0FDFA] to-[#FFFFFF] border-teal-200/80',
    },
    {
      label: 'Cancelled / Returned',
      value: `${metrics.cancelledOrders} / ${extraStats.returned}`,
      sub: 'Order loss tracker',
      icon: XCircle,
      tint: 'from-rose-500 to-pink-600',
      cardBg: 'from-[#FFF1F2] to-[#FFFFFF] border-rose-200/80',
    },
    {
      label: 'Active Products',
      value: `${extraStats.activeProducts}`,
      sub: `Categories: ${state.categories.length}`,
      icon: Package,
      tint: 'from-indigo-600 to-purple-700',
      cardBg: 'from-[#F5F3FF] to-[#FFFFFF] border-purple-200/80',
    },
    {
      label: 'Total Customers',
      value: `${extraStats.totalCustomers}`,
      sub: `Reviews: ${state.reviews.length}`,
      icon: Users,
      tint: 'from-sky-600 to-blue-700',
      cardBg: 'from-[#F0F9FF] to-[#FFFFFF] border-sky-200/80',
    },
    {
      label: 'Low / Out of Stock',
      value: `${metrics.lowStockProducts.length} / ${metrics.outOfStockProducts.length}`,
      sub: 'Tap to restock inventory',
      icon: AlertTriangle,
      tint: 'from-orange-500 to-amber-600',
      cardBg: 'from-[#FFF7ED] to-[#FFFFFF] border-orange-200/80',
      onClick: () => onNavigateTab('products'),
    },
    {
      label: 'Storefront Control',
      value: 'Live',
      sub: `Delivery ৳${state.settings.storefrontConfig?.checkout?.nationwideDeliveryCharge ?? 60} · COD`,
      icon: CheckCircle2,
      tint: 'from-[#0B5B2A] to-[#15803D]',
      cardBg: 'from-[#ECFDF5] to-[#F0FDFA] border-emerald-300/80',
      onClick: () => onNavigateTab('storefront'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Banner + Date / Timeframe Controls */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0A3622] via-[#0F4C2F] to-[#0F766E] text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
            Seed Haven BD — Command Center
          </h1>
          <p className="text-xs text-emerald-100/90 mt-0.5">
            Real-time analytics, orders, stock health, and live storefront status from your database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-xl bg-white/12 p-0.5 border border-white/15">
            {(['daily', 'weekly', 'monthly'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1.5 rounded-lg font-bold capitalize transition-colors ${
                  timeframe === tf ? 'bg-amber-300 text-[#083E1E]' : 'text-emerald-50 hover:bg-white/10'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <input
            type="date"
            aria-label="Start date"
            value={rangeStart}
            onChange={(e) => setRangeStart(e.target.value)}
            className="h-8 px-2 rounded-lg bg-white/95 text-slate-900 border border-white/30 text-xs"
          />
          <input
            type="date"
            aria-label="End date"
            value={rangeEnd}
            onChange={(e) => setRangeEnd(e.target.value)}
            className="h-8 px-2 rounded-lg bg-white/95 text-slate-900 border border-white/30 text-xs"
          />
          {(rangeStart || rangeEnd) && (
            <button
              type="button"
              onClick={() => {
                setRangeStart('');
                setRangeEnd('');
              }}
              className="h-8 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Colorful KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              onClick={card.onClick}
              className={`rounded-2xl border bg-gradient-to-br p-3.5 sm:p-4 shadow-2xs transition-all ${card.cardBg} ${
                card.onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-bold text-slate-600 leading-tight">
                  {card.label}
                </span>
                <span
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.tint} text-white flex items-center justify-center shrink-0 shadow-xs`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="text-lg sm:text-2xl font-extrabold text-[#0A3622] mt-2 tabular-nums">
                {card.value}
              </p>
              <p className="text-[10.5px] sm:text-[11px] text-slate-600 mt-1 truncate tabular-nums">
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Revenue Chart & Order Status Breakdown */}
      <div className="grid lg:grid-cols-12 gap-4">
        <AdminCard
          className="lg:col-span-7"
          title={`Sales Trend (${timeframe.toUpperCase()} · BDT)`}
          subtitle="Computed directly from recorded orders"
          action={
            <button
              type="button"
              onClick={() => onNavigateTab('operations')}
              className="text-xs font-bold text-[#0F766E] hover:underline inline-flex items-center gap-0.5"
            >
              <span>Full Reports</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          }
        >
          {chartSeries.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-xs text-slate-500 border border-dashed border-emerald-200 bg-[#F5FBF7] rounded-xl px-4 text-center">
              <TrendingUp className="w-6 h-6 text-emerald-500 mb-1.5" />
              No orders recorded yet for this range. Real revenue bars will appear automatically once orders arrive.
            </div>
          ) : (
            <div className="h-48 flex items-end gap-2 pt-3">
              {chartSeries.map((point) => {
                const heightPct = Math.max(10, Math.round((point.revenue / maxChartRev) * 100));
                return (
                  <div
                    key={point.date}
                    className="h-full flex-1 flex flex-col items-center justify-end gap-1.5 min-w-0"
                  >
                    <span className="text-[10px] font-mono-num font-bold text-[#0B5B2A] truncate shrink-0">
                      ৳{point.revenue}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className="w-full max-w-[40px] bg-gradient-to-t from-[#0A3622] via-[#15803D] to-[#22C55E] rounded-t-lg transition-all shadow-2xs"
                        style={{ height: `${heightPct}%` }}
                        title={`${point.date}: ${formatBDT(point.revenue, 'en')} (${point.orders} orders)`}
                      />
                    </div>
                    <span className="text-[10px] font-mono-num text-slate-500 truncate shrink-0">
                      {String('label' in point ? point.label : point.date.slice(5))}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </AdminCard>

        <AdminCard
          className="lg:col-span-5"
          title="Order Status Breakdown"
          subtitle="Live distribution across all order stages"
        >
          <div className="space-y-2.5">
            {statusBreakdown.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-700">{row.label}</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {row.count} ({row.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color} transition-all`}
                    style={{ width: `${row.count > 0 ? Math.max(4, row.pct) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>

      {/* Recent Orders, Low Stock & Best Selling */}
      <div className="grid lg:grid-cols-12 gap-4">
        <AdminCard
          className="lg:col-span-7"
          title="Recent Orders"
          action={
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-bold text-[#15803D] hover:underline"
            >
              Manage All →
            </button>
          }
        >
          {state.orders.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              <Clock className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
              No orders placed yet. New storefront or manual orders will show up here immediately.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {state.orders.slice(0, 6).map((o) => (
                <div
                  key={o.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[#F5FBF7] px-1 rounded-lg"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-extrabold text-[#0B5B2A]">{o.orderNumber}</span>
                      <OrderStatusPill status={o.status} />
                    </div>
                    <p className="text-slate-700 font-semibold truncate mt-0.5">
                      {o.customerName} · <span className="font-mono-num text-slate-500">{o.customerPhone}</span>
                    </p>
                    <p className="text-[10.5px] text-slate-500">{formatDateDhaka(o.createdAt, 'en')}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-[#0A3622] tabular-nums">
                      {formatBDT(o.grandTotal, 'en')}
                    </p>
                    <p className="text-[10.5px] text-slate-500">{o.district}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        <div className="lg:col-span-5 space-y-4">
          <AdminCard
            tone="sun"
            title="Low & Out of Stock Alerts"
            action={
              <button
                type="button"
                onClick={() => onNavigateTab('products')}
                className="text-xs font-bold text-[#B45309] hover:underline"
              >
                Restock →
              </button>
            }
          >
            {metrics.lowStockProducts.length === 0 && metrics.outOfStockProducts.length === 0 ? (
              <p className="text-xs text-emerald-800 font-semibold py-2">
                All active products have healthy stock levels.
              </p>
            ) : (
              <div className="divide-y divide-amber-200/70">
                {[...metrics.outOfStockProducts, ...metrics.lowStockProducts].slice(0, 5).map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{p.nameEn}</p>
                      <p className="text-[10.5px] text-slate-500 font-mono-num">{p.sku}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md font-extrabold tabular-nums shrink-0 ${
                        p.stockQty <= 0
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.stockQty <= 0 ? 'Out of Stock' : `${p.stockQty} left`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>

          <AdminCard title="Best-Selling Products">
            {metrics.bestSellingProducts.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No unit sales recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {metrics.bestSellingProducts.slice(0, 5).map((bp) => (
                  <div key={bp.productId} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{bp.nameEn}</p>
                      <p className="text-[10.5px] text-slate-500 font-mono-num">{bp.sku}</p>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <p className="font-extrabold text-[#0B5B2A]">{bp.unitsSold} sold</p>
                      <p className="text-[10.5px] text-slate-500">{formatBDT(bp.revenue, 'en')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      </div>
    </div>
  );
};
