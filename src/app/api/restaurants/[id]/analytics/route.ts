export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";
import { safeParseJson } from "@/lib/helpers";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const range = req.nextUrl.searchParams.get("range") || "30d";
    const since = new Date();
    if (range === "7d") since.setDate(since.getDate() - 7);
    else if (range === "30d") since.setDate(since.getDate() - 30);
    else if (range === "90d") since.setDate(since.getDate() - 90);
    else since.setDate(since.getDate() - 365);
    const orders = await db.order.findMany({ where: { restaurantId: r.id, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } });
    const webOrders = orders.filter((o) => o.channel === "WEB");
    const whatsappOrders = orders.filter((o) => o.channel === "WHATSAPP");
    const totalSales = webOrders.reduce((s, o) => s + o.finalTotal, 0);
    const avgOrderValue = webOrders.length > 0 ? totalSales / webOrders.length : 0;
    const statusSummary: Record<string, number> = {};
    for (const o of orders) { statusSummary[o.status] = (statusSummary[o.status] || 0) + 1; }
    const itemCounts = new Map<string, { count: number; revenue: number }>();
    for (const o of webOrders) {
      const items = safeParseJson<any[]>(o.items, []);
      for (const it of items) {
        const key = it.name;
        const cur = itemCounts.get(key) || { count: 0, revenue: 0 };
        cur.count += it.qty;
        cur.revenue += (Number(it.unitPrice) + (it.addons || []).reduce((s: number, a: any) => s + Number(a.price), 0)) * it.qty;
        itemCounts.set(key, cur);
      }
    }
    const popularItems = Array.from(itemCounts.entries()).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.count - a.count).slice(0, 10);
    const dailyMap = new Map<string, { sales: number; orders: number }>();
    for (const o of webOrders) {
      const day = o.createdAt.toISOString().slice(0, 10);
      const cur = dailyMap.get(day) || { sales: 0, orders: 0 };
      cur.sales += o.finalTotal;
      cur.orders += 1;
      dailyMap.set(day, cur);
    }
    const daily = Array.from(dailyMap.entries()).map(([day, v]) => ({ day, ...v }));
    return NextResponse.json({ range, totals: { webOrders: webOrders.length, whatsappOrders: whatsappOrders.length, totalOrders: orders.length, totalSales: Number(totalSales.toFixed(2)), avgOrderValue: Number(avgOrderValue.toFixed(2)) }, statusSummary, popularItems, daily });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}