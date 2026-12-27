import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  Users,
  Package,
  TrendingUp,
  Wallet,
  Calendar,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  QrCode,
  UserPlus,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { apiFetch, formatINR } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import type { DashboardData } from '../types/api';

export const DashboardPage: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [txPage, setTxPage] = useState(1);
  const [payPage, setPayPage] = useState(1);
  const [customerTab, setCustomerTab] = useState<'top' | 'all' | 'active'>('top');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async (s = startDate, e = endDate, tp = txPage, pp = payPage) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (s) params.set('startDate', s);
      if (e) params.set('endDate', e);
      params.set('transactionPage', String(tp));
      params.set('paymentPage', String(pp));
      const res = await apiFetch<DashboardData>(`/api/dashboard?${params.toString()}`);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(startDate, endDate, txPage, payPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txPage, payPage]);

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setTxPage(1);
    setPayPage(1);
    loadDashboard(startDate, endDate, 1, 1);
  };

  const salesVal = data?.totalSalesInPeriod ?? 0;
  const paidVal = data?.totalPaymentsInPeriod ?? 0;
  const maxBar = Math.max(salesVal, paidVal, 1);
  const recoveryPct = salesVal > 0 ? Math.min(100, Math.round((paidVal / salesVal) * 100)) : 100;

  const displayedCustomers =
    !data
      ? []
      : customerTab === 'top'
      ? data.topCustomersByCredit
      : customerTab === 'all'
      ? data.allCustomersWithCredit
      : data.customersWithActivityInPeriod;

  return (
    <div className="space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t('businessDashboard')}</h1>
          <p className="text-sm ll-muted mt-0.5">{t('dashboardSubtitle')}</p>
        </div>
        <form onSubmit={handleFilter} className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 ll-card rounded-xl px-3 py-1.5">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="text-xs bg-transparent outline-none"
            />
            <span className="ll-muted text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="text-xs bg-transparent outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            {t('applyFilter')}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl ll-card animate-pulse" />
          ))}
        </div>
      ) : data ? (
        <>
          {/* KPI Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-500 via-rose-600 to-pink-600 text-white shadow-lg shadow-rose-500/20">
              <div className="flex items-center justify-between text-rose-100 text-xs font-semibold">
                {t('outstandingCredit')}
                <IndianRupee className="w-4 h-4" />
              </div>
              <div className="text-2xl font-extrabold mt-2">{formatINR(data.totalOutstandingCredit)}</div>
              <div className="text-[11px] text-rose-100/90 mt-1">All pending balances</div>
            </div>

            <div className="p-5 rounded-2xl ll-card shadow-xs">
              <div className="flex items-center justify-between ll-muted text-xs font-semibold">
                {t('totalCustomers')}
                <Users className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-extrabold mt-2">{data.totalCustomers}</div>
              <div className="text-[11px] ll-muted mt-1">Registered in shop</div>
            </div>

            <div className="p-5 rounded-2xl ll-card shadow-xs">
              <div className="flex items-center justify-between ll-muted text-xs font-semibold">
                {t('catalogProducts')}
                <Package className="w-4 h-4 text-violet-500" />
              </div>
              <div className="text-2xl font-extrabold mt-2">{data.totalProducts}</div>
              <div className="text-[11px] ll-muted mt-1">Active items</div>
            </div>

            <div className="p-5 rounded-2xl ll-card shadow-xs">
              <div className="flex items-center justify-between ll-muted text-xs font-semibold">
                {t('salesInPeriod')}
                <TrendingUp className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold mt-2">{formatINR(data.totalSalesInPeriod)}</div>
              <div className="text-[11px] ll-muted mt-1">Selected range</div>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-lg shadow-emerald-500/20">
              <div className="flex items-center justify-between text-emerald-100 text-xs font-semibold">
                {t('paymentsCollected')}
                <Wallet className="w-4 h-4" />
              </div>
              <div className="text-2xl font-extrabold mt-2">{formatINR(data.totalPaymentsInPeriod)}</div>
              <div className="text-[11px] text-emerald-100/90 mt-1">Selected range</div>
            </div>
          </div>

          {/* Gen-Z Bento Widgets Row: Cashflow Pulse + Recovery Ring + Quick Actions */}
          <div className="grid lg:grid-cols-3 gap-5">
            {/* Sales vs Collections Bar Widget */}
            <div className="p-5 rounded-2xl ll-card shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div className="font-bold text-sm flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-500" />
                  {t('cashflowPulse')}
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500">
                  Live
                </span>
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="ll-muted">{t('salesInPeriod')}</span>
                    <span>{formatINR(salesVal)}</span>
                  </div>
                  <div className="h-3 rounded-full ll-surface-alt overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                      style={{ width: `${Math.max(4, (salesVal / maxBar) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="ll-muted">{t('paymentsCollected')}</span>
                    <span className="text-emerald-500">{formatINR(paidVal)}</span>
                  </div>
                  <div className="h-3 rounded-full ll-surface-alt overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                      style={{ width: `${Math.max(4, (paidVal / maxBar) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Recovery Ring Widget */}
            <div className="p-5 rounded-2xl ll-card shadow-xs flex items-center justify-between gap-4">
              <div>
                <div className="font-bold text-sm">{t('recoveryRate')}</div>
                <p className="text-xs ll-muted mt-1">
                  Collections vs sales in the selected period
                </p>
                <div className="text-3xl font-extrabold mt-3 text-indigo-500">{recoveryPct}%</div>
              </div>
              <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0 -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-200 dark:text-slate-800 opacity-30" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="url(#llGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(recoveryPct / 100) * 251.2} 251.2`}
                />
                <defs>
                  <linearGradient id="llGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Quick Actions Bento */}
            <div className="p-5 rounded-2xl ll-card shadow-xs">
              <div className="font-bold text-sm flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-amber-500" />
                {t('quickActions')}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link to="/scan" className="p-3 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 text-xs font-bold flex items-center gap-2 transition-colors">
                  <QrCode className="w-4 h-4" /> {t('scanAndTransact')}
                </Link>
                <Link to="/customers" className="p-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 text-xs font-bold flex items-center gap-2 transition-colors">
                  <UserPlus className="w-4 h-4" /> {t('addCustomer')}
                </Link>
                <Link to="/products" className="p-3 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-500 text-xs font-bold flex items-center gap-2 transition-colors">
                  <Package className="w-4 h-4" /> {t('addProduct')}
                </Link>
                {user?.role === 'Owner' ? (
                  <Link to="/team" className="p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 text-xs font-bold flex items-center gap-2 transition-colors">
                    <ShieldCheck className="w-4 h-4" /> {t('manageAdmins')}
                  </Link>
                ) : (
                  <Link to="/festivals" className="p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 text-xs font-bold flex items-center gap-2 transition-colors">
                    <Sparkles className="w-4 h-4" /> {t('festivalsAndOffers')}
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Customers Tabbed Section (Top 5 / All Customers Credit / Active in Period) */}
          <div className="rounded-2xl ll-card shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b ll-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setCustomerTab('top')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    customerTab === 'top' ? 'bg-indigo-600 text-white' : 'll-surface-alt ll-muted'
                  }`}
                >
                  {t('topCreditCustomers')} ({data.topCustomersByCredit.length})
                </button>
                <button
                  onClick={() => setCustomerTab('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    customerTab === 'all' ? 'bg-indigo-600 text-white' : 'll-surface-alt ll-muted'
                  }`}
                >
                  {t('allCustomersWithCredit')} ({data.allCustomersWithCredit.length})
                </button>
                <button
                  onClick={() => setCustomerTab('active')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    customerTab === 'active' ? 'bg-indigo-600 text-white' : 'll-surface-alt ll-muted'
                  }`}
                >
                  {t('activeInPeriod')} ({data.customersWithActivityInPeriod.length})
                </button>
              </div>
              <Link to="/customers" className="text-xs font-bold text-indigo-500 hover:underline">
                View all →
              </Link>
            </div>
            {displayedCustomers.length === 0 ? (
              <div className="p-8 text-center text-sm ll-muted">No customers in this view yet.</div>
            ) : (
              <div className="divide-y ll-border max-h-96 overflow-y-auto">
                {displayedCustomers.map((c) => (
                  <div key={c.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-indigo-500/5">
                    <div>
                      <div className="font-semibold text-sm">{c.fullName}</div>
                      <div className="text-xs ll-muted">{c.phoneNumber} • {c.email}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`text-sm font-bold ${c.currentBalance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {formatINR(c.currentBalance)}
                      </span>
                      <Link
                        to={`/customers/${c.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg ll-surface-alt border ll-border hover:border-indigo-500 text-xs font-semibold"
                      >
                        Ledger <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Paged Transactions & Payments */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl ll-card shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b ll-border flex items-center justify-between">
                <h2 className="font-bold">{t('allTransactions')}</h2>
                <span className="text-xs ll-muted">{data.allTransactionsPaged.totalItemCount} total</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">Customer</th>
                      <th className="px-4 py-3 text-left">Item</th>
                      <th className="px-4 py-3 text-right">Final</th>
                      <th className="px-4 py-3 text-center">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.allTransactionsPaged.items.map((tItem) => (
                      <tr key={tItem.id}>
                        <td className="px-4 py-3 font-medium">{tItem.customerName}</td>
                        <td className="px-4 py-3 ll-muted">{tItem.productName ?? 'Deleted Item'} × {tItem.quantity}</td>
                        <td className="px-4 py-3 text-right font-semibold">{formatINR(tItem.finalAmount)}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${tItem.isCreditTransaction ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                            {tItem.isCreditTransaction ? 'Credit' : 'Paid'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {data.allTransactionsPaged.items.length === 0 && (
                      <tr><td colSpan={4} className="p-6 text-center ll-muted">No transactions recorded yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {data.allTransactionsPaged.pageCount > 1 && (
                <div className="px-4 py-3 border-t ll-border flex items-center justify-between text-xs ll-muted">
                  <span>Page {data.allTransactionsPaged.pageNumber} of {data.allTransactionsPaged.pageCount}</span>
                  <div className="flex gap-1">
                    <button
                      disabled={txPage <= 1}
                      onClick={() => setTxPage((p) => p - 1)}
                      className="p-1.5 rounded-lg border ll-border disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={txPage >= data.allTransactionsPaged.pageCount}
                      onClick={() => setTxPage((p) => p + 1)}
                      className="p-1.5 rounded-lg border ll-border disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl ll-card shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b ll-border flex items-center justify-between">
                <h2 className="font-bold">{t('allPayments')}</h2>
                <span className="text-xs ll-muted">{data.allPaymentsPaged.totalItemCount} total</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">Customer</th>
                      <th className="px-4 py-3 text-left">Date</th>
                      <th className="px-4 py-3 text-left">Mode</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.allPaymentsPaged.items.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-medium">{p.customerName}</td>
                        <td className="px-4 py-3 ll-muted text-xs">{new Date(p.paymentDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full ll-surface-alt text-xs font-medium">{p.paymentMode}</span></td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-500">{formatINR(p.amountPaid)}</td>
                      </tr>
                    ))}
                    {data.allPaymentsPaged.items.length === 0 && (
                      <tr><td colSpan={4} className="p-6 text-center ll-muted">No payments recorded yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {data.allPaymentsPaged.pageCount > 1 && (
                <div className="px-4 py-3 border-t ll-border flex items-center justify-between text-xs ll-muted">
                  <span>Page {data.allPaymentsPaged.pageNumber} of {data.allPaymentsPaged.pageCount}</span>
                  <div className="flex gap-1">
                    <button
                      disabled={payPage <= 1}
                      onClick={() => setPayPage((p) => p - 1)}
                      className="p-1.5 rounded-lg border ll-border disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={payPage >= data.allPaymentsPaged.pageCount}
                      onClick={() => setPayPage((p) => p + 1)}
                      className="p-1.5 rounded-lg border ll-border disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};
