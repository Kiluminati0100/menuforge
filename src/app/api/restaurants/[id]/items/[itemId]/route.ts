export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  try {
    const { id, itemId } = await params;
    const r = await getOwnedRestaurant(id);
    const item = await db.menuItem.findUnique({ where: { id: itemId } });
    if (!item || item.restaurantId !== r.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const body = await req.json();
    const update: any = {};
    const allowed = ["name","description","basePrice","discountedPrice","imageUrl","isVeg","isVegan","spiceLevel","allergens","available","featured","displayOrder","customLabels","categoryId"];
    for (const k of allowed) { if (body[k] !== undefined) update[k] = body[k]; }
    if (body.variants !== undefined) update.variants = JSON.stringify(body.variants);
    if (body.addons !== undefined) update.addons = JSON.stringify(body.addons);
    const updated = await db.menuItem.update({ where: { id: itemId }, data: update });
    return NextResponse.json({ item: updated });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  try {
    const { id, itemId } = await params;
    const r = await getOwnedRestaurant(id);
    const item = await db.menuItem.findUnique({ where: { id: itemId } });
    if (!item || item.restaurantId !== r.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await db.menuItem.delete({ where: { id: itemId } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}