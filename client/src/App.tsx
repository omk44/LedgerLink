import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterShopPage } from './pages/RegisterShopPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { CustomersPage } from './pages/CustomersPage';
import { CustomerDetailsPage } from './pages/CustomerDetailsPage';
import { ProductsPage } from './pages/ProductsPage';
import { ScanPage } from './pages/ScanPage';
import { FestivalsPage } from './pages/FestivalsPage';
import { TeamPage } from './pages/TeamPage';
import { ShopSettingsPage } from './pages/ShopSettingsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode; ownerOnly?: boolean }> = ({
  children,
  ownerOnly = false,
}) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center ll-muted text-sm">
        Loading LedgerLink...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (ownerOnly && user.role !== 'Owner') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register-shop" element={<RegisterShopPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="scan" element={<ScanPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="customers/:id" element={<CustomerDetailsPage />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="festivals" element={<FestivalsPage />} />
                <Route
                  path="team"
                  element={
                    <ProtectedRoute ownerOnly>
                      <TeamPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="settings" element={<ShopSettingsPage />} />
                <Route path="profile" element={<ShopSettingsPage />} />
                <Route path="shop" element={<ShopSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;
