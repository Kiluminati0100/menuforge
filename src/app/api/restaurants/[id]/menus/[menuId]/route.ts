export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; menuId: string }> }
) {
  try {
    const { id, menuId } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    const menu = await db.menu.findUnique({ where: { id: menuId } });
    if (!menu || menu.restaurantId !== r.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const updated = await db.menu.update({
      where: { id: menuId },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.active !== undefined && { active: body.active }),
        ...(body.displayOrder !== undefined && { displayOrder: body.displayOrder }),
      },
    });
    return NextResponse.json({ menu: updated });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; menuId: string }> }
) {
  try {
    const { id, menuId } = await params;
    const r = await getOwnedRestaurant(id);
    const menu = await db.menu.findUnique({ where: { id: menuId } });
    if (!menu || menu.restaurantId !== r.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    await db.menu.delete({ where: { id: menuId } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}
