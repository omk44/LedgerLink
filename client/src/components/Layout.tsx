import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  QrCode,
  Users,
  Package,
  Sparkles,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Store,
  Crown,
  Settings,
  Palette,
  Languages,
  Sun,
  Moon,
  Flame,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, type AppTheme } from '../context/ThemeContext';
import { useLanguage, type LangCode } from '../context/LanguageContext';

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { to: '/scan', label: t('scanAndTransact'), icon: QrCode },
    { to: '/customers', label: t('customers'), icon: Users },
    { to: '/products', label: t('products'), icon: Package },
    { to: '/festivals', label: t('festivalsAndOffers'), icon: Sparkles },
    ...(user?.role === 'Owner'
      ? [{ to: '/team', label: t('manageAdmins'), icon: ShieldCheck }]
      : []),
    { to: '/settings', label: t('profileAndShop'), icon: Settings },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
      isActive
        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
        : 'text-slate-600 hover:bg-indigo-500/10 hover:text-indigo-600'
    }`;

  const themeOptions: { id: AppTheme; label: string; icon: React.ReactNode }[] = [
    { id: 'aurora', label: 'Aurora', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'midnight', label: 'Midnight', icon: <Moon className="w-3.5 h-3.5" /> },
    { id: 'sunset', label: 'Sunset', icon: <Flame className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col ll-card border-r no-print">
        <div className="p-5 border-b ll-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold tracking-tight leading-none text-base">{t('appName')}</div>
            <div className="text-[11px] font-medium ll-muted mt-1">{t('tagline')}</div>
          </div>
        </div>

        <div className="px-4 py-3 mx-3 mt-4 rounded-2xl ll-surface-alt border ll-border">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider ll-muted">
            <Store className="w-3.5 h-3.5 text-indigo-500" />
            {t('activeShop')}
          </div>
          <div className="text-sm font-bold truncate mt-0.5">{user?.shopName}</div>
        </div>

        <nav className="flex-1 p-3 space-y-1 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t ll-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{user?.fullName}</div>
              <div className="text-xs ll-muted truncate">{user?.email}</div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                user?.role === 'Owner'
                  ? 'bg-indigo-500/15 text-indigo-500'
                  : 'bg-slate-500/15 ll-muted'
              }`}
            >
              {user?.role === 'Owner' && <Crown className="w-3 h-3" />}
              {user?.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t('signOut')}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-72 ll-card shadow-2xl flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b ll-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white">
                  <QrCode className="w-5 h-5" />
                </div>
                <span className="font-bold">{t('appName')}</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 mt-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink key={item.to} to={item.to} className={linkClass} onClick={() => setMobileOpen(false)}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-rose-500 bg-rose-500/10"
            >
              <LogOut className="w-4 h-4" />
              {t('signOut')}
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar (Desktop + Mobile) */}
        <header className="sticky top-0 z-30 ll-card border-b px-4 sm:px-6 py-3 flex items-center justify-between gap-3 backdrop-blur-md no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-indigo-500/10"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold ll-muted">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{user?.shopName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Switcher Pills */}
            <div className="flex items-center gap-1 p-1 rounded-xl ll-surface-alt border ll-border">
              <Palette className="w-3.5 h-3.5 ll-muted ml-1.5 hidden sm:block" />
              {themeOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setTheme(opt.id)}
                  title={opt.label}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    theme === opt.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'll-muted hover:text-indigo-500'
                  }`}
                >
                  {opt.icon}
                  <span className="hidden md:inline">{opt.label}</span>
                </button>
              ))}
            </div>

            {/* Language Selector */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl ll-surface-alt border ll-border">
              <Languages className="w-3.5 h-3.5 text-indigo-500" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as LangCode)}
                aria-label="Language"
                className="text-xs font-semibold bg-transparent outline-none cursor-pointer"
              >
                <option value="en-IN">English</option>
                <option value="hi-IN">हिंदी</option>
                <option value="gu-IN">ગુજરાતી</option>
              </select>
            </div>

            <NavLink
              to="/scan"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-sm shadow-indigo-500/30"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('scanAndTransact')}</span>
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
