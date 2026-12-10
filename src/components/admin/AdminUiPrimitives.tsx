import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { OrderStatus, PaymentVerificationStatus } from '../../types/ecommerce';

export const AdminToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  testId?: string;
  showStateText?: boolean;
  disabled?: boolean;
}> = ({ checked, onChange, ariaLabel, testId, showStateText = true, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    data-testid={testId}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className="inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-1 rounded-full"
  >
    <span
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-150 ${
        checked ? 'bg-gradient-to-r from-[#15803D] to-[#0F766E]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </span>
    {showStateText && (
      <span
        className={`text-[11px] font-extrabold min-w-[26px] text-left ${
          checked ? 'text-[#0B5B2A]' : 'text-slate-500'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
    )}
  </button>
);

export const AdminCard: React.FC<{
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  tone?: 'white' | 'mint' | 'sun' | 'teal';
  className?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, action, tone = 'white', className = '', children }) => {
  const toneClass =
    tone === 'mint'
      ? 'bg-gradient-to-br from-[#ECFDF5] to-[#F7FCFA] border-emerald-200/90'
      : tone === 'sun'
        ? 'bg-gradient-to-br from-[#FFFBEB] to-[#FFFDF5] border-amber-200/90'
        : tone === 'teal'
          ? 'bg-gradient-to-br from-[#F0FDFA] to-[#F7FEFD] border-teal-200/90'
          : 'bg-white border-emerald-900/10';

  return (
    <section
      className={`rounded-2xl border shadow-[0_2px_12px_-6px_rgba(6,59,31,0.12)] ${toneClass} ${className}`}
    >
      {(title || action) && (
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-emerald-900/8 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {title && <h2 className="text-sm sm:text-[15px] font-extrabold text-[#0A3622]">{title}</h2>}
            {subtitle && <p className="text-[11.5px] text-slate-600 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
};

export const OrderStatusPill: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const styles: Record<OrderStatus, string> = {
    Pending: 'bg-amber-100 text-amber-900 border-amber-200',
    Confirmed: 'bg-sky-100 text-sky-900 border-sky-200',
    Processing: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    Packed: 'bg-purple-100 text-purple-900 border-purple-200',
    Shipped: 'bg-teal-100 text-teal-900 border-teal-200',
    Delivered: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    Cancelled: 'bg-rose-100 text-rose-900 border-rose-200',
    Returned: 'bg-orange-100 text-orange-900 border-orange-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
};

export const PaymentStatusPill: React.FC<{ status: PaymentVerificationStatus }> = ({ status }) => {
  const styles: Record<PaymentVerificationStatus, string> = {
    Unverified: 'bg-slate-100 text-slate-700 border-slate-200',
    PendingVerification: 'bg-amber-100 text-amber-900 border-amber-200',
    Verified: 'bg-teal-100 text-teal-900 border-teal-200',
    Paid: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    Rejected: 'bg-rose-100 text-rose-900 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
};

export const AdminConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-emerald-900/15 shadow-2xl max-w-sm w-full p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                danger ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-700'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </span>
            <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-3.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 px-4 rounded-xl text-xs font-bold text-white ${
              danger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-gradient-to-r from-[#15803D] to-[#0F766E] hover:brightness-105'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
