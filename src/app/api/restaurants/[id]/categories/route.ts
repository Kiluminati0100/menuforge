export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    if (!body.menuId || !body.name) return NextResponse.json({ error: "menuId and name required" }, { status: 400 });
    const count = await db.category.count({ where: { menuId: body.menuId, restaurantId: r.id } });
    const category = await db.category.create({ data: { menuId: body.menuId, restaurantId: r.id, name: body.name, displayOrder: body.displayOrder ?? count } });
    return NextResponse.json({ category });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}