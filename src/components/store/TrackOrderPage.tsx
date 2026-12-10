import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, PackageSearch, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { callGasApi } from '../../services/apiClient';
import type { OrderHistoryEntry, OrderStatus } from '../../types/ecommerce';
import { formatBDT, formatDateDhaka } from '../../utils/formatters';
import { normalizeBangladeshPhone } from '../../utils/validation';

const TIMELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
];

interface TrackedSummary {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethodName: string;
  district: string;
  grandTotal: number;
  courierName?: string;
  courierTrackingNumber?: string;
  courierTrackingUrl?: string;
  createdAt: string;
  updatedAt: string;
  history: OrderHistoryEntry[];
}

export const TrackOrderPage: React.FC = () => {
  const { state, lang } = useStore();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedSummary | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qOrder = new URLSearchParams(window.location.search).get('order');
      if (qOrder) setOrderNumber(qOrder);
    }
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);

    const norm = normalizeBangladeshPhone(phone);
    if (!orderNumber.trim() || !norm.valid) {
      setErrorMsg(
        lang === 'bn'
          ? 'সঠিক অর্ডার নম্বর এবং ১১ ডিজিটের মোবাইল নম্বর দিন।'
          : 'Please enter a valid Order ID and 11-digit mobile number.'
      );
      return;
    }

    if (state.settings.gasApiUrl) {
      setLoading(true);
      try {
        const res = await callGasApi<TrackedSummary>(state.settings.gasApiUrl, 'GET', 'trackOrder', {
          orderNumber: orderNumber.trim().toUpperCase(),
          phone: norm.normalized,
        });
        if (res.ok && res.data) {
          setResult(res.data);
        } else {
          setErrorMsg(res.error?.message || 'অর্ডার পাওয়া যায়নি।');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    // Local preview lookup (strictly verifies phone + orderNumber and redacts full street address)
    const match = state.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase() &&
        o.customerPhone === norm.normalized
    );
    if (!match) {
      setErrorMsg(
        lang === 'bn'
          ? 'এই অর্ডার নম্বর ও মোবাইল নম্বরের সাথে কোনো অর্ডার মেলেনি।'
          : 'No order matched that Order ID and phone number.'
      );
      return;
    }

    const history = state.orderHistory.filter((h) => h.orderId === match.id);
    setResult({
      orderNumber: match.orderNumber,
      status: match.status,
      paymentStatus: match.paymentStatus,
      paymentMethodName: match.paymentMethodName,
      district: match.district,
      grandTotal: match.grandTotal,
      courierName: match.courierName,
      courierTrackingNumber: match.courierTrackingNumber,
      courierTrackingUrl: match.courierTrackingUrl,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt,
      history,
    });
  };

  const currentIdx = result ? TIMELINE_STEPS.indexOf(result.status) : -1;

  return (
    <main className="max-w-3xl mx-auto px-2.5 sm:px-6 py-3 sm:py-5 pb-10">
      <div className="shbd-card rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-br from-[#083F21] via-[#105D31] to-[#167342] text-white p-4 sm:p-5">
          <div className="flex items-center gap-2.5 mb-1">
            <span className="w-8 h-8 rounded-xl bg-white/15 text-amber-300 flex items-center justify-center shrink-0">
              <PackageSearch className="w-4.5 h-4.5" />
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold text-white">
              {lang === 'bn' ? 'অর্ডার ট্র্যাকিং' : 'Track Your Order'}
            </h1>
          </div>
          <p className="text-[11.5px] sm:text-xs text-emerald-50/90">
            {lang === 'bn'
              ? 'নিরাপত্তার স্বার্থে আপনার অর্ডার আইডি ও অর্ডারে ব্যবহৃত মোবাইল নম্বর দিয়ে বর্তমান অবস্থা দেখুন।'
              : 'Enter your Order ID and the mobile number used at checkout to verify and track your shipment.'}
          </p>
        </div>

        <div className="p-3.5 sm:p-5">
          <form onSubmit={handleTrack} className="grid sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="SHBD-XXXXXX-XXXX"
              aria-label={lang === 'bn' ? 'অর্ডার আইডি' : 'Order ID'}
              className="sm:col-span-5 h-10 px-3 rounded-xl border border-emerald-900/15 bg-[#F8FCF9] focus:bg-white text-sm font-mono-num uppercase focus:outline-none focus:border-[#15803D]"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              aria-label={lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}
              className="sm:col-span-4 h-10 px-3 rounded-xl border border-emerald-900/15 bg-[#F8FCF9] focus:bg-white text-sm font-mono-num focus:outline-none focus:border-[#15803D]"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-shimmer-emerald sm:col-span-3 h-10 rounded-xl text-sm font-extrabold disabled:opacity-60"
            >
              {loading
                ? lang === 'bn'
                  ? 'খোঁজা হচ্ছে...'
                  : 'Tracking...'
                : lang === 'bn'
                  ? 'ট্র্যাক করুন'
                  : 'Track Order'}
            </button>
          </form>

          {errorMsg && (
            <div role="alert" className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              {errorMsg}
            </div>
          )}

          {result && (
            <div className="mt-4 pt-4 border-t border-emerald-900/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 shbd-band-mint rounded-xl p-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#0B5B2A]">{lang === 'bn' ? 'অর্ডার আইডি' : 'Order ID'}</p>
                  <p className="text-base font-extrabold font-mono-num text-[#083E1E]">{result.orderNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-[#0B5B2A]">{lang === 'bn' ? 'সর্বমোট বিল' : 'Grand Total'}</p>
                  <p className="text-base font-extrabold text-[#0B5B2A] tabular-nums">
                    {formatBDT(result.grandTotal, lang)}
                  </p>
                </div>
              </div>

              {/* Visual Timeline */}
              {result.status === 'Cancelled' || result.status === 'Returned' ? (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm font-bold text-rose-700">
                  {lang === 'bn' ? `অর্ডার অবস্থা: ${result.status}` : `Order Status: ${result.status}`}
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const done = idx <= currentIdx;
                    return (
                      <div
                        key={step}
                        className={`p-2 rounded-xl border text-center transition-colors ${
                          done
                            ? 'border-[#15803D] bg-[#E8F8EE] text-[#0B5B2A]'
                            : 'border-slate-200 bg-slate-50/70 text-slate-400'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 mx-auto mb-0.5" />
                        <p className="text-[10.5px] font-bold">{step}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Summary Details */}
              <div className="grid grid-cols-2 gap-2.5 text-xs shbd-band-sun rounded-xl p-3.5">
                <div>
                  <span className="text-slate-600 block">{lang === 'bn' ? 'গন্তব্য জেলা' : 'Destination'}</span>
                  <strong className="text-slate-900">{result.district}</strong>
                </div>
                <div>
                  <span className="text-slate-600 block">{lang === 'bn' ? 'পেমেন্ট অবস্থা' : 'Payment Status'}</span>
                  <strong className="text-[#0B5B2A]">{result.paymentStatus}</strong>
                </div>
                <div>
                  <span className="text-slate-600 block">{lang === 'bn' ? 'অর্ডারের সময়' : 'Placed At'}</span>
                  <strong className="text-slate-900">{formatDateDhaka(result.createdAt, lang)}</strong>
                </div>
                <div>
                  <span className="text-slate-600 block">{lang === 'bn' ? 'মাধ্যম' : 'Method'}</span>
                  <strong className="text-slate-900">{result.paymentMethodName}</strong>
                </div>
              </div>

              {/* Courier Tracking Info */}
              {result.courierName && (
                <div className="p-3.5 rounded-xl shbd-band-sage flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm">
                    <Truck className="w-4 h-4 text-[#0F766E]" />
                    <span>
                      {result.courierName} —{' '}
                      <strong className="font-mono-num">{result.courierTrackingNumber || 'Assigned'}</strong>
                    </span>
                  </div>
                  {result.courierTrackingUrl && (
                    <a
                      href={result.courierTrackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] hover:underline"
                    >
                      <span>{lang === 'bn' ? 'কুরিয়ার ট্র্যাকিং' : 'Track on Courier'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Order History Log */}
              {result.history.length > 0 && (
                <div>
                  <h2 className="text-xs font-extrabold text-[#083E1E] mb-2">
                    {lang === 'bn' ? 'অর্ডার অগ্রগতির ইতিহাস' : 'Status Timeline'}
                  </h2>
                  <div className="space-y-2 border-l-2 border-[#16A34A]/40 pl-3">
                    {result.history.map((h) => (
                      <div key={h.id} className="text-xs">
                        <p className="font-bold text-slate-900">{h.newStatus}</p>
                        <p className="text-slate-600">
                          {h.note} · {formatDateDhaka(h.createdAt, lang)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
