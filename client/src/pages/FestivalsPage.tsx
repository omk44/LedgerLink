import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit2, Sparkles, X } from 'lucide-react';
import { apiFetch, formatINR } from '../api/client';
import type { DiscountRule, Festival } from '../types/api';

export const FestivalsPage: React.FC = () => {
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [rules, setRules] = useState<DiscountRule[]>([]);
  const [selectedFestivalId, setSelectedFestivalId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [festModal, setFestModal] = useState(false);
  const [editingFest, setEditingFest] = useState<Festival | null>(null);
  const [festForm, setFestForm] = useState({ name: '', startDate: '', endDate: '', description: '', isActive: true });

  const [ruleModal, setRuleModal] = useState(false);
  const [editingRule, setEditingRule] = useState<DiscountRule | null>(null);
  const [ruleForm, setRuleForm] = useState({
    discountPercentage: '5',
    minCustomerCreditBalance: '0',
    maxCustomerCreditBalance: '100000',
    minPurchaseAmount: '100',
    description: '',
  });

  const load = async () => {
    try {
      const fList = await apiFetch<Festival[]>('/api/festivals');
      setFestivals(fList);
      if (fList.length > 0 && selectedFestivalId === null) {
        setSelectedFestivalId(fList[0].id);
      }
      const rList = await apiFetch<DiscountRule[]>('/api/discount-rules');
      setRules(rList);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateFestival = () => {
    setEditingFest(null);
    setFestForm({ name: '', startDate: '', endDate: '', description: '', isActive: true });
    setFestModal(true);
  };

  const openEditFestival = (f: Festival) => {
    setEditingFest(f);
    setFestForm({
      name: f.name,
      startDate: f.startDate.slice(0, 10),
      endDate: f.endDate.slice(0, 10),
      description: f.description ?? '',
      isActive: f.isActive,
    });
    setFestModal(true);
  };

  const handleSaveFestival = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingFest) {
        await apiFetch(`/api/festivals/${editingFest.id}`, {
          method: 'PUT',
          body: JSON.stringify(festForm),
        });
      } else {
        const created = await apiFetch<Festival>('/api/festivals', {
          method: 'POST',
          body: JSON.stringify(festForm),
        });
        setSelectedFestivalId(created.id);
      }
      setFestModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteFestival = async (id: number) => {
    if (!confirm('Delete this festival and its discount rules?')) return;
    await apiFetch(`/api/festivals/${id}`, { method: 'DELETE' });
    if (selectedFestivalId === id) setSelectedFestivalId(null);
    await load();
  };

  const openCreateRule = () => {
    setEditingRule(null);
    setRuleForm({
      discountPercentage: '5',
      minCustomerCreditBalance: '0',
      maxCustomerCreditBalance: '100000',
      minPurchaseAmount: '100',
      description: '',
    });
    setRuleModal(true);
  };

  const openEditRule = (r: DiscountRule) => {
    setEditingRule(r);
    setRuleForm({
      discountPercentage: String(r.discountPercentage),
      minCustomerCreditBalance: String(r.minCustomerCreditBalance),
      maxCustomerCreditBalance: String(r.maxCustomerCreditBalance),
      minPurchaseAmount: String(r.minPurchaseAmount),
      description: r.description ?? '',
    });
    setRuleModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFestivalId) return;
    setError(null);
    try {
      const payload = {
        festivalId: editingRule ? editingRule.festivalId : selectedFestivalId,
        discountPercentage: Number(ruleForm.discountPercentage),
        minCustomerCreditBalance: Number(ruleForm.minCustomerCreditBalance),
        maxCustomerCreditBalance: Number(ruleForm.maxCustomerCreditBalance),
        minPurchaseAmount: Number(ruleForm.minPurchaseAmount),
        description: ruleForm.description || null,
      };
      if (editingRule) {
        await apiFetch(`/api/discount-rules/${editingRule.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/discount-rules', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setRuleModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteRule = async (id: number) => {
    await apiFetch(`/api/discount-rules/${id}`, { method: 'DELETE' });
    await load();
  };

  const visibleRules = rules.filter((r) => r.festivalId === selectedFestivalId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Festivals &amp; Discount Rules</h1>
          <p className="text-sm ll-muted">Configure seasonal promotions based on customer balance &amp; purchase amount</p>
        </div>
        <button
          onClick={openCreateFestival}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> New Festival
        </button>
      </div>

      {error && <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm">{error}</div>}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="ll-card rounded-2xl p-4 space-y-2 h-fit">
          <h2 className="text-xs font-bold uppercase ll-muted px-2 pb-1">Festivals</h2>
          {festivals.length === 0 ? (
            <p className="text-sm ll-muted p-4 text-center">No festivals yet.</p>
          ) : (
            festivals.map((f) => (
              <div
                key={f.id}
                onClick={() => setSelectedFestivalId(f.id)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                  selectedFestivalId === f.id
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'll-border hover:bg-indigo-500/5'
                }`}
              >
                <div>
                  <div className="font-semibold text-sm flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> {f.name}
                    {f.isActive && <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px]">Active</span>}
                  </div>
                  <div className="text-xs ll-muted mt-0.5">
                    {new Date(f.startDate).toLocaleDateString('en-IN')} – {new Date(f.endDate).toLocaleDateString('en-IN')}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditFestival(f);
                    }}
                    className="p-1.5 rounded-lg hover:bg-indigo-500/15 text-indigo-500 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFestival(f.id);
                    }}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-2 ll-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold">Discount Rules</h2>
            {selectedFestivalId && (
              <button
                onClick={openCreateRule}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Rule
              </button>
            )}
          </div>
          {visibleRules.length === 0 ? (
            <p className="text-sm ll-muted py-8 text-center">Select a festival and add discount rules.</p>
          ) : (
            <div className="space-y-3">
              {visibleRules.map((r) => (
                <div key={r.id} className="p-4 rounded-xl border ll-border flex items-center justify-between">
                  <div>
                    <div className="font-bold text-indigo-500 text-base">{r.discountPercentage}% OFF</div>
                    <div className="text-xs ll-muted mt-1">
                      Credit Balance: {formatINR(r.minCustomerCreditBalance)} – {formatINR(r.maxCustomerCreditBalance)} • Min Purchase: {formatINR(r.minPurchaseAmount)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEditRule(r)} className="p-2 rounded-lg text-indigo-500 hover:bg-indigo-500/10 cursor-pointer">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteRule(r.id)} className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {festModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="ll-card rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">{editingFest ? 'Edit Festival' : 'Create Festival'}</h3>
              <button onClick={() => setFestModal(false)}><X className="w-5 h-5 ll-muted" /></button>
            </div>
            <form onSubmit={handleSaveFestival} className="space-y-3.5">
              <input required placeholder="Festival Name (e.g. Diwali Sale)" value={festForm.name} onChange={(e) => setFestForm({ ...festForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border ll-border text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input type="date" required value={festForm.startDate} onChange={(e) => setFestForm({ ...festForm, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border ll-border text-sm" />
                <input type="date" required value={festForm.endDate} onChange={(e) => setFestForm({ ...festForm, endDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border ll-border text-sm" />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={festForm.isActive} onChange={(e) => setFestForm({ ...festForm, isActive: e.target.checked })} /> Active
              </label>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer">Save Festival</button>
            </form>
          </div>
        </div>
      )}

      {ruleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="ll-card rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">{editingRule ? 'Edit Discount Rule' : 'Add Discount Rule'}</h3>
              <button onClick={() => setRuleModal(false)}><X className="w-5 h-5 ll-muted" /></button>
            </div>
            <form onSubmit={handleSaveRule} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold ll-muted mb-1">Discount %</label>
                <input type="number" step="0.01" required value={ruleForm.discountPercentage} onChange={(e) => setRuleForm({ ...ruleForm, discountPercentage: e.target.value })} className="w-full px-3 py-2 rounded-xl border ll-border text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold ll-muted mb-1">Min Balance</label>
                  <input type="number" step="0.01" required value={ruleForm.minCustomerCreditBalance} onChange={(e) => setRuleForm({ ...ruleForm, minCustomerCreditBalance: e.target.value })} className="w-full px-3 py-2 rounded-xl border ll-border text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold ll-muted mb-1">Max Balance</label>
                  <input type="number" step="0.01" required value={ruleForm.maxCustomerCreditBalance} onChange={(e) => setRuleForm({ ...ruleForm, maxCustomerCreditBalance: e.target.value })} className="w-full px-3 py-2 rounded-xl border ll-border text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold ll-muted mb-1">Min Purchase Amount</label>
                <input type="number" step="0.01" required value={ruleForm.minPurchaseAmount} onChange={(e) => setRuleForm({ ...ruleForm, minPurchaseAmount: e.target.value })} className="w-full px-3 py-2 rounded-xl border ll-border text-sm" />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer">Save Rule</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
