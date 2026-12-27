import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QrCode, Mail, Lock, ArrowRight, ShieldCheck, Sparkles, BarChart3, Languages } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage, type LangCode } from '../context/LanguageContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-4">
      <div className="max-w-5xl w-full grid lg:grid-cols-5 bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Left Hero */}
        <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white p-8 lg:p-10 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-6">
              <QrCode className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">LedgerLink</h1>
            <p className="text-indigo-100 mt-2 text-sm leading-relaxed">
              Modern Digital Khata &amp; QR-powered customer credit management for retail &amp; wholesale shops.
            </p>
          </div>

          <div className="space-y-4 my-8">
            <div className="flex items-start gap-3">
              <QrCode className="w-5 h-5 text-indigo-200 shrink-0 mt-0.5" />
              <div className="text-sm text-indigo-50">Instant QR customer identification &amp; digital receipts</div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-indigo-200 shrink-0 mt-0.5" />
              <div className="text-sm text-indigo-50">Smart festival discount rules &amp; automated reminders</div>
            </div>
            <div className="flex items-start gap-3">
              <BarChart3 className="w-5 h-5 text-indigo-200 shrink-0 mt-0.5" />
              <div className="text-sm text-indigo-50">Multi-tenant shop isolation with Owner &amp; Admin roles</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-indigo-200">
            <ShieldCheck className="w-4 h-4" />
            JWT + BCrypt Secured SaaS
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-3 p-8 lg:p-12 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{t('welcomeBack')}</h2>
              <p className="text-slate-500 text-sm mt-1">{t('signInSubtitle')}</p>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200">
              <Languages className="w-3.5 h-3.5 text-indigo-600" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as LangCode)}
                className="text-xs font-semibold bg-transparent outline-none cursor-pointer text-slate-700"
              >
                <option value="en-IN">English</option>
                <option value="hi-IN">हिंदी</option>
                <option value="gu-IN">ગુજરાતી</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourshop.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-semibold text-indigo-600 hover:underline">
                {t('forgotPassword')}
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center text-sm text-slate-600">
            New merchant on LedgerLink?{' '}
            <Link to="/register-shop" className="font-semibold text-indigo-600 hover:text-indigo-700">
              {t('registerYourShop')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
