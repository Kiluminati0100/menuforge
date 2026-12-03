"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, RefreshCw, ChefHat, Bell } from "lucide-react";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; }
interface Order {
  id: string; orderNumber: string; orderType: string; status: string; channel: string;
  tableName: string | null; items: any[]; totals: any;
  customerName: string | null; customerPhone: string | null; address: string | null;
  instructions: string | null; finalTotal: number; createdAt: string;
}

const STATUS_FLOW: Record<string, { next: string; label: string; color: string }> = {
  NEW: { next: "ACCEPTED", label: "Accept", color: "bg-blue-100 text-blue-800" },
  ACCEPTED: { next: "PREPARING", label: "Start preparing", color: "bg-amber-100 text-amber-800" },
  PREPARING: { next: "READY", label: "Mark ready", color: "bg-orange-100 text-orange-800" },
  READY: { next: "COMPLETED", label: "Complete", color: "bg-emerald-100 text-emerald-800" },
  COMPLETED: { next: "", label: "Done", color: "bg-stone-100 text-stone-800" },
  CANCELLED: { next: "", label: "Cancelled", color: "bg-red-100 text-red-800" },
};

const COLUMNS = ["NEW", "ACCEPTED", "PREPARING", "READY"];

export function KitchenSection({ restaurant }: { restaurant: Restaurant }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    const res = await fetch(`/api/restaurants/${restaurant.id}/orders?limit=100`, { cache: "no-store" });
    const data = await res.json();
    const active = (data.orders || []).filter((o: Order) => o.status !== "COMPLETED" && o.status !== "CANCELLED");
    if (seenIds.size > 0) {
      const newOnes = active.filter((o: Order) => !seenIds.has(o.id));
      if (newOnes.length > 0) { toast.success(`${newOnes.length} new order${newOnes.length > 1 ? "s" : ""}!`, { icon: <Bell className="w-4 h-4" /> }); }
    }
    setSeenIds(new Set(active.map((o: Order) => o.id)));
    setOrders(active); setLoading(false); setLastRefresh(new Date());
  }, [restaurant.id, seenIds]);

  useEffect(() => {
    load(); if (!autoRefresh) return;
    const i = setInterval(load, 5000);
    return () => clearInterval(i);
  }, [restaurant.id, autoRefresh, load]);

  const updateStatus = async (orderId: string, status: string) => {
    const order = orders.find((o) => o.id === orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    const res = await fetch(`/api/restaurants/${restaurant.id}/orders/${orderId}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (!res.ok) { toast.error("Failed to update status"); load(); }
    else { useSideConfirmation.getState().show({ type: status === "CANCELLED" ? "error" : "success", title: `Order ${order?.orderNumber || ""} → ${status}`, description: status === "CANCELLED" ? "Order cancelled." : status === "COMPLETED" ? "Order marked complete." : `Status updated to ${status}.`, timeout: 2500 }); }
  };

  if (loading) return <div className="text-stone-500"><Loader2 className="w-4 h-4 inline mr-2 animate-spin" /> Loading kitchen…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div><h1 className="text-2xl font-bold flex items-center gap-2"><ChefHat className="w-6 h-6" /> Kitchen orders</h1><p className="text-sm text-stone-500 mt-1">Live web-kitchen order board. Auto-refreshes every 5 seconds.</p></div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant={autoRefresh ? "default" : "outline"} onClick={() => setAutoRefresh(!autoRefresh)}>{autoRefresh ? <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Live</span> : "Paused"}</Button>
          <Button size="sm" variant="outline" onClick={load}><RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh</Button>
        </div>
      </div>
      {lastRefresh && <p className="text-xs text-stone-400">Last refresh: {lastRefresh.toLocaleTimeString()}</p>}
      {orders.length === 0 ? (
        <Card className="bg-white"><CardContent className="p-12 text-center text-stone-500"><ChefHat className="w-10 h-10 mx-auto mb-3 text-stone-300" /><p>No active orders. New web orders will appear here automatically.</p><p className="text-xs mt-2">WhatsApp-only orders are not auto-tracked. You can record them manually from the Order history tab.</p></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const colOrders = orders.filter((o) => o.status === col);
            return (
              <div key={col} className="space-y-3">
                <div className="flex items-center justify-between px-1"><h3 className="font-semibold text-sm flex items-center gap-2"><span className={`px-2 py-0.5 rounded text-xs ${STATUS_FLOW[col].color}`}>{col}</span><span className="text-stone-400">{colOrders.length}</span></h3></div>
                <div className="space-y-2 min-h-[100px]">
                  {colOrders.map((o) => (<OrderCard key={o.id} order={o} onUpdate={updateStatus} />))}
                  {colOrders.length === 0 && <div className="text-xs text-stone-300 italic px-1">No orders</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OrderCard({ order, onUpdate }: { order: Order; onUpdate: (id: string, status: string) => void }) {
  const created = new Date(order.createdAt);
  const ago = Math.floor((Date.now() - created.getTime()) / 1000);
  const agoStr = ago < 60 ? `${ago}s ago` : ago < 3600 ? `${Math.floor(ago / 60)}m ago` : `${Math.floor(ago / 3600)}h ago`;
  return (
    <Card className="bg-white border-l-4" style={{ borderLeftColor: order.status === "NEW" ? "#2563EB" : "#F59E0B" }}>
      <CardContent className="p-3">
        <div className="flex items-start justify-between mb-2"><div><div className="font-bold text-sm">{order.orderNumber}</div><div className="text-xs text-stone-500">{agoStr}</div></div><Badge variant="outline" className="text-[10px]">{order.orderType.replace("_", "-")}</Badge></div>
        {order.tableName && <div className="text-xs mb-2 inline-block bg-stone-100 px-2 py-0.5 rounded">{order.tableName}</div>}
        <div className="space-y-1 mb-2">
          {order.items.map((it: any, i: number) => (
            <div key={i} className="text-sm"><span className="font-medium">{it.qty}×</span> {it.name}
              {it.addons?.length > 0 && <div className="text-xs text-stone-500 pl-4">+ {it.addons.map((a: any) => a.name).join(", ")}</div>}
              {it.instructions && <div className="text-xs text-amber-700 pl-4 italic">{it.instructions}</div>}
            </div>
          ))}
        </div>
        {order.instructions && <div className="text-xs bg-amber-50 text-amber-900 p-2 rounded mb-2">Note: {order.instructions}</div>}
        <div className="flex items-center justify-between text-sm pt-2 border-t border-stone-100"><span className="font-semibold">₹{order.finalTotal.toFixed(2)}</span><span className="text-xs text-stone-400">{order.channel}</span></div>
        {STATUS_FLOW[order.status].next && <Button size="sm" className="w-full mt-2" onClick={() => onUpdate(order.id, STATUS_FLOW[order.status].next)}>{STATUS_FLOW[order.status].label}</Button>}
        {order.status !== "CANCELLED" && order.status !== "COMPLETED" && <Button size="sm" variant="ghost" className="w-full mt-1 text-red-600 hover:text-red-700" onClick={() => onUpdate(order.id, "CANCELLED")}>Cancel order</Button>}
      </CardContent>
    </Card>
  );
}