"use client";

import { create } from "zustand";
import { useEffect } from "react";
import { CheckCircle2, X, AlertCircle, Info } from "lucide-react";

type ConfirmType = "success" | "error" | "info";

interface ConfirmState {
  open: boolean;
  type: ConfirmType;
  title: string;
  description?: string;
  timeout: number | null;
  show: (opts: { type?: ConfirmType; title: string; description?: string; timeout?: number }) => void;
  dismiss: () => void;
}

export const useSideConfirmation = create<ConfirmState>((set, get) => ({
  open: false,
  type: "success",
  title: "",
  description: "",
  timeout: null,
  show: ({ type = "success", title, description, timeout = 4000 }) => {
    if (get().timeout) window.clearTimeout(get().timeout!);
    const t = timeout > 0 ? window.setTimeout(() => get().dismiss(), timeout) : null;
    set({ open: true, type, title, description, timeout: t });
  },
  dismiss: () => {
    if (get().timeout) window.clearTimeout(get().timeout!);
    set({ open: false, timeout: null });
  },
}));

export function SideConfirmation() {
  const { open, type, title, description, dismiss } = useSideConfirmation();

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") dismiss(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, dismiss]);

  if (!open) return null;

  const Icon = type === "success" ? CheckCircle2 : type === "error" ? AlertCircle : Info;
  const accent = type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-900" : type === "error" ? "bg-red-50 border-red-200 text-red-900" : "bg-stone-50 border-stone-200 text-stone-900";
  const iconColor = type === "success" ? "text-emerald-600" : type === "error" ? "text-red-600" : "text-stone-600";

  return (
    <>
      <div className="fixed inset-0 z-40 pointer-events-auto" onClick={dismiss} aria-hidden />
      <div role="alert" aria-live="assertive" className={`fixed top-4 right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)] rounded-lg border shadow-xl ${accent} pointer-events-auto`} style={{ animation: "slideInRight 220ms ease-out" }}>
        <div className="p-4 flex items-start gap-3">
          <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${iconColor}`} />
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm">{title}</div>
            {description && <div className="text-xs mt-1 opacity-90 break-words">{description}</div>}
          </div>
          <button onClick={dismiss} className="text-current opacity-50 hover:opacity-100 transition" aria-label="Dismiss"><X className="w-4 h-4" /></button>
        </div>
        <div className="h-0.5 bg-current opacity-20 origin-left" style={{ animation: "shrinkBar 4000ms linear" }} />
      </div>
      <style jsx>{`
        @keyframes slideInRight { from { transform: translateX(120%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes shrinkBar { from { transform: scaleX(1); } to { transform: scaleX(0); } }
      `}</style>
    </>
  );
}