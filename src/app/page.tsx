"use client";

import { AuthProvider, useAuth } from "@/lib/client/auth-context";
import { useRoute, useNavigate } from "@/lib/client/router";
import { LandingPage } from "@/components/menuforge/landing";
import { AuthPage } from "@/components/menuforge/auth";
import { DashboardShell } from "@/components/menuforge/dashboard-shell";
import { CustomerApp } from "@/components/customer/customer-app";

function Router() {
  const route = useRoute();
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  if (route.path.startsWith("/r/")) {
    const slug = route.path.split("/")[2];
    return <CustomerApp slug={slug} tablePublicId={route.query.get("t") || undefined} />;
  }

  if (loading) {
    return (<div className="min-h-screen flex items-center justify-center bg-stone-50"><div className="text-stone-500">Loading MENUFORGE…</div></div>);
  }

  if (route.path === "/login" || route.path === "/register") {
    if (user) { navigate("/dashboard"); return null; }
    return <AuthPage mode={route.path === "/register" ? "register" : "login"} />;
  }

  if (route.path === "/dashboard" || route.path.startsWith("/dashboard/")) {
    if (!user) { navigate("/login"); return null; }
    return <DashboardShell />;
  }

  return <LandingPage />;
}

export default function Home() {
  return (<AuthProvider><Router /></AuthProvider>);
}