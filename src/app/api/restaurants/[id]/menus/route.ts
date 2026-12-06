export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const menus = await db.menu.findMany({ where: { restaurantId: r.id }, orderBy: { displayOrder: "asc" }, include: { categories: { orderBy: { displayOrder: "asc" }, include: { items: { orderBy: { displayOrder: "asc" } } } } } });
    return NextResponse.json({ menus });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    const count = await db.menu.count({ where: { restaurantId: r.id } });
    const menu = await db.menu.create({ data: { restaurantId: r.id, name: body.name || `Menu ${count + 1}`, active: body.active ?? true, displayOrder: body.displayOrder ?? count } });
    return NextResponse.json({ menu });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}