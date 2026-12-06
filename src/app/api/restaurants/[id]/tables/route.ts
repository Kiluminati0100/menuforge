export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";
import { generatePublicId } from "@/lib/helpers";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const tables = await db.table.findMany({ where: { restaurantId: r.id }, orderBy: { name: "asc" } });
    return NextResponse.json({ tables });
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
    if (body.count && typeof body.count === "number") {
      const created = [];
      for (let i = 0; i < body.count; i++) {
        const existingCount = await db.table.count({ where: { restaurantId: r.id } });
        const name = `Table ${String(existingCount + 1).padStart(2, "0")}`;
        const t = await db.table.create({ data: { restaurantId: r.id, name, publicId: generatePublicId() } });
        created.push(t);
      }
      return NextResponse.json({ tables: created });
    }
    const t = await db.table.create({ data: { restaurantId: r.id, name: body.name || `Table ${Math.floor(Math.random() * 99) + 1}`, publicId: generatePublicId() } });
    return NextResponse.json({ table: t });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}