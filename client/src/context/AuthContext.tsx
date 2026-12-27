import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, refreshAccessToken, setAccessToken } from '../api/client';
import type { AuthResponse, UserInfo } from '../types/api';

interface AuthContextValue {
  user: UserInfo | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  registerShop: (payload: {
    shopName: string;
    shopEmail: string;
    phoneNumber?: string;
    address?: string;
    adminName: string;
    adminEmail: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  applyAuthUpdate: (auth: AuthResponse) => void;
  updateShopNameInContext: (shopName: string) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await refreshAccessToken();
      if (token) {
        try {
          const me = await apiFetch<UserInfo>('/api/auth/me');
          setUser(me);
        } catch {
          setAccessToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  const registerShop = useCallback(
    async (payload: {
      shopName: string;
      shopEmail: string;
      phoneNumber?: string;
      address?: string;
      adminName: string;
      adminEmail: string;
      password: string;
    }) => {
      const data = await apiFetch<AuthResponse>('/api/auth/register-shop', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAccessToken(data.accessToken);
      setUser(data.user);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' }, false);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const applyAuthUpdate = useCallback((auth: AuthResponse) => {
    setAccessToken(auth.accessToken);
    setUser(auth.user);
  }, []);

  const updateShopNameInContext = useCallback((shopName: string) => {
    setUser((prev) => (prev ? { ...prev, shopName } : prev));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, registerShop, logout, applyAuthUpdate, updateShopNameInContext }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
