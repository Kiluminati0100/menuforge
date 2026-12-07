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
import {
  type Branding, DEFAULT_BRANDING, FONTS, LAYOUTS, SHAPES,
  fontStack, borderRadiusForShape, ensureFontLoaded,
} from "@/lib/branding";

interface Restaurant { id: string; slug: string; name: string; }

const TEMPLATES = [
  { id: "premium-restaurant",  name: "Premium restaurant",     primary: "#1F2937", secondary: "#B45309", bg: "#FFFFFF" },
  { id: "minimal-modern",      name: "Minimal modern",          primary: "#0F172A", secondary: "#64748B", bg: "#FFFFFF" },
  { id: "indian-restaurant",   name: "Indian restaurant",       primary: "#B91C1C", secondary: "#F59E0B", bg: "#FFFBEB" },
  { id: "cafe-bakery",         name: "Cafe & bakery",           primary: "#92400E", secondary: "#D97706", bg: "#FEF3C7" },
  { id: "fast-food",           name: "Fast food",               primary: "#DC2626", secondary: "#FACC15", bg: "#FFFFFF" },
  { id: "street-food",         name: "Street food",             primary: "#EA580C", secondary: "#16A34A", bg: "#FFF7ED" },
  { id: "fine-dining",         name: "Fine dining",             primary: "#0C0A09", secondary: "#A16207", bg: "#FAFAF9" },
  { id: "traditional-indian",  name: "Traditional Indian",      primary: "#7C2D12", secondary: "#CA8A04", bg: "#FFFBEB" },
  { id: "dark-premium",        name: "Dark premium",            primary: "#F59E0B", secondary: "#A855F7", bg: "#0C0A09" },
  { id: "clean-white",         name: "Clean white",             primary: "#000000", secondary: "#3B82F6", bg: "#FFFFFF" },
  { id: "custom-blank",        name: "Custom blank",            primary: "#000000", secondary: "#666666", bg: "#FFFFFF" },
];

export function DesignStudioSection({ restaurant }: { restaurant: Restaurant }) {
  const [branding, setBranding] = useState<Branding>(DEFAULT_BRANDING);
  const [saving, setSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.restaurant?.branding) {
          setBranding({ ...DEFAULT_BRANDING, ...d.restaurant.branding });
        }
      });
  }, [restaurant.id]);

  // Dynamically load the chosen Google Font so the preview actually renders it.
  useEffect(() => {
    ensureFontLoaded(branding.font);
  }, [branding.font]);

  const applyTemplate = (t: typeof TEMPLATES[0]) => {
    setBranding((b) => ({ ...b, template: t.id, primaryColor: t.primary, secondaryColor: t.secondary, bgColor: t.bg }));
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

  const reset = () => setBranding(DEFAULT_BRANDING);

  const previewWidth = previewDevice === "mobile" ? 360 : previewDevice === "tablet" ? 768 : 1024;

  // Demo items shown in the live preview — same shape as real menu items.
  const previewItems = [
    { name: "Paneer Tikka", desc: "Char-grilled cottage cheese marinated in spiced yogurt.", price: 220, isVeg: true, spice: 2 },
    { name: "Chicken 65",   desc: "Crispy fried chicken tossed in fiery red chilli & curry leaves.", price: 260, isVeg: false, spice: 3 },
    { name: "Veg Biryani",  desc: "Fragrant basmati layered with vegetables and herbs.", price: 180, isVeg: true, spice: 1 },
  ];

  const radius = borderRadiusForShape(branding.imageShape);
  const fontFamily = fontStack(branding.font);
  const isCompact = branding.layout === "compact";
  const isGrid = branding.layout === "grid";

  // Heading text color: on dark backgrounds we need light text.
  const isDarkBg = (() => {
    const hex = branding.bgColor.replace("#", "");
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  })();
  const bodyColor = isDarkBg ? "#F5F5F4" : branding.primaryColor;
  const mutedColor = isDarkBg ? "#A8A29E" : "#78716C";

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
              <p className="text-xs text-stone-500">
                Font, layout and image shape now apply live to the preview AND to the customer menu.
              </p>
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
              <div
                className="border border-stone-200 rounded-lg overflow-hidden mx-auto transition-all"
                style={{
                  maxWidth: previewWidth,
                  background: branding.bgColor,
                  fontFamily,
                  color: bodyColor,
                }}
              >
                {/* Restaurant header band */}
                <div className="h-28 flex items-center justify-center text-white" style={{ background: branding.primaryColor, fontFamily }}>
                  <div className="text-center">
                    <div className="text-lg font-bold">{restaurant.name}</div>
                    <div className="text-xs opacity-80 mt-1" style={{ fontFamily }}>Sample restaurant tagline</div>
                  </div>
                </div>

                <div className="p-4">
                  <div
                    className="text-xs uppercase tracking-wider font-semibold mb-3"
                    style={{ color: branding.secondaryColor, fontFamily }}
                  >
                    Starters
                  </div>

                  {/* LIST layout (default) */}
                  {branding.layout === "list" && (
                    <div className="space-y-3">
                      {previewItems.map((item, i) => (
                        <div key={i} className="flex items-start gap-3 pb-3 border-b" style={{ borderColor: isDarkBg ? "#44403C" : "#E7E5E4" }}>
                          <div
                            className="flex-shrink-0 grid place-items-center text-[10px] font-bold text-white"
                            style={{
                              width: 56, height: 56,
                              background: branding.secondaryColor + "33",
                              borderRadius: radius,
                              border: `1px solid ${branding.secondaryColor}55`,
                            }}
                          >
                            <span style={{ color: branding.secondaryColor }}>{item.isVeg ? "V" : "NV"}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-medium text-sm" style={{ color: bodyColor, fontFamily }}>{item.name}</span>
                              <span className="font-semibold text-sm whitespace-nowrap" style={{ color: branding.secondaryColor, fontFamily }}>
                                ₹{item.price}
                              </span>
                            </div>
                            <p className="text-xs mt-0.5 line-clamp-2" style={{ color: mutedColor, fontFamily }}>
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* GRID layout */}
                  {branding.layout === "grid" && (
                    <div className="grid grid-cols-2 gap-3">
                      {previewItems.map((item, i) => (
                        <div key={i} className="border rounded-lg overflow-hidden" style={{ borderColor: isDarkBg ? "#44403C" : "#E7E5E4" }}>
                          <div
                            className="h-20 grid place-items-center text-xs font-bold"
                            style={{ background: branding.secondaryColor + "33", color: branding.secondaryColor, fontFamily }}
                          >
                            <span style={{ borderRadius: radius, padding: "4px 10px", border: `1px solid ${branding.secondaryColor}55` }}>
                              {item.isVeg ? "VEG" : "NON-VEG"}
                            </span>
                          </div>
                          <div className="p-2">
                            <div className="font-medium text-xs" style={{ color: bodyColor, fontFamily }}>{item.name}</div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px]" style={{ color: mutedColor }}>Spice {item.spice}</span>
                              <span className="font-semibold text-xs" style={{ color: branding.secondaryColor, fontFamily }}>₹{item.price}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* COMPACT layout */}
                  {branding.layout === "compact" && (
                    <div className="space-y-1">
                      {previewItems.map((item, i) => (
                        <div key={i} className="flex items-center gap-2 py-1.5 border-b" style={{ borderColor: isDarkBg ? "#44403C" : "#E7E5E4" }}>
                          <div
                            className="w-2 h-2 flex-shrink-0"
                            style={{
                              background: item.isVeg ? "#16A34A" : "#DC2626",
                              borderRadius: branding.imageShape === "circle" ? "9999px" : branding.imageShape === "square" ? "0" : "2px",
                            }}
                          />
                          <span className="flex-1 text-xs font-medium truncate" style={{ color: bodyColor, fontFamily }}>{item.name}</span>
                          <span className="text-xs font-semibold" style={{ color: branding.secondaryColor, fontFamily }}>₹{item.price}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    className="w-full mt-4 py-2.5 text-white text-sm font-medium"
                    style={{ background: branding.primaryColor, borderRadius: radius, fontFamily }}
                  >
                    View basket · ₹660
                  </button>
                </div>
              </div>
              <p className="text-xs text-stone-500 mt-3 text-center">
                Layout: <strong className="capitalize">{branding.layout}</strong> · Shape: <strong className="capitalize">{branding.imageShape}</strong> · Font: <strong>{branding.font}</strong>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
