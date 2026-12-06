export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

const VALID = ["NEW", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; orderId: string }> }) {
  try {
    const { id, orderId } = await params;
    const r = await getOwnedRestaurant(id);
    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order || order.restaurantId !== r.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const body = await req.json();
    const status = String(body.status).toUpperCase();
    if (!VALID.includes(status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    const updated = await db.order.update({ where: { id: orderId }, data: { status } });
    return NextResponse.json({ order: updated });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}