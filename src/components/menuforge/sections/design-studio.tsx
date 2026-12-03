"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Save, Loader2, RotateCcw, Smartphone, Tablet, Monitor } from "lucide-react";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; slug: string; name: string; }

interface Branding {
  template: string;
  primaryColor: string;
  secondaryColor: string;
  bgColor: string;
  font: string;
  layout: string;
  imageShape: string;
}

const TEMPLATES = [
  { id: "premium-restaurant", name: "Premium restaurant", primary: "#1F2937", secondary: "#B45309", bg: "#FFFFFF" },
  { id: "minimal-modern", name: "Minimal modern", primary: "#0F172A", secondary: "#64748B", bg: "#FFFFFF" },
  { id: "indian-restaurant", name: "Indian restaurant", primary: "#B91C1C", secondary: "#F59E0B", bg: "#FFFBEB" },
  { id: "cafe-bakery", name: "Cafe & bakery", primary: "#92400E", secondary: "#D97706", bg: "#FEF3C7" },
  { id: "fast-food", name: "Fast food", primary: "#DC2626", secondary: "#FACC15", bg: "#FFFFFF" },
  { id: "street-food", name: "Street food", primary: "#EA580C", secondary: "#16A34A", bg: "#FFF7ED" },
  { id: "fine-dining", name: "Fine dining", primary: "#0C0A09", secondary: "#A16207", bg: "#FAFAF9" },
  { id: "traditional-indian", name: "Traditional Indian", primary: "#7C2D12", secondary: "#CA8A04", bg: "#FFFBEB" },
  { id: "dark-premium", name: "Dark premium", primary: "#F59E0B", secondary: "#A855F7", bg: "#0C0A09" },
  { id: "clean-white", name: "Clean white", primary: "#000000", secondary: "#3B82F6", bg: "#FFFFFF" },
  { id: "custom-blank", name: "Custom blank", primary: "#000000", secondary: "#666666", bg: "#FFFFFF" },
];

const FONTS = ["Inter", "Poppins", "Geist", "System UI", "Serif", "Georgia"];
const LAYOUTS = ["list", "grid", "compact"];
const SHAPES = ["rounded", "square", "circle"];

export function DesignStudioSection({ restaurant }: { restaurant: Restaurant }) {
  const [branding, setBranding] = useState<Branding>({
    template: "minimal-modern",
    primaryColor: "#0F172A",
    secondaryColor: "#64748B",
    bgColor: "#FFFFFF",
    font: "Inter",
    layout: "list",
    imageShape: "rounded",
  });
  const [saving, setSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.restaurant?.branding) {
          setBranding({ ...branding, ...d.restaurant.branding });
        }
      });
  }, [restaurant.id]);

  const applyTemplate = (t: typeof TEMPLATES[0]) => {
    setBranding({
      ...branding,
      template: t.id,
      primaryColor: t.primary,
      secondaryColor: t.secondary,
      bgColor: t.bg,
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branding }),
      });
      if (!res.ok) throw new Error("Failed to save");
      useSideConfirmation.getState().show({
        type: "success",
        title: "Design saved",
        description: "Your customer menu, basket and checkout now use the new theme.",
      });
    } catch (e: any) {
      useSideConfirmation.getState().show({
        type: "error",
        title: "Save failed",
        description: e.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setBranding({
      template: "minimal-modern",
      primaryColor: "#0F172A",
      secondaryColor: "#64748B",
      bgColor: "#FFFFFF",
      font: "Inter",
      layout: "list",
      imageShape: "rounded",
    });
  };

  const previewWidth = previewDevice === "mobile" ? 360 : previewDevice === "tablet" ? 768 : 1024;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Design studio</h1>
          <p className="text-sm text-stone-500 mt-1">Customise your customer-facing menu.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={reset}><RotateCcw className="w-4 h-4 mr-2" /> Reset</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save design
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Card className="bg-white">
            <CardHeader><CardTitle className="text-base">Template</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => applyTemplate(t)}
                  className={`p-3 rounded-md border-2 text-left transition ${
                    branding.template === t.id ? "border-stone-900" : "border-stone-200 hover:border-stone-400"
                  }`}
                >
                  <div className="flex gap-1 mb-2">
                    <div className="w-4 h-4 rounded" style={{ background: t.primary }} />
                    <div className="w-4 h-4 rounded" style={{ background: t.secondary }} />
                    <div className="w-4 h-4 rounded border border-stone-200" style={{ background: t.bg }} />
                  </div>
                  <div className="text-xs font-medium">{t.name}</div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader><CardTitle className="text-base">Colours & typography</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">Primary</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={branding.primaryColor} onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })} className="w-8 h-8 rounded border border-stone-200" />
                    <Input value={branding.primaryColor} onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })} className="text-xs" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Secondary</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={branding.secondaryColor} onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })} className="w-8 h-8 rounded border border-stone-200" />
                    <Input value={branding.secondaryColor} onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })} className="text-xs" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Background</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={branding.bgColor} onChange={(e) => setBranding({ ...branding, bgColor: e.target.value })} className="w-8 h-8 rounded border border-stone-200" />
                    <Input value={branding.bgColor} onChange={(e) => setBranding({ ...branding, bgColor: e.target.value })} className="text-xs" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">Font</Label>
                  <Select value={branding.font} onValueChange={(v) => setBranding({ ...branding, font: v })}>
                    <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{FONTS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Layout</Label>
                  <Select value={branding.layout} onValueChange={(v) => setBranding({ ...branding, layout: v })}>
                    <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{LAYOUTS.map((l) => <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Image shape</Label>
                  <Select value={branding.imageShape} onValueChange={(v) => setBranding({ ...branding, imageShape: v })}>
                    <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{SHAPES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="bg-white sticky top-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Live preview</CardTitle>
                <div className="flex items-center gap-1">
                  {[
                    ["mobile", Smartphone], ["tablet", Tablet], ["desktop", Monitor],
                  ].map(([id, Icon]: any) => (
                    <Button
                      key={id}
                      size="icon"
                      variant={previewDevice === id ? "default" : "ghost"}
                      onClick={() => setPreviewDevice(id)}
                    >
                      <Icon className="w-4 h-4" />
                    </Button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="border border-stone-200 rounded-lg overflow-hidden mx-auto transition-all" style={{ maxWidth: previewWidth, background: branding.bgColor, fontFamily: branding.font }}>
                <div className="h-32 flex items-center justify-center text-white" style={{ background: branding.primaryColor }}>
                  <div className="text-center">
                    <div className="text-lg font-bold">{restaurant.name}</div>
                    <div className="text-xs opacity-80 mt-1">Sample restaurant tagline</div>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="text-xs uppercase tracking-wider font-semibold" style={{ color: branding.secondaryColor }}>
                    Starters
                  </div>
                  {["Paneer Tikka", "Chicken 65"].map((name, i) => (
                    <div key={i} className="flex items-start gap-3 pb-3 border-b border-stone-200/50">
                      <div
                        className="w-14 h-14 flex-shrink-0"
                        style={{
                          background: branding.secondaryColor + "33",
                          borderRadius: branding.imageShape === "circle" ? "9999px" : branding.imageShape === "square" ? "0" : "8px",
                        }}
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-sm" style={{ color: branding.primaryColor }}>{name}</span>
                          <span className="font-semibold text-sm" style={{ color: branding.secondaryColor }}>₹{220 + i * 40}</span>
                        </div>
                        <p className="text-xs opacity-70 mt-0.5" style={{ color: branding.primaryColor }}>
                          Delicious starter from the tandoor.
                        </p>
                      </div>
                    </div>
                  ))}
                  <button
                    className="w-full py-2 rounded-md text-white text-sm font-medium"
                    style={{ background: branding.primaryColor }}
                  >
                    View basket · ₹590
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}