"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Loader2, TrendingUp, ShoppingCart, Receipt, Package } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";

interface Restaurant { id: string; currencySymbol: string; }

export function AnalyticsSection({ restaurant }: { restaurant: Restaurant }) {
  const [data, setData] = useState<any>(null);
  const [range, setRange] = useState("30d");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/restaurants/${restaurant.id}/analytics?range=${range}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, [restaurant.id, range]);

  if (loading || !data) {
    return <div className="text-stone-500"><Loader2 className="w-4 h-4 inline mr-2 animate-spin" />Loading analytics…</div>;
  }

  const t = data.totals;

  const cards = [
    { label: "Total orders", value: t.totalOrders, sub: `${t.webOrders} web · ${t.whatsappOrders} WhatsApp`, icon: ShoppingCart, color: "bg-emerald-50 text-emerald-700" },
    { label: "Total sales", value: `${restaurant.currencySymbol}${t.totalSales.toFixed(2)}`, sub: "Web orders only", icon: TrendingUp, color: "bg-amber-50 text-amber-700" },
    { label: "Avg order value", value: `${restaurant.currencySymbol}${t.avgOrderValue.toFixed(2)}`, sub: "Per web order", icon: Receipt, color: "bg-stone-100 text-stone-700" },
    { label: "Status mix", value: Object.entries(data.statusSummary).map(([k, v]: any) => `${k}: ${v}`).join(" · ") || "—", sub: "All orders", icon: Package, color: "bg-stone-100 text-stone-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-sm text-stone-500 mt-1">
            Sales, popular items and order status — for orders through your web kitchen.
          </p>
        </div>
        <Select value={range} onValueChange={setRange}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="365d">Last 12 months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c, i) => (
          <Card key={i} className="bg-white">
            <CardContent className="p-5">
              <div className={`w-9 h-9 rounded-lg grid place-items-center mb-3 ${c.color}`}>
                <c.icon className="w-4.5 h-4.5" />
              </div>
              <div className="text-xl font-bold">{c.value}</div>
              <div className="text-xs text-stone-500 mt-0.5">{c.label}</div>
              <div className="text-[10px] text-stone-400 mt-1">{c.sub}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="bg-white">
          <CardHeader><CardTitle className="text-base">Daily sales (web)</CardTitle></CardHeader>
          <CardContent>
            {data.daily?.length === 0 ? (
              <p className="text-sm text-stone-500 py-12 text-center">No web orders in this range yet.</p>
            ) : (
              <div style={{ width: "100%", height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={data.daily}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip
                      formatter={(v: any, n: any) => n === "sales" ? [`₹${v}`, "Sales"] : [v, "Orders"]}
                      contentStyle={{ fontSize: 12 }}
                    />
                    <Bar dataKey="sales" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader><CardTitle className="text-base">Popular items</CardTitle></CardHeader>
          <CardContent>
            {data.popularItems?.length === 0 ? (
              <p className="text-sm text-stone-500 py-12 text-center">No web orders in this range yet.</p>
            ) : (
              <div className="space-y-2">
                {data.popularItems.map((it: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-1.5 border-b border-stone-100 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-stone-100 text-stone-600 text-xs grid place-items-center">{i + 1}</span>
                      <span className="text-sm">{it.name}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{it.count}×</div>
                      <div className="text-xs text-stone-500">₹{it.revenue.toFixed(0)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-stone-50 border-stone-200">
        <CardContent className="p-4 text-xs text-stone-600">
          <strong>Note:</strong> Only orders submitted through your web kitchen are automatically tracked here.
          WhatsApp-only orders are not tracked unless you record them manually from the Order history section.
        </CardContent>
      </Card>
    </div>
  );
}