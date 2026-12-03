"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Loader2 } from "lucide-react";

interface Restaurant { id: string; }
interface Order {
  id: string; orderNumber: string; orderType: string; status: string; channel: string;
  tableName: string | null; items: any[]; totals: any;
  customerName: string | null; customerPhone: string | null; instructions: string | null;
  finalTotal: number; createdAt: string;
}

export function OrdersSection({ restaurant }: { restaurant: Restaurant }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [showManual, setShowManual] = useState(false);

  const load = () => {
    fetch(`/api/restaurants/${restaurant.id}/orders?limit=200`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { setOrders(d.orders || []); setLoading(false); });
  };

  useEffect(() => { load(); }, [restaurant.id]);

  const filtered = filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div><h1 className="text-2xl font-bold">Order history</h1><p className="text-sm text-stone-500 mt-1">All recorded orders (web + manually recorded WhatsApp).</p></div>
        <Button variant="outline" onClick={() => setShowManual(true)}><Plus className="w-4 h-4 mr-2" /> Record WhatsApp order</Button>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {["ALL", "NEW", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-md text-xs ${filter === s ? "bg-stone-900 text-white" : "bg-white border border-stone-200"}`}>{s}</button>
        ))}
      </div>
      {loading ? (
        <div className="text-stone-500"><Loader2 className="w-4 h-4 inline mr-2 animate-spin" />Loading…</div>
      ) : filtered.length === 0 ? (
        <Card className="bg-white"><CardContent className="p-8 text-center text-stone-500">No orders.</CardContent></Card>
      ) : (
        <Card className="bg-white"><CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200"><tr>
                <th className="text-left p-3">Order #</th><th className="text-left p-3">Type</th><th className="text-left p-3">Table</th><th className="text-left p-3">Channel</th><th className="text-left p-3">Status</th><th className="text-left p-3">Customer</th><th className="text-right p-3">Total</th><th className="text-left p-3">When</th>
              </tr></thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50">
                    <td className="p-3 font-medium">{o.orderNumber}</td><td className="p-3">{o.orderType.replace("_", "-")}</td><td className="p-3">{o.tableName || "—"}</td>
                    <td className="p-3"><Badge variant="outline" className="text-xs">{o.channel}</Badge></td><td className="p-3"><Badge variant="secondary" className="text-xs">{o.status}</Badge></td>
                    <td className="p-3">{o.customerName || "—"}</td><td className="p-3 text-right font-medium">₹{o.finalTotal.toFixed(2)}</td><td className="p-3 text-xs text-stone-500">{new Date(o.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent></Card>
      )}
      {showManual && <ManualOrderDialog restaurant={restaurant} onClose={() => setShowManual(false)} onSaved={() => { setShowManual(false); load(); }} />}
    </div>
  );
}

function ManualOrderDialog({ restaurant, onClose, onSaved }: { restaurant: Restaurant; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ orderType: "TAKEAWAY", orderNumber: `MF-WA-${Date.now().toString().slice(-6)}`, customerName: "", items: "1 × Paneer Tikka ₹220\n2 × Butter Naan ₹40 each", total: "300", instructions: "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}/orders`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderType: form.orderType, items: [{ itemId: "manual", name: form.items.split("\n")[0] || "Manual entry", qty: 1, unitPrice: parseFloat(form.total) || 0, addonIndexes: [] }], customer: { name: form.customerName, instructions: `MANUAL WHATSAPP ORDER\n${form.items}\n${form.instructions}`.trim() } }),
      });
      if (!res.ok) { const data = await res.json(); throw new Error(data.error); }
      toast.success("Manual order recorded"); onSaved();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Record WhatsApp order</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <p className="text-xs text-stone-500 bg-amber-50 p-2 rounded">WhatsApp-only orders do not appear automatically. Use this to record one for combined analytics.</p>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label>Order #</Label><Input value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} /></div><div className="space-y-2"><Label>Type</Label><Select value={form.orderType} onValueChange={(v) => setForm({ ...form, orderType: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="TAKEAWAY">Takeaway</SelectItem><SelectItem value="DELIVERY">Delivery</SelectItem></SelectContent></Select></div></div>
          <div className="space-y-2"><Label>Customer name</Label><Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} /></div>
          <div className="space-y-2"><Label>Items (free text)</Label><Textarea rows={3} value={form.items} onChange={(e) => setForm({ ...form, items: e.target.value })} /></div>
          <div className="space-y-2"><Label>Total (₹)</Label><Input type="number" step="0.01" value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} /></div>
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Record order</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}