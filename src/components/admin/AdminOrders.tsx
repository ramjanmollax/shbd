import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Phone,
  Plus,
  Printer,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BANGLADESH_DISTRICTS } from '../../data/bangladeshGeo';
import { submitOrderTransaction } from '../../services/apiClient';
import type { Order, OrderStatus, PaymentVerificationStatus } from '../../types/ecommerce';
import { formatBDT, formatDateDhaka } from '../../utils/formatters';
import { getEffectivePrice } from '../../utils/pricing';
import { BrandLogo } from '../common/BrandLogo';
import {
  AdminConfirmDialog,
  OrderStatusPill,
  PaymentStatusPill,
} from './AdminUiPrimitives';

const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

export const AdminOrders: React.FC = () => {
  const {
    state,
    updateStoreState,
    changeOrderStatus,
    syncAdminMutation,
    refreshFromGas,
    adminSession,
    showToast,
  } = useStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>('Confirmed');
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [pendingStatusConfirm, setPendingStatusConfirm] = useState<{
    orderId: string;
    orderNumber: string;
    nextStatus: OrderStatus;
  } | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);

  const [manualOrder, setManualOrder] = useState({
    customerName: '',
    customerPhone: '',
    district: 'Dhaka',
    upazila: 'Mirpur',
    addressDetail: '',
    productId: state.products[0]?.id || '',
    quantity: 1,
    paymentMethodId: 'pm_cod',
    transactionId: '',
    note: '',
  });

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false;
      const day = o.createdAt.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.district} ${o.upazila} ${o.transactionId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.orders, search, statusFilter, paymentFilter, dateFrom, dateTo]);

  const activeOrder = useMemo(
    () => state.orders.find((o) => o.id === activeOrderId) || null,
    [state.orders, activeOrderId]
  );

  const exportCsv = () => {
    const headers = [
      'OrderNumber',
      'Date',
      'Customer',
      'Phone',
      'District',
      'Upazila',
      'Address',
      'Status',
      'PaymentMethod',
      'PaymentStatus',
      'Subtotal',
      'DeliveryCharge',
      'GrandTotal',
      'Courier',
      'TrackingNumber',
    ];
    const rows = filteredOrders.map((o) =>
      [
        o.orderNumber,
        o.createdAt,
        `"${o.customerName.replace(/"/g, '""')}"`,
        o.customerPhone,
        o.district,
        o.upazila,
        `"${o.addressDetail.replace(/"/g, '""')}"`,
        o.status,
        `"${o.paymentMethodName}"`,
        o.paymentStatus,
        o.subtotal,
        o.deliveryCharge,
        o.grandTotal,
        `"${o.courierName || ''}"`,
        o.courierTrackingNumber || '',
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shbd-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const executeBulkUpdate = () => {
    const idsToUpdate = [...selectedIds];
    idsToUpdate.forEach((id) => changeOrderStatus(id, bulkStatus, 'Bulk status update'));
    void syncAdminMutation(
      'bulkUpdateOrders',
      { ids: idsToUpdate, status: bulkStatus, note: 'Bulk status update' },
      { silent: true }
    );
    setSelectedIds([]);
    setConfirmBulkOpen(false);
  };

  const requestStatusChange = (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === 'Cancelled' || nextStatus === 'Returned') {
      setPendingStatusConfirm({
        orderId: order.id,
        orderNumber: order.orderNumber,
        nextStatus,
      });
      return;
    }
    changeOrderStatus(order.id, nextStatus);
  };

  const updateOrderFields = (
    orderId: string,
    patch: Partial<Order>,
    auditSummary: string,
    syncToGas = true
  ) => {
    const actor = adminSession?.email || 'admin';
    const now = new Date().toISOString();
    updateStoreState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, ...patch, updatedAt: now } : o)),
      auditLogs: [
        {
          id: `aud_${Date.now().toString(36)}`,
          actorEmail: actor,
          action: 'ORDER_EDITED',
          entityType: 'Orders',
          entityId: orderId,
          summary: auditSummary,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));
    if (syncToGas) {
      void syncAdminMutation('updateOrder', { id: orderId, ...patch }, { successToast: 'Order updated' });
    }
  };

  const syncActiveOrderFields = (orderId: string, patch: Partial<Order>) => {
    void syncAdminMutation('updateOrder', { id: orderId, ...patch }, { successToast: 'Saved to sheet' });
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await submitOrderTransaction(state, {
      idempotencyKey: `manual_${Date.now()}`,
      customerName: manualOrder.customerName,
      customerPhone: manualOrder.customerPhone,
      district: manualOrder.district,
      upazila: manualOrder.upazila,
      addressDetail: manualOrder.addressDetail,
      deliveryZoneId: 'zone_nationwide',
      paymentMethodId: manualOrder.paymentMethodId,
      transactionId: manualOrder.transactionId || undefined,
      customerNote: manualOrder.note || 'Manual order created by admin',
      items: [{ productId: manualOrder.productId, quantity: manualOrder.quantity }],
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to create order', 'error');
      return;
    }
    if (res.nextState) {
      updateStoreState(() => res.nextState!);
    }
    setShowManualModal(false);
    showToast(`Manual order ${res.order?.orderNumber} created`, 'success');
    if (state.settings.gasApiUrl?.trim() && adminSession?.idToken) {
      void refreshFromGas();
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#0A3622]">Order Management</h1>
          <p className="text-xs text-slate-600">
            Search, filter, verify manual payments, assign couriers, print invoices, and manage order lifecycle.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="h-9 px-3 rounded-xl border border-emerald-900/15 bg-white hover:bg-emerald-50 text-xs font-bold text-[#0A3622] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowManualModal(true)}
            className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Manual Order</span>
          </button>
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="rounded-2xl bg-gradient-to-r from-[#ECFDF5] via-[#F7FCFA] to-[#FFFBEB] border border-emerald-200/80 p-3 sm:p-3.5 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-emerald-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order ID, name, phone, TrxID..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-emerald-900/15 bg-white text-xs focus:outline-none focus:border-[#15803D]"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-emerald-900/15 bg-white text-xs font-semibold"
          >
            <option value="all">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by payment status"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-emerald-900/15 bg-white text-xs font-semibold"
          >
            <option value="all">All Payments</option>
            {['Unverified', 'PendingVerification', 'Verified', 'Paid', 'Rejected'].map((ps) => (
              <option key={ps} value={ps}>
                {ps}
              </option>
            ))}
          </select>
          <div className="flex gap-1.5">
            <input
              type="date"
              aria-label="From date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="flex-1 min-w-0 h-9 px-2 rounded-xl border border-emerald-900/15 bg-white text-[11px]"
            />
            <input
              type="date"
              aria-label="To date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="flex-1 min-w-0 h-9 px-2 rounded-xl border border-emerald-900/15 bg-white text-[11px]"
            />
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="pt-2 border-t border-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#0A3622]">
              {selectedIds.length} orders selected
            </span>
            <div className="flex items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as OrderStatus)}
                className="h-8 px-2.5 rounded-lg border border-emerald-900/20 text-xs bg-white font-semibold"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setConfirmBulkOpen(true)}
                className="h-8 px-3 rounded-lg bg-[#0A3622] text-white text-xs font-bold"
              >
                Apply Bulk Status
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-600"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-emerald-900/10 rounded-2xl p-10 text-center text-sm text-slate-500">
          No matching orders found.
        </div>
      ) : (
        <>
          {/* Mobile App-Style Card View (< md) */}
          <div className="md:hidden space-y-2.5">
            {filteredOrders.map((o) => (
              <div
                key={o.id}
                className="bg-white rounded-2xl border border-emerald-900/10 p-3.5 shadow-2xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      aria-label={`Select ${o.orderNumber}`}
                      checked={selectedIds.includes(o.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, o.id] : prev.filter((x) => x !== o.id)
                        )
                      }
                    />
                    <div className="min-w-0">
                      <p className="font-mono-num text-xs font-extrabold text-[#0B5B2A]">
                        {o.orderNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">{formatDateDhaka(o.createdAt, 'en')}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-[#0A3622] tabular-nums">
                      {formatBDT(o.grandTotal, 'en')}
                    </p>
                    <OrderStatusPill status={o.status} />
                  </div>
                </div>

                <div className="bg-[#F5FBF7] rounded-xl p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{o.customerName}</span>
                    <a
                      href={`tel:${o.customerPhone}`}
                      className="font-mono-num text-[#0F766E] font-bold inline-flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3" />
                      {o.customerPhone}
                    </a>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {o.addressDetail}, {o.upazila}, {o.district}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-semibold text-slate-700">{o.paymentMethodName}</span>
                    <PaymentStatusPill status={o.paymentStatus} />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label={`Status for ${o.orderNumber}`}
                    value={o.status}
                    onChange={(e) => requestStatusChange(o, e.target.value as OrderStatus)}
                    className="h-8 flex-1 px-2 rounded-lg border border-emerald-900/15 bg-white text-xs font-bold"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setActiveOrderId(o.id)}
                    className="h-8 px-3.5 rounded-lg bg-[#0A3622] text-white text-xs font-bold"
                  >
                    Manage
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (md+) */}
          <div className="hidden md:block bg-white border border-emerald-900/10 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F2F9F4] border-b border-emerald-900/10 text-[#0A3622]">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        aria-label="Select all orders"
                        checked={selectedIds.length === filteredOrders.length && filteredOrders.length > 0}
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? filteredOrders.map((o) => o.id) : [])
                        }
                      />
                    </th>
                    <th className="p-3 text-left font-extrabold">Order</th>
                    <th className="p-3 text-left font-extrabold">Customer &amp; Area</th>
                    <th className="p-3 text-left font-extrabold">Payment</th>
                    <th className="p-3 text-left font-extrabold">Status</th>
                    <th className="p-3 text-right font-extrabold">Total</th>
                    <th className="p-3 text-right font-extrabold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#F7FCF9]">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${o.orderNumber}`}
                          checked={selectedIds.includes(o.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, o.id] : prev.filter((x) => x !== o.id)
                            )
                          }
                        />
                      </td>
                      <td className="p-3">
                        <p className="font-mono-num font-extrabold text-[#0B5B2A]">{o.orderNumber}</p>
                        <p className="text-[11px] text-slate-500">{formatDateDhaka(o.createdAt, 'en')}</p>
                        {o.isDuplicateSuspect && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Duplicate Check
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <p className="font-bold text-slate-900">{o.customerName}</p>
                        <p className="text-slate-600 font-mono-num">{o.customerPhone}</p>
                        <p className="text-[11px] text-slate-500">
                          {o.upazila}, {o.district}
                        </p>
                      </td>
                      <td className="p-3 space-y-1">
                        <p className="font-semibold text-slate-800">{o.paymentMethodName}</p>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <PaymentStatusPill status={o.paymentStatus} />
                          {o.transactionId && (
                            <span className="text-[10.5px] font-mono-num text-slate-600">
                              {o.transactionId}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <select
                          aria-label={`Status for ${o.orderNumber}`}
                          value={o.status}
                          onChange={(e) => requestStatusChange(o, e.target.value as OrderStatus)}
                          className="h-8 px-2 rounded-lg border border-emerald-900/15 bg-white text-xs font-bold"
                        >
                          {ALL_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3 text-right font-extrabold text-[#0A3622] tabular-nums">
                        {formatBDT(o.grandTotal, 'en')}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => setActiveOrderId(o.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#0B5B2A] hover:bg-[#15803D] hover:text-white transition-colors"
                        >
                          Manage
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

      {/* Confirmation Dialogs */}
      <AdminConfirmDialog
        open={confirmBulkOpen}
        title="Confirm Bulk Status Update"
        description={`Update ${selectedIds.length} selected order(s) to "${bulkStatus}"? Stock reservations will adjust automatically for cancellations or returns.`}
        confirmLabel={`Set to ${bulkStatus}`}
        danger={bulkStatus === 'Cancelled' || bulkStatus === 'Returned'}
        onConfirm={executeBulkUpdate}
        onCancel={() => setConfirmBulkOpen(false)}
      />

      <AdminConfirmDialog
        open={Boolean(pendingStatusConfirm)}
        title={`Mark Order ${pendingStatusConfirm?.nextStatus}?`}
        description={`Are you sure you want to change order ${pendingStatusConfirm?.orderNumber} to ${pendingStatusConfirm?.nextStatus}? Stock will be restored automatically.`}
        confirmLabel={`Yes, ${pendingStatusConfirm?.nextStatus}`}
        danger
        onConfirm={() => {
          if (pendingStatusConfirm) {
            changeOrderStatus(pendingStatusConfirm.orderId, pendingStatusConfirm.nextStatus);
          }
          setPendingStatusConfirm(null);
        }}
        onCancel={() => setPendingStatusConfirm(null)}
      />

      {/* Order Detail, Edit & Invoice Print Modal */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-emerald-900/15 w-full max-w-3xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 no-print">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0A3622] font-mono-num">
                    {activeOrder.orderNumber}
                  </h2>
                  <OrderStatusPill status={activeOrder.status} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatDateDhaka(activeOrder.createdAt, 'en')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {activeOrder.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => changeOrderStatus(activeOrder.id, 'Confirmed')}
                    className="h-8 px-3 rounded-lg bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm Order</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-8 px-3 rounded-lg border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
                <button
                  type="button"
                  aria-label="Close order details"
                  onClick={() => setActiveOrderId(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Header */}
            <div className="grid sm:grid-cols-2 gap-4 text-xs bg-[#F5FBF7] p-4 rounded-xl border border-emerald-200/80">
              <div className="flex items-start gap-3">
                <BrandLogo size="lg" />
                <div>
                  <p className="font-extrabold text-[#0A3622] text-sm mb-0.5">
                    {state.settings.brandNameEn || state.settings.brandNameBn}
                  </p>
                  <p className="text-slate-600">{state.settings.businessAddressEn}</p>
                  <p className="text-slate-600 font-mono-num">{state.settings.supportPhone}</p>
                </div>
              </div>
              <div className="sm:text-right">
                <p className="font-extrabold text-slate-900">{activeOrder.customerName}</p>
                <p className="font-mono-num text-[#0B5B2A] font-semibold">{activeOrder.customerPhone}</p>
                <p className="text-slate-600 mt-0.5">
                  {activeOrder.addressDetail}, {activeOrder.upazila}, {activeOrder.district}
                </p>
                {activeOrder.customerNote && (
                  <p className="text-[11px] text-amber-800 mt-1">Note: {activeOrder.customerNote}</p>
                )}
              </div>
            </div>

            {/* Order Items */}
            <table className="w-full text-xs border border-emerald-900/10 rounded-xl overflow-hidden">
              <thead className="bg-[#F2F9F4] border-b border-emerald-900/10">
                <tr>
                  <th className="p-2.5 text-left font-bold">Item</th>
                  <th className="p-2.5 text-right font-bold">Qty</th>
                  <th className="p-2.5 text-right font-bold">Price</th>
                  <th className="p-2.5 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeOrder.items.map((it) => (
                  <tr key={it.id}>
                    <td className="p-2.5">
                      <p className="font-bold text-slate-900">{it.nameEn}</p>
                      <p className="text-[11px] text-slate-500 font-mono-num">
                        {it.sku}
                        {it.packageLabelEn ? ` · ${it.packageLabelEn}` : ''}
                      </p>
                    </td>
                    <td className="p-2.5 text-right tabular-nums">{it.quantity}</td>
                    <td className="p-2.5 text-right tabular-nums">{formatBDT(it.unitPrice, 'en')}</td>
                    <td className="p-2.5 text-right font-bold tabular-nums">{formatBDT(it.lineTotal, 'en')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end text-xs">
              <div className="w-64 space-y-1.5 tabular-nums bg-[#FFFBEB] p-3 rounded-xl border border-amber-200/80">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal:</span>
                  <span className="font-semibold">{formatBDT(activeOrder.subtotal, 'en')}</span>
                </div>
                {activeOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Discount:</span>
                    <span>-{formatBDT(activeOrder.discountAmount, 'en')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">Delivery:</span>
                  <span className="font-semibold">{formatBDT(activeOrder.deliveryCharge, 'en')}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm border-t border-amber-300/70 pt-1.5">
                  <span>Grand Total:</span>
                  <span className="text-[#0B5B2A]">{formatBDT(activeOrder.grandTotal, 'en')}</span>
                </div>
              </div>
            </div>

            {/* Editable Admin Controls */}
            <div className="grid sm:grid-cols-2 gap-3.5 pt-4 border-t border-slate-200 no-print text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Verification Status</label>
                <select
                  value={activeOrder.paymentStatus}
                  onChange={(e) =>
                    updateOrderFields(
                      activeOrder.id,
                      { paymentStatus: e.target.value as PaymentVerificationStatus },
                      `Payment status set to ${e.target.value}`
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {['Unverified', 'PendingVerification', 'Verified', 'Rejected', 'Paid'].map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
                {activeOrder.transactionId && (
                  <p className="mt-1 text-slate-600 font-mono-num">TrxID: {activeOrder.transactionId}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Courier Name</span>
                </label>
                <input
                  type="text"
                  value={activeOrder.courierName || ''}
                  onChange={(e) =>
                    updateOrderFields(activeOrder.id, { courierName: e.target.value }, 'Updated courier name', false)
                  }
                  onBlur={(e) =>
                    syncActiveOrderFields(activeOrder.id, { courierName: e.target.value })
                  }
                  placeholder="Steadfast / Pathao / RedX"
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Courier Tracking Number</label>
                <input
                  type="text"
                  value={activeOrder.courierTrackingNumber || ''}
                  onChange={(e) =>
                    updateOrderFields(
                      activeOrder.id,
                      { courierTrackingNumber: e.target.value },
                      'Updated courier tracking number',
                      false
                    )
                  }
                  onBlur={(e) =>
                    syncActiveOrderFields(activeOrder.id, { courierTrackingNumber: e.target.value })
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300 font-mono-num"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Courier Tracking URL</label>
                <input
                  type="url"
                  value={activeOrder.courierTrackingUrl || ''}
                  onChange={(e) =>
                    updateOrderFields(
                      activeOrder.id,
                      { courierTrackingUrl: e.target.value },
                      'Updated courier tracking URL',
                      false
                    )
                  }
                  onBlur={(e) =>
                    syncActiveOrderFields(activeOrder.id, { courierTrackingUrl: e.target.value })
                  }
                  placeholder="https://steadfast.com.bd/t/..."
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Internal Admin Note</label>
                <textarea
                  rows={2}
                  value={activeOrder.adminNote || ''}
                  onChange={(e) =>
                    updateOrderFields(activeOrder.id, { adminNote: e.target.value }, 'Updated admin note', false)
                  }
                  onBlur={(e) =>
                    syncActiveOrderFields(activeOrder.id, { adminNote: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              {/* Order Status History */}
              {state.orderHistory.filter((h) => h.orderId === activeOrder.id).length > 0 && (
                <div className="sm:col-span-2 bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1.5">
                  <p className="font-bold text-slate-800">Status History</p>
                  {state.orderHistory
                    .filter((h) => h.orderId === activeOrder.id)
                    .map((h) => (
                      <div key={h.id} className="flex justify-between text-[11px] text-slate-600">
                        <span>
                          <strong>{h.newStatus}</strong> by {h.actor}
                          {h.note ? ` — ${h.note}` : ''}
                        </span>
                        <span className="font-mono-num">{formatDateDhaka(h.createdAt, 'en')}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manual Order Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateManualOrder}
            className="bg-white rounded-2xl border border-emerald-900/15 w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h2 className="text-base font-extrabold text-[#0A3622]">Create Manual Order</h2>
              <button type="button" onClick={() => setShowManualModal(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={manualOrder.customerName}
                onChange={(e) => setManualOrder({ ...manualOrder, customerName: e.target.value })}
                placeholder="Customer Name"
                className="h-9 px-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="tel"
                required
                value={manualOrder.customerPhone}
                onChange={(e) => setManualOrder({ ...manualOrder, customerPhone: e.target.value })}
                placeholder="017XXXXXXXX"
                className="h-9 px-2.5 rounded-xl border border-slate-300 font-mono-num"
              />
              <select
                value={manualOrder.district}
                onChange={(e) => {
                  const d = BANGLADESH_DISTRICTS.find((x) => x.nameEn === e.target.value);
                  setManualOrder({
                    ...manualOrder,
                    district: e.target.value,
                    upazila: d?.upazilas[0] || '',
                  });
                }}
                className="h-9 px-2 rounded-xl border border-slate-300 bg-white"
              >
                {BANGLADESH_DISTRICTS.map((d) => (
                  <option key={d.nameEn} value={d.nameEn}>
                    {d.nameEn}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={manualOrder.addressDetail}
                onChange={(e) => setManualOrder({ ...manualOrder, addressDetail: e.target.value })}
                placeholder="Street / Area Address"
                className="h-9 px-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={manualOrder.productId}
                onChange={(e) => setManualOrder({ ...manualOrder, productId: e.target.value })}
                className="h-9 px-2 rounded-xl border border-slate-300 bg-white"
              >
                {state.products
                  .filter((p) => !p.isArchived && p.stockQty > 0)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameEn} (৳{getEffectivePrice(p)})
                    </option>
                  ))}
              </select>
              <input
                type="number"
                min={1}
                value={manualOrder.quantity}
                onChange={(e) =>
                  setManualOrder({ ...manualOrder, quantity: Math.max(1, Number(e.target.value)) })
                }
                className="h-9 px-2.5 rounded-xl border border-slate-300"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="h-9 px-4 rounded-xl border border-slate-300 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0F766E] text-white font-bold"
              >
                Save Order
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
