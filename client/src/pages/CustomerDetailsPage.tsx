import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  ShoppingCart,
  Wallet,
  Sparkles,
  Printer,
  X,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, formatINR } from '../api/client';
import type { CalculateDiscountResponse, CustomerDetails, Receipt } from '../types/api';

export const CustomerDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [details, setDetails] = useState<CustomerDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Item Form
  const [productId, setProductId] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [isCredit, setIsCredit] = useState<boolean>(true);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [festivalId, setFestivalId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [discountPreview, setDiscountPreview] = useState<CalculateDiscountResponse | null>(null);

  // Add Payment Form
  const [amountPaid, setAmountPaid] = useState('');
  const [repayMode, setRepayMode] = useState('Cash');

  // Pagination
  const [txPage, setTxPage] = useState(1);
  const [payPage, setPayPage] = useState(1);

  // Receipt Modal
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  const load = async (tp = txPage, pp = payPage) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await apiFetch<CustomerDetails>(
        `/api/transactions/customer/${id}?transactionPage=${tp}&paymentPage=${pp}`
      );
      setDetails(data);
      if (data.products.length > 0 && productId === 0) {
        setProductId(data.products[0].id);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(txPage, payPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, txPage, payPage]);

  // Live discount preview
  useEffect(() => {
    if (!id || !productId || quantity <= 0 || !festivalId) {
      setDiscountPreview(null);
      return;
    }
    apiFetch<CalculateDiscountResponse>('/api/transactions/calculate-discount', {
      method: 'POST',
      body: JSON.stringify({
        customerId: id,
        productId,
        quantity,
        applyDiscountFestivalId: Number(festivalId),
      }),
    })
      .then(setDiscountPreview)
      .catch(() => setDiscountPreview(null));
  }, [id, productId, quantity, festivalId]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setError(null);
    setNotice(null);
    try {
      const rec = await apiFetch<Receipt>('/api/transactions/add-item', {
        method: 'POST',
        body: JSON.stringify({
          customerId: id,
          productId,
          quantity,
          isCreditTransaction: isCredit,
          notes: notes || null,
          paymentMode: isCredit ? null : paymentMode,
          applyDiscountFestivalId: festivalId ? Number(festivalId) : null,
        }),
      });
      setReceipt(rec);
      setNotes('');
      setFestivalId('');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setError(null);
    setNotice(null);
    try {
      const rec = await apiFetch<Receipt>('/api/transactions/add-payment', {
        method: 'POST',
        body: JSON.stringify({
          customerId: id,
          amountPaid: Number(amountPaid),
          paymentMode: repayMode,
        }),
      });
      setReceipt(rec);
      setAmountPaid('');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSendReminder = async () => {
    if (!id) return;
    setSendingEmail(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/transactions/customer/${id}/send-reminder`, {
        method: 'POST',
      });
      setNotice(res.message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading && !details) {
    return <div className="p-8 text-center text-slate-500">Loading customer ledger...</div>;
  }

  if (!details) {
    return <div className="p-6 rounded-xl bg-rose-50 text-rose-700">{error || 'Customer not found'}</div>;
  }

  const { customer, products, transactions, payments, activeFestivals } = details;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/customers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600">
          <ArrowLeft className="w-4 h-4" /> Back to Customers
        </Link>
      </div>

      {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </div>
      )}

      {activeFestivals.length > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-sm text-amber-600">
            <Sparkles className="w-4 h-4 shrink-0" />
            Active Festival Offers: {activeFestivals.map((f) => f.name).join(', ')}
          </div>
          {details.activeDiscountRules.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {details.activeDiscountRules.map((r) => (
                <span key={r.id} className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 text-xs font-semibold">
                  {r.discountPercentage}% OFF (Min {formatINR(r.minPurchaseAmount)})
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Customer Profile & Balance */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5 h-fit">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{customer.fullName}</h1>
            <p className="text-sm text-slate-500 mt-1">{customer.phoneNumber} • {customer.email}</p>
            {customer.address && <p className="text-xs text-slate-400 mt-1">{customer.address}</p>}
          </div>

          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100">
            <div className="text-xs font-semibold uppercase text-rose-600">Current Outstanding Balance</div>
            <div className="text-3xl font-extrabold text-rose-700 mt-1">{formatINR(customer.currentBalance)}</div>
          </div>

          {customer.currentBalance > 0 && (
            <button
              onClick={handleSendReminder}
              disabled={sendingEmail}
              className="w-full py-2.5 px-4 rounded-xl border-2 border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              {sendingEmail ? 'Sending Email...' : 'Send Payment Reminder Email'}
            </button>
          )}
        </div>

        {/* Forms */}
        <div className="lg:col-span-2 grid md:grid-cols-2 gap-6">
          {/* Record Sale */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <ShoppingCart className="w-5 h-5 text-indigo-600" /> Record Sale
            </h2>
            <form onSubmit={handleAddItem} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Product</label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.quantityValue} {p.quantityUnit}) — {formatINR(p.price)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 cursor-pointer text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isCredit}
                  onChange={(e) => setIsCredit(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600"
                />
                Add to Credit (Khata)
              </label>

              {!isCredit && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Mode</label>
                  <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              )}

              {activeFestivals.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Festival Discount</label>
                  <select value={festivalId} onChange={(e) => setFestivalId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                    <option value="">No Discount</option>
                    {activeFestivals.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {discountPreview && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-xs space-y-1">
                  <div className="font-semibold text-indigo-800">{discountPreview.message}</div>
                  <div className="flex justify-between"><span>Original:</span><span>{formatINR(discountPreview.originalAmount)}</span></div>
                  <div className="flex justify-between text-emerald-700"><span>Discount ({discountPreview.discountPercentage}%):</span><span>-{formatINR(discountPreview.discountAmount)}</span></div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-indigo-200"><span>Final:</span><span>{formatINR(discountPreview.finalAmount)}</span></div>
                </div>
              )}

              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />

              <button
                type="submit"
                disabled={products.length === 0}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                Record Sale &amp; Generate Receipt
              </button>
            </form>
          </div>

          {/* Record Payment */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs h-fit">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Wallet className="w-5 h-5 text-emerald-600" /> Record Payment
            </h2>
            <form onSubmit={handleAddPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount Paid (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Mode</label>
                <select value={repayMode} onChange={(e) => setRepayMode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                Record Payment
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* History Tables */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-slate-900">Transaction History</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Item</th>
                  <th className="px-4 py-2.5 text-right">Final</th>
                  <th className="px-4 py-2.5 text-center">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.items.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900">{t.productName ?? 'Deleted Item'} × {t.quantity}</div>
                      <div className="text-xs text-slate-400">{new Date(t.purchaseDate).toLocaleString('en-IN')}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatINR(t.finalAmount)}</td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${t.isCreditTransaction ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {t.isCreditTransaction ? 'Credit' : 'Paid'}
                      </span>
                    </td>
                  </tr>
                ))}
                {transactions.items.length === 0 && (
                  <tr><td colSpan={3} className="p-6 text-center text-slate-500">No transactions yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {transactions.pageCount > 1 && (
            <div className="px-4 py-2.5 border-t ll-border flex items-center justify-between text-xs ll-muted">
              <span>Page {transactions.pageNumber} of {transactions.pageCount}</span>
              <div className="flex gap-1.5">
                <button disabled={txPage <= 1} onClick={() => setTxPage((p) => p - 1)} className="px-2.5 py-1 rounded border ll-border disabled:opacity-40 cursor-pointer">Prev</button>
                <button disabled={txPage >= transactions.pageCount} onClick={() => setTxPage((p) => p + 1)} className="px-2.5 py-1 rounded border ll-border disabled:opacity-40 cursor-pointer">Next</button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-slate-900">Payment History</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Date</th>
                  <th className="px-4 py-2.5 text-left">Mode</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.items.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{new Date(p.paymentDate).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs">{p.paymentMode}</span></td>
                    <td className="px-4 py-2.5 text-right font-semibold text-emerald-600">{formatINR(p.amountPaid)}</td>
                  </tr>
                ))}
                {payments.items.length === 0 && (
                  <tr><td colSpan={3} className="p-6 text-center text-slate-500">No payments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {payments.pageCount > 1 && (
            <div className="px-4 py-2.5 border-t ll-border flex items-center justify-between text-xs ll-muted">
              <span>Page {payments.pageNumber} of {payments.pageCount}</span>
              <div className="flex gap-1.5">
                <button disabled={payPage <= 1} onClick={() => setPayPage((p) => p - 1)} className="px-2.5 py-1 rounded border ll-border disabled:opacity-40 cursor-pointer">Prev</button>
                <button disabled={payPage >= payments.pageCount} onClick={() => setPayPage((p) => p + 1)} className="px-2.5 py-1 rounded border ll-border disabled:opacity-40 cursor-pointer">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
              <h3 className="font-bold text-slate-900">{receipt.receiptType} Receipt</h3>
              <button onClick={() => setReceipt(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="text-center">
              <div className="text-lg font-extrabold text-slate-900">{receipt.shopName}</div>
              <div className="text-xs text-slate-500">Processed by {receipt.adminName} • {new Date(receipt.receiptDate).toLocaleString('en-IN')}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 text-sm space-y-2">
              <div className="flex justify-between"><span className="text-slate-500">Customer:</span><span className="font-semibold">{receipt.customer.fullName}</span></div>
              {receipt.transaction && (
                <>
                  <div className="flex justify-between"><span className="text-slate-500">Item:</span><span>{receipt.transaction.productName} × {receipt.transaction.quantity}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Discount:</span><span>-{formatINR(receipt.transaction.discountAmount)}</span></div>
                  <div className="flex justify-between font-bold"><span>Final Amount:</span><span>{formatINR(receipt.transaction.finalAmount)}</span></div>
                </>
              )}
              {receipt.payment && (
                <>
                  <div className="flex justify-between"><span className="text-slate-500">Mode:</span><span>{receipt.payment.paymentMode}</span></div>
                  <div className="flex justify-between font-bold text-emerald-700"><span>Paid:</span><span>{formatINR(receipt.payment.amountPaid)}</span></div>
                </>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-rose-700">
                <span>Updated Balance:</span>
                <span>{formatINR(receipt.customerNewBalance)}</span>
              </div>
            </div>
            <div className="flex gap-2 no-print">
              <button onClick={() => window.print()} className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer">
                <Printer className="w-4 h-4" /> Print
              </button>
              <button onClick={() => setReceipt(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
