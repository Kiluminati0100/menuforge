export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; tableId: string }> }) {
  try {
    const { id, tableId } = await params;
    const r = await getOwnedRestaurant(id);
    const t = await db.table.findUnique({ where: { id: tableId } });
    if (!t || t.restaurantId !== r.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const body = await req.json();
    const updated = await db.table.update({ where: { id: tableId }, data: { ...(body.name !== undefined && { name: body.name }), ...(body.active !== undefined && { active: body.active }) } });
    return NextResponse.json({ table: updated });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; tableId: string }> }) {
  try {
    const { id, tableId } = await params;
    const r = await getOwnedRestaurant(id);
    const t = await db.table.findUnique({ where: { id: tableId } });
    if (!t || t.restaurantId !== r.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await db.table.delete({ where: { id: tableId } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}