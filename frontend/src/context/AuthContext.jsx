import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    const token = sessionStorage.getItem('bookease_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      sessionStorage.removeItem('bookease_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    sessionStorage.setItem('bookease_token', data.token);
    await loadSession();
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    sessionStorage.setItem('bookease_token', data.token);
    await loadSession();
    return data;
  };

  const logout = () => {
    sessionStorage.removeItem('bookease_token');
    setUser(null);
  };

  const getDashboardPath = (role = user?.role) => {
    if (role === 'ROLE_ADMIN') return '/admin/dashboard';
    if (role === 'ROLE_PROVIDER') return '/provider/dashboard';
    return '/customer/dashboard';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: loadSession,
        getDashboardPath,
      }}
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
