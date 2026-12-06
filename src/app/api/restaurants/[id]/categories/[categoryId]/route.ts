export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; categoryId: string }> }) {
  try {
    const { id, categoryId } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    const cat = await db.category.findUnique({ where: { id: categoryId } });
    if (!cat || cat.restaurantId !== r.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const updated = await db.category.update({ where: { id: categoryId }, data: { ...(body.name !== undefined && { name: body.name }), ...(body.displayOrder !== undefined && { displayOrder: body.displayOrder }), ...(body.menuId !== undefined && { menuId: body.menuId }) } });
    return NextResponse.json({ category: updated });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; categoryId: string }> }) {
  try {
    const { id, categoryId } = await params;
    const r = await getOwnedRestaurant(id);
    const cat = await db.category.findUnique({ where: { id: categoryId } });
    if (!cat || cat.restaurantId !== r.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await db.category.delete({ where: { id: categoryId } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}