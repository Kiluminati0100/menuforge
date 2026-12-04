"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Save, Loader2, Receipt, Plus, Trash2 } from "lucide-react";
import { DEFAULT_TAX_CONFIG, TaxConfig, TaxComponent } from "@/lib/billing";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; currencySymbol: string; }

function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function TaxBillingSection({ restaurant }: { restaurant: Restaurant }) {
  const [cfg, setCfg] = useState<TaxConfig>({
    ...DEFAULT_TAX_CONFIG,
    customTaxes: [],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.restaurant?.taxConfig) {
          setCfg({
            ...DEFAULT_TAX_CONFIG,
            ...d.restaurant.taxConfig,
            customTaxes: Array.isArray(d.restaurant.taxConfig.customTaxes)
              ? d.restaurant.taxConfig.customTaxes
              : [],
          });
        }
      });
  }, [restaurant.id]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taxConfig: cfg }),
      });
      if (!res.ok) throw new Error("Failed to save");
      useSideConfirmation.getState().show({
        type: "success",
        title: "Tax configuration saved",
        description: "Bills will be recalculated with the new rates on every checkout.",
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

  // add / update / remove custom tax components
  const addCustomTax = () => {
    const newTax: TaxComponent = {
      id: makeId(),
      name: "New Tax",
      rate: "0",
      type: "PERCENT",
      applyOn: "TAXABLE",
      enabled: true,
    };
    setCfg((prev) => ({
      ...prev,
      customTaxes: [...(prev.customTaxes || []), newTax],
    }));
  };
  const updateCustomTax = (id: string, patch: Partial<TaxComponent>) => {
    setCfg({
      ...cfg,
      customTaxes: cfg.customTaxes.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };
  const removeCustomTax = (id: string) => {
    setCfg({ ...cfg, customTaxes: cfg.customTaxes.filter((t) => t.id !== id) });
  };

  // live illustrative bill preview
  const exampleBill = (() => {
    const subtotal = 500;
    const discount = 0;
    const taxable = subtotal - discount;
    const gstRate = parseFloat(cfg.gstRate) || 0;
    let cgst = 0, sgst = 0, igst = 0;
    if (gstRate > 0) {
      if (cfg.gstInclusive) {
        const tax = taxable - taxable / (1 + gstRate / 100);
        if (cfg.useIgst) igst = tax; else { cgst = tax / 2; sgst = tax / 2; }
      } else {
        const tax = taxable * gstRate / 100;
        if (cfg.useIgst) igst = tax; else {
          cgst = taxable * (parseFloat(cfg.cgst) || 0) / 100;
          sgst = taxable * (parseFloat(cfg.sgst) || 0) / 100;
        }
      }
    }
    // custom taxes
    const customLines: { name: string; amount: number }[] = [];
    let cumulativeBase = taxable + cgst + sgst + igst;
    for (const ct of cfg.customTaxes || []) {
      if (!ct.enabled) continue;
      const rate = parseFloat(ct.rate) || 0;
      if (rate <= 0) continue;
      let amount: number;
      if (ct.type === "FLAT") {
        amount = rate;
      } else {
        const base = ct.applyOn === "POST_TAX" ? cumulativeBase : taxable;
        amount = (base * rate) / 100;
      }
      customLines.push({ name: ct.name, amount });
      if (ct.applyOn === "POST_TAX") cumulativeBase += amount;
    }
    const customTotal = customLines.reduce((s, t) => s + t.amount, 0);
    const service = (taxable * (parseFloat(cfg.serviceCharge) || 0) / 100) + (parseFloat(cfg.serviceChargeFlat) || 0);
    const packaging = parseFloat(cfg.packagingCharge) || 0;
    const delivery = parseFloat(cfg.deliveryCharge) || 0;
    const total = taxable + cgst + sgst + igst + customTotal + service + packaging + delivery;
    return { subtotal, discount, taxable, cgst, sgst, igst, customLines, service, packaging, delivery, total };
  })();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Tax & billing</h1>
        <p className="text-sm text-stone-500 mt-1">
          Configure how bills are calculated. Customers see an accurate, server-verified bill.
        </p>
      </div>

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">GST</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>GST rate (%)</Label>
            <Input type="number" step="0.01" value={cfg.gstRate} onChange={(e) => setCfg({ ...cfg, gstRate: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>CGST (%)</Label>
            <Input type="number" step="0.01" value={cfg.cgst} onChange={(e) => setCfg({ ...cfg, cgst: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>SGST (%)</Label>
            <Input type="number" step="0.01" value={cfg.sgst} onChange={(e) => setCfg({ ...cfg, sgst: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>IGST (%)</Label>
            <Input type="number" step="0.01" value={cfg.igst} onChange={(e) => setCfg({ ...cfg, igst: e.target.value })} />
          </div>
          <div className="flex items-center gap-3 pt-6">
            <Switch checked={cfg.gstInclusive} onCheckedChange={(v) => setCfg({ ...cfg, gstInclusive: v })} />
            <Label className="text-sm">Prices are GST-inclusive</Label>
          </div>
          <div className="flex items-center gap-3 pt-6">
            <Switch checked={cfg.useIgst} onCheckedChange={(v) => setCfg({ ...cfg, useIgst: v })} />
            <Label className="text-sm">Use IGST (inter-state)</Label>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">Additional charges</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Service charge (%)</Label>
            <Input type="number" step="0.01" value={cfg.serviceCharge} onChange={(e) => setCfg({ ...cfg, serviceCharge: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Service charge flat ({restaurant.currencySymbol})</Label>
            <Input type="number" step="0.01" value={cfg.serviceChargeFlat} onChange={(e) => setCfg({ ...cfg, serviceChargeFlat: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Packaging charge ({restaurant.currencySymbol})</Label>
            <Input type="number" step="0.01" value={cfg.packagingCharge} onChange={(e) => setCfg({ ...cfg, packagingCharge: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Delivery charge ({restaurant.currencySymbol})</Label>
            <Input type="number" step="0.01" value={cfg.deliveryCharge} onChange={(e) => setCfg({ ...cfg, deliveryCharge: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">Rounding</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Rule</Label>
            <Select value={cfg.rounding} onValueChange={(v: any) => setCfg({ ...cfg, rounding: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">No rounding</SelectItem>
                <SelectItem value="UP">Always round up</SelectItem>
                <SelectItem value="DOWN">Always round down</SelectItem>
                <SelectItem value="NEAREST">Round to nearest</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Round to (step)</Label>
            <Input type="number" step="0.01" value={cfg.roundingTo} onChange={(e) => setCfg({ ...cfg, roundingTo: e.target.value })} placeholder="0.05" />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Custom tax components</CardTitle>
              <p className="text-xs text-stone-500 mt-1">
                Add VAT, service tax, cess, krishi kalyan cess, or any other tax beyond GST. Applies on top of CGST/SGST/IGST.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={addCustomTax}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add tax
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {cfg.customTaxes.length === 0 ? (
            <p className="text-sm text-stone-400 py-4 text-center">
              No custom tax components. Click "Add tax" to add VAT, Cess, or any other tax.
            </p>
          ) : (
            cfg.customTaxes.map((ct) => (
              <div key={ct.id} className="border border-stone-200 rounded-md p-3 grid grid-cols-12 gap-2 items-end">
                <div className="col-span-12 md:col-span-4 space-y-1">
                  <Label className="text-xs">Name</Label>
                  <Input
                    value={ct.name}
                    onChange={(e) => updateCustomTax(ct.id, { name: e.target.value })}
                    placeholder="e.g. Krishi Kalyan Cess"
                  />
                </div>
                <div className="col-span-4 md:col-span-2 space-y-1">
                  <Label className="text-xs">Rate</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={ct.rate}
                    onChange={(e) => updateCustomTax(ct.id, { rate: e.target.value })}
                  />
                </div>
                <div className="col-span-4 md:col-span-2 space-y-1">
                  <Label className="text-xs">Type</Label>
                  <Select
                    value={ct.type}
                    onValueChange={(v: any) => updateCustomTax(ct.id, { type: v })}
                  >
                    <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENT">Percent (%)</SelectItem>
                      <SelectItem value="FLAT">Flat ({restaurant.currencySymbol})</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-4 md:col-span-3 space-y-1">
                  <Label className="text-xs">Applied on</Label>
                  <Select
                    value={ct.applyOn}
                    onValueChange={(v: any) => updateCustomTax(ct.id, { applyOn: v })}
                  >
                    <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TAXABLE">Taxable amount</SelectItem>
                      <SelectItem value="POST_TAX">After GST (compound)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-10 md:col-span-1 flex items-center justify-center">
                  <Switch
                    checked={ct.enabled}
                    onCheckedChange={(v) => updateCustomTax(ct.id, { enabled: v })}
                  />
                </div>
                <div className="col-span-2 md:col-span-12 flex justify-end">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeCustomTax(ct.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="bg-stone-50 border-stone-200">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4" />
            <CardTitle className="text-base">Live bill preview</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-stone-500 mb-3">Sample {restaurant.currencySymbol}500 order with current config:</p>
          <div className="bg-white rounded-md border border-stone-200 p-4 space-y-1.5 text-sm font-mono">
            <Row label="Subtotal" value={restaurant.currencySymbol + exampleBill.subtotal.toFixed(2)} />
            <Row label="Discount" value={"-" + restaurant.currencySymbol + exampleBill.discount.toFixed(2)} />
            <Row label="Taxable amount" value={restaurant.currencySymbol + exampleBill.taxable.toFixed(2)} />
            {exampleBill.cgst > 0 && <Row label="CGST" value={restaurant.currencySymbol + exampleBill.cgst.toFixed(2)} />}
            {exampleBill.sgst > 0 && <Row label="SGST" value={restaurant.currencySymbol + exampleBill.sgst.toFixed(2)} />}
            {exampleBill.igst > 0 && <Row label="IGST" value={restaurant.currencySymbol + exampleBill.igst.toFixed(2)} />}
            {exampleBill.customLines.map((cl, i) => (
              <Row key={i} label={cl.name} value={restaurant.currencySymbol + cl.amount.toFixed(2)} />
            ))}
            {exampleBill.service > 0 && <Row label="Service charge" value={restaurant.currencySymbol + exampleBill.service.toFixed(2)} />}
            {exampleBill.packaging > 0 && <Row label="Packaging" value={restaurant.currencySymbol + exampleBill.packaging.toFixed(2)} />}
            {exampleBill.delivery > 0 && <Row label="Delivery" value={restaurant.currencySymbol + exampleBill.delivery.toFixed(2)} />}
            <div className="border-t border-stone-200 pt-2 mt-2 flex justify-between font-bold">
              <span>Final total</span>
              <span>{restaurant.currencySymbol}{exampleBill.total.toFixed(2)}</span>
            </div>
          </div>
          <p className="text-xs text-stone-500 mt-3">
            Tax treatment varies by jurisdiction and business structure. Consult a qualified tax adviser for correct rates and applicability.
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save configuration
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-stone-600">{label}</span>
      <span>{value}</span>
    </div>
  );
}
