import React, { useEffect, useState } from 'react';
import { Store, User, Save, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AuthResponse, ShopDetails } from '../types/api';

export const ShopSettingsPage: React.FC = () => {
  const { user, applyAuthUpdate, updateShopNameInContext } = useAuth();
  const isOwner = user?.role === 'Owner';

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    newPassword: '',
  });
  const [shopForm, setShopForm] = useState({
    shopName: '',
    shopEmail: '',
    phoneNumber: '',
    address: '',
  });
  const [shopMeta, setShopMeta] = useState<ShopDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ShopDetails>('/api/auth/shop')
      .then((s) => {
        setShopMeta(s);
        setShopForm({
          shopName: s.shopName,
          shopEmail: s.shopEmail,
          phoneNumber: s.phoneNumber ?? '',
          address: s.address ?? '',
        });
      })
      .catch((err: any) => setError(err.message));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const updated = await apiFetch<AuthResponse>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: profileForm.fullName,
          email: profileForm.email,
          newPassword: profileForm.newPassword.trim() ? profileForm.newPassword : null,
        }),
      });
      applyAuthUpdate(updated);
      setProfileForm((prev) => ({ ...prev, newPassword: '' }));
      setNotice('Your profile has been updated.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const updated = await apiFetch<ShopDetails>('/api/auth/shop', {
        method: 'PUT',
        body: JSON.stringify({
          shopName: shopForm.shopName,
          shopEmail: shopForm.shopEmail,
          phoneNumber: shopForm.phoneNumber || null,
          address: shopForm.address || null,
        }),
      });
      setShopMeta(updated);
      updateShopNameInContext(updated.shopName);
      setNotice('Shop registered details updated.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile &amp; Shop Settings</h1>
        <p className="text-sm text-slate-500">Update your personal credentials and shop details</p>
      </div>

      {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* My Profile */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-indigo-600" /> My Profile ({user?.role})
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name / Username</label>
              <input
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                New Password <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="password"
                value={profileForm.newPassword}
                onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                placeholder="Leave blank to keep current password"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save My Profile
            </button>
          </form>
        </div>

        {/* Shop Details */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Store className="w-5 h-5 text-indigo-600" /> Shop Registered Details
            </h2>
            {shopMeta && (
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                {shopMeta.subscriptionPlan} Plan
              </span>
            )}
          </div>

          <form onSubmit={handleSaveShop} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Shop Name</label>
              <input
                required
                disabled={!isOwner}
                value={shopForm.shopName}
                onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Shop Email</label>
              <input
                type="email"
                required
                disabled={!isOwner}
                value={shopForm.shopEmail}
                onChange={(e) => setShopForm({ ...shopForm, shopEmail: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
              <input
                disabled={!isOwner}
                value={shopForm.phoneNumber}
                onChange={(e) => setShopForm({ ...shopForm, phoneNumber: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
              <input
                disabled={!isOwner}
                value={shopForm.address}
                onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50"
              />
            </div>
            {isOwner ? (
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save Shop Details
              </button>
            ) : (
              <p className="text-xs text-slate-400">Only the Shop Owner can modify shop registration details.</p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
