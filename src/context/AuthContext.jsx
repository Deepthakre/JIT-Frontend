import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setAccessToken, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  const registerBrowserDevice = useCallback(async () => {
    try {
      let token = localStorage.getItem('jit_device_id');
      if (!token) {
        token = `web-${crypto.randomUUID()}`;
        localStorage.setItem('jit_device_id', token);
      }
      await api.post('/devices/register', { token });
    } catch (_err) {
      // Non-blocking
    }
  }, []);

  const bootstrapSession = useCallback(async () => {
    try {
      const res = await api.post('/auth/refresh');
      const { user: u, accessToken } = res.data.data;
      setAccessToken(accessToken);
      setUser(u);
      registerBrowserDevice();
    } catch (_err) {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession, registerBrowserDevice]);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    bootstrapSession();
  }, [bootstrapSession, clearSession]);

  const login = async ({ identifier, password }) => {
    const res = await api.post('/auth/login', { identifier, password });
    const { user: u, accessToken } = res.data.data;
    setAccessToken(accessToken);
    setUser(u);
    registerBrowserDevice();
    return u;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    return res.data;
  };

  const verifyOtp = async ({ email, code }) => {
    const res = await api.post('/auth/verify-otp', { email, code });
    const { user: u, accessToken } = res.data.data;
    setAccessToken(accessToken);
    setUser(u);
    registerBrowserDevice();
    return u;
  };

  const refreshProfile = async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.data.user);
    return res.data.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (_err) {
      // Ignore network error on logout
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        verifyOtp,
        refreshProfile,
        logout,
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
