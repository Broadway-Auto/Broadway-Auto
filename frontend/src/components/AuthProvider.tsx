"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getStoredToken, clearStoredToken, setStoredToken, login as apiLogin, LoginResponse, AUTH_LOGOUT_EVENT } from "../lib/authApi";

type AuthContextValue = {
  isAdmin: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setToken(getStoredToken());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const onLogout = () => setToken(null);
    window.addEventListener(AUTH_LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const data: LoginResponse = await apiLogin(username, password);
    setStoredToken(data.token);
    setToken(data.token);
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
  }, []);

  const value: AuthContextValue = {
    isAdmin: !!token,
    isLoading,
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
