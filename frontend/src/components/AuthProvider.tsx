"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  getStoredToken,
  setStoredToken,
  login as apiLogin,
  LoginResponse,
  AUTH_LOGOUT_EVENT,
  isJwtExpired,
  getJwtExpiresAtMs,
  clearStoredTokenAndNotify,
  JWT_EXPIRY_SKEW_MS,
  resolveAdminRole,
  type AdminRoleLevel,
} from "../lib/authApi";

type AuthContextValue = {
  isAdmin: boolean;
  isLoading: boolean;
  /** Owner can manage other admins; derived from JWT. */
  isOwner: boolean;
  adminRole: AdminRoleLevel | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const onLogout = () => setToken(null);
    window.addEventListener(AUTH_LOGOUT_EVENT, onLogout);

    queueMicrotask(() => {
      const stored = getStoredToken();
      if (stored && isJwtExpired(stored)) {
        clearStoredTokenAndNotify();
      } else {
        setToken(stored);
      }
      setIsLoading(false);
    });

    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout);
  }, []);

  /** When the JWT hits exp, log out. (Timers in background tabs can fire late; visibility handler below covers that.) */
  useEffect(() => {
    if (!token) return;
    if (isJwtExpired(token)) {
      clearStoredTokenAndNotify();
      return;
    }
    const expMs = getJwtExpiresAtMs(token);
    if (expMs === null) {
      clearStoredTokenAndNotify();
      return;
    }
    const delay = Math.max(0, expMs - Date.now() - JWT_EXPIRY_SKEW_MS);
    const id = window.setTimeout(() => {
      clearStoredTokenAndNotify();
    }, delay);
    return () => window.clearTimeout(id);
  }, [token]);

  /** After the tab was backgrounded, re-check expiry (setTimeout may have been delayed). */
  useEffect(() => {
    const revalidate = () => {
      const stored = getStoredToken();
      if (stored && isJwtExpired(stored)) clearStoredTokenAndNotify();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") revalidate();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", revalidate);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", revalidate);
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const data: LoginResponse = await apiLogin(username, password);
    setStoredToken(data.token, { role: data.role });
    setToken(data.token);
  }, []);

  const logout = useCallback(() => {
    clearStoredTokenAndNotify();
  }, []);

  const adminRole = useMemo(() => resolveAdminRole(token), [token]);
  const isOwner = adminRole === "Owner";

  const value: AuthContextValue = {
    isAdmin: !!token,
    isLoading,
    isOwner,
    adminRole,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
