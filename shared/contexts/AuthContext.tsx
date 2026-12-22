"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api } from "../lib/api";
import { User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<void>;
  googleLogin: (credential: string) => Promise<void>;
  facebookLogin: (accessToken: string) => Promise<void>;
  discordLogin: (code: string, redirectUri: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("mg_token");
    if (token) {
      api.me()
        .then(setUser)
        .catch(() => localStorage.removeItem("mg_token"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const { token, user: u } = await api.login({ email, password });
    localStorage.setItem("mg_token", token);
    setUser(u);
  };

  const adminLogin = async (email: string, password: string) => {
    const { token, user: u } = await api.adminLogin({ email, password });
    localStorage.setItem("mg_token", token);
    setUser(u);
  };

  const googleLogin = async (credential: string) => {
    const { token, user: u } = await api.googleAuth(credential);
    localStorage.setItem("mg_token", token);
    setUser(u);
  };

  const facebookLogin = async (accessToken: string) => {
    const { token, user: u } = await api.facebookAuth(accessToken);
    localStorage.setItem("mg_token", token);
    setUser(u);
  };

  const discordLogin = async (code: string, redirectUri: string) => {
    const { token, user: u } = await api.discordAuth(code, redirectUri);
    localStorage.setItem("mg_token", token);
    setUser(u);
  };

  const register = async (username: string, email: string, password: string) => {
    const { token, user: u } = await api.register({ username, email, password });
    localStorage.setItem("mg_token", token);
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem("mg_token");
    setUser(null);
  };

  const refreshUser = async () => {
    const u = await api.me();
    setUser(u);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, adminLogin, googleLogin, facebookLogin, discordLogin, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
