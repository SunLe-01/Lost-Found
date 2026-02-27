import { useState, useEffect, useCallback } from 'react';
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

export function useAuth(requireLogin = false) {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserInfo | null>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); }
    catch { return null; }
  });

  useEffect(() => {
    if (requireLogin && !user) navigate('/user/login');
  }, [requireLogin, user, navigate]);

  const saveUser = useCallback((u: UserInfo) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    navigate('/user/login');
  }, [navigate]);

  return { user, saveUser, logout };
}
