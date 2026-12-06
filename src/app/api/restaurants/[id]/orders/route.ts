export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";
import { safeParseJson, nextOrderNumber } from "@/lib/helpers";
import { computeBill, DEFAULT_TAX_CONFIG, TaxConfig, OrderLineInput, buildWhatsAppMessage } from "@/lib/billing";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const url = req.nextUrl;
    const status = url.searchParams.get("status");
    const channel = url.searchParams.get("channel");
    const limit = Math.min(Number(url.searchParams.get("limit") || 100), 500);
    const where: any = { restaurantId: r.id };
    if (status) where.status = status;
    if (channel) where.channel = channel;
    const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: limit, include: { table: { select: { name: true } } } });
    return NextResponse.json({ orders: orders.map((o) => ({ id: o.id, orderNumber: o.orderNumber, orderType: o.orderType, status: o.status, channel: o.channel, tableName: o.table?.name || null, items: safeParseJson(o.items, []), totals: safeParseJson(o.totals, {}), customerName: o.customerName, customerPhone: o.customerPhone, address: o.address, instructions: o.instructions, finalTotal: o.finalTotal, createdAt: o.createdAt, updatedAt: o.updatedAt })) });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const restaurant = await db.restaurant.findUnique({ where: { id } });
    if (!restaurant) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    if (!restaurant.isOpen) return NextResponse.json({ error: "Restaurant is currently closed" }, { status: 400 });
    const body = await req.json();
    const orderType: string = body.orderType;
    if (!["DINE_IN", "TAKEAWAY", "DELIVERY"].includes(orderType)) return NextResponse.json({ error: "Invalid order type" }, { status: 400 });
    if (orderType === "DINE_IN" && !restaurant.enableDineIn) return NextResponse.json({ error: "Dine-in ordering is disabled" }, { status: 400 });
    if (orderType === "TAKEAWAY" && !restaurant.enableTakeaway) return NextResponse.json({ error: "Takeaway ordering is disabled" }, { status: 400 });
    if (orderType === "DELIVERY" && !restaurant.enableDelivery) return NextResponse.json({ error: "Delivery ordering is disabled" }, { status: 400 });
    let tableId: string | null = null;
    let tableLabel: string | null = null;
    if (orderType === "DINE_IN") {
      const tablePublicId = body.tablePublicId;
      if (!tablePublicId) return NextResponse.json({ error: "Table QR is required for dine-in orders" }, { status: 400 });
      const t = await db.table.findFirst({ where: { publicId: tablePublicId, restaurantId: restaurant.id, active: true } });
      if (!t) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
      tableId = t.id;
      tableLabel = t.name;
    }
    const rawItems: any[] = body.items || [];
    if (rawItems.length === 0) return NextResponse.json({ error: "Basket is empty" }, { status: 400 });
    const itemIds = rawItems.map((i) => i.itemId);
    const dbItems = await db.menuItem.findMany({ where: { id: { in: itemIds }, restaurantId: restaurant.id } });
    const itemMap = new Map(dbItems.map((i) => [i.id, i]));
    const lines: OrderLineInput[] = [];
    const persistedLineItems: any[] = [];
    for (const entry of rawItems) {
      const dbItem = itemMap.get(entry.itemId);
      if (!dbItem) return NextResponse.json({ error: `Item not found: ${entry.itemId}` }, { status: 400 });
      if (!dbItem.available) return NextResponse.json({ error: `${dbItem.name} is no longer available` }, { status: 400 });
      const qty = Math.max(1, Math.min(99, parseInt(entry.qty) || 1));
      const variants = safeParseJson<any[]>(dbItem.variants, []);
      const addons = safeParseJson<any[]>(dbItem.addons, []);
      let unitPrice: number;
      let variantName: string | null = null;
      if (entry.variantIndex != null && variants[entry.variantIndex]) { const v = variants[entry.variantIndex]; unitPrice = Number(v.price); variantName = v.name; }
      else { unitPrice = dbItem.discountedPrice != null ? dbItem.discountedPrice : dbItem.basePrice; }
      const selectedAddons: { name: string; price: number }[] = [];
      if (Array.isArray(entry.addonIndexes)) { for (const idx of entry.addonIndexes) { if (addons[idx]) selectedAddons.push({ name: addons[idx].name, price: Number(addons[idx].price) }); } }
      const lineName = variantName ? `${dbItem.name} (${variantName})` : dbItem.name;
      lines.push({ name: lineName, qty, unitPrice, addons: selectedAddons });
      persistedLineItems.push({ itemId: dbItem.id, name: lineName, qty, unitPrice, addons: selectedAddons, instructions: entry.instructions || null });
    }
    const taxConfig = safeParseJson<TaxConfig>(restaurant.taxConfig, DEFAULT_TAX_CONFIG);
    const bill = computeBill(lines, taxConfig, undefined, orderType as any);
    const customer = body.customer || {};
    const customerName = customer.name || null;
    const customerPhone = customer.phone || null;
    const address = customer.address || null;
    const instructions = customer.instructions || null;
    const orderNumber = nextOrderNumber(restaurant.orderCounter + 1);
    const useWeb = restaurant.enableWebKitchen;
    const useWhatsapp = restaurant.enableWhatsapp;
    let channel = "WEB";
    if (!useWeb && useWhatsapp) channel = "WHATSAPP";
    let savedOrder: any = null;
    if (useWeb) {
      savedOrder = await db.order.create({ data: { restaurantId: restaurant.id, tableId, orderNumber, orderType, status: "NEW", channel: "WEB", items: JSON.stringify(persistedLineItems), totals: JSON.stringify(bill), customerName, customerPhone, address, instructions, finalTotal: Number(bill.total) } });
      await db.restaurant.update({ where: { id: restaurant.id }, data: { orderCounter: { increment: 1 } } });
    }
    let whatsappPayload: any = null;
    let whatsappAutoSent = false;
    if (useWhatsapp && restaurant.whatsapp) {
      const message = buildWhatsAppMessage({ restaurantName: restaurant.name, restaurantAddress: restaurant.address || undefined, restaurantPhone: restaurant.phone || undefined, restaurantEmail: restaurant.email || undefined, orderNumber, orderType: orderType.replace("_", "-"), tableLabel: tableLabel || undefined, bill, customerName: customerName || undefined, customerPhone: customerPhone || undefined, address: address || undefined, instructions: instructions || undefined, currencySymbol: restaurant.currencySymbol });
      const encoded = encodeURIComponent(message);
      const clickChatUrl = `https://wa.me/${restaurant.whatsapp}?text=${encoded}`;
      whatsappPayload = { message, url: clickChatUrl };
      if (restaurant.whatsappApiEnabled && restaurant.whatsappApiToken && restaurant.whatsappPhoneNumberId) {
        const { sendOrderToWhatsApp } = await import("@/lib/whatsapp-api");
        const apiResult = await sendOrderToWhatsApp({ whatsappApiEnabled: restaurant.whatsappApiEnabled, whatsappApiToken: restaurant.whatsappApiToken, whatsappPhoneNumberId: restaurant.whatsappPhoneNumberId, whatsapp: restaurant.whatsapp }, message);
        whatsappAutoSent = apiResult.sent;
        if (apiResult.sent) { whatsappPayload.autoSent = true; whatsappPayload.apiMessageId = apiResult.messageId; }
        else if (!apiResult.fallbackToClickChat) { whatsappPayload.apiError = apiResult.error; }
      }
    }
    return NextResponse.json({ ok: true, orderId: savedOrder?.id || null, orderNumber, bill, channel, whatsapp: whatsappPayload, whatsappAutoSent, status: whatsappAutoSent ? "SENT_VIA_WHATSAPP_API" : useWeb ? "NEW" : "READY_TO_SEND_WHATSAPP" });
  } catch (e: any) { return NextResponse.json({ error: "Order submission failed", details: e.message }, { status: 500 }); }
}