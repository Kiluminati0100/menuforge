"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { CURRENCIES } from "@/lib/currency";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; slug: string; name: string; }

export function RestaurantProfileSection({ restaurant }: { restaurant: Restaurant }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setForm(data.restaurant);
        setLoading(false);
      });
  }, [restaurant.id]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setForm(data.restaurant);
      useSideConfirmation.getState().show({
        type: "success",
        title: "Profile saved",
        description: "Restaurant details updated successfully.",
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

  if (loading || !form) return <div className="text-stone-500">Loading…</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Restaurant profile</h1>
        <p className="text-sm text-stone-500 mt-1">This information appears on your customer-facing menu.</p>
      </div>

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">Basic information</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Restaurant name</Label>
              <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>URL slug</Label>
              <Input value={form.slug || ""} disabled />
              <p className="text-xs text-stone-500">Public menu: /#/r/{form.slug}</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea rows={3} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Logo URL</Label>
              <Input value={form.logoUrl || ""} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://…" />
            </div>
            <div className="space-y-2">
              <Label>Cover image URL</Label>
              <Input value={form.coverUrl || ""} onChange={(e) => setForm({ ...form, coverUrl: e.target.value })} placeholder="https://…" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">Contact</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Website</Label>
              <Input value={form.website || ""} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Currency</Label>
              <select value={form.currency || "INR"} onChange={(e) => { const cur = CURRENCIES.find((c) => c.code === e.target.value); setForm({ ...form, currency: e.target.value, currencySymbol: cur?.symbol || "₹" }); }} className="w-full px-3 py-2 rounded-md border border-stone-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-stone-900">
                {CURRENCIES.map((c) => (<option key={c.code} value={c.code}>{c.code} — {c.name} ({c.symbol.trim()})</option>))}
              </select>
              <p className="text-xs text-stone-500">Symbol: <span className="font-mono">{form.currencySymbol}</span> · applied across menu, basket, checkout & WhatsApp message.</p>
            </div>
            <div className="space-y-2">
              <Label>Symbol override (optional)</Label>
              <Input value={form.currencySymbol || ""} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} placeholder="auto from currency" />
            </div>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Switch checked={!!form.isOpen} onCheckedChange={(v) => setForm({ ...form, isOpen: v })} />
            <Label>Restaurant is open (accepting orders)</Label>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">Ordering modes</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[["enableDineIn", "Dine-in (with table QR)"], ["enableTakeaway", "Takeaway"], ["enableDelivery", "Delivery"], ["enableWhatsapp", "WhatsApp ordering (click-to-chat)"], ["enableWebKitchen", "Web kitchen dashboard (live orders)"]].map(([k, label]) => (
            <div key={k} className="flex items-center gap-3">
              <Switch checked={!!form[k as keyof typeof form]} onCheckedChange={(v) => setForm({ ...form, [k]: v })} />
              <Label>{label}</Label>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save changes
        </Button>
      </div>
    </div>
  );
}