"use client";

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useNavigate } from "./router";
import { installFetchCredentialsPatch } from "./fetch-patch";

installFetchCredentialsPatch();

interface AuthUser { id: string; name: string | null; email: string; emailVerified: string | null; }
interface VerifyOtpResult { ok: boolean; user?: AuthUser; error?: string; }
interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  verifyOtp: (email: string, code: string) => Promise<VerifyOtpResult>;
}

const Ctx = createContext<AuthCtx>({ user: null, loading: true, refresh: async () => {}, logout: async () => {}, verifyOtp: async () => ({ ok: false }) });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" });
      const data = await res.json();
      setUser(data.user || null);
    } catch { setUser(null); }
    finally { setLoading(false); }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    setUser(null);
    navigate("/login");
  }, [navigate]);

  const verifyOtp = useCallback(async (email: string, code: string): Promise<VerifyOtpResult> => {
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }), credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data.ok) { setUser(data.user); return { ok: true, user: data.user }; }
      return { ok: false, error: data.error || "Verification failed" };
    } catch (e: any) { return { ok: false, error: e.message }; }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return <Ctx.Provider value={{ user, loading, refresh, logout, verifyOtp }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);