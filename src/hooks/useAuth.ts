import React, { createContext, useContext, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const STORAGE_KEY = 'campus_user';

export interface UserInfo {
  id: number;
  username: string;
  name: string;
  email?: string;
  role?: string;
  avatar_url?: string;
  status?: string;
}

interface AuthCtx {
  user: UserInfo | null;
  saveUser: (u: UserInfo) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx | null>(null);

function readUser(): UserInfo | null {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); }
  catch { return null; }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(readUser);
  const navigate = useNavigate();

  const saveUser = useCallback((u: UserInfo) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    navigate('/user/login');
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, saveUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// 通用 hook，不强制登录
export function useAuth(): AuthCtx;
// 带 requireLogin 参数的重载
export function useAuth(requireLogin: boolean): AuthCtx;
export function useAuth(requireLogin = false) {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');

  const navigate = useNavigate();
  // 需要登录但没登录时跳转
  if (requireLogin && !ctx.user) {
    // 用 setTimeout 避免在 render 中直接 navigate
    setTimeout(() => navigate('/user/login'), 0);
  }

  return ctx;
}
