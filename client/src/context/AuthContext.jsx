import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, resetAuthInterceptorState } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/session');
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      queryClient.clear();
    };
    window.addEventListener('pn:session-expired', handleSessionExpired);
    return () => window.removeEventListener('pn:session-expired', handleSessionExpired);
  }, [queryClient]);

  const login = async (email, password) => {
    resetAuthInterceptorState();
    const { data } = await api.post('/auth/login', { email, password });
    setUser(data.user);
    return data;
  };

  const register = async (name, email, password) => {
    resetAuthInterceptorState();
    const { data } = await api.post('/auth/register', { name, email, password });
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      resetAuthInterceptorState();
      setUser(null);
      queryClient.clear();
    }
  };

  const logoutAll = async () => {
    try {
      await api.post('/auth/logout-all');
    } finally {
      resetAuthInterceptorState();
      setUser(null);
      queryClient.clear();
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, fetchMe, login, register, logout, logoutAll }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
