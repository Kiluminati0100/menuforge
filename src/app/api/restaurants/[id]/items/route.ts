export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    if (!body.categoryId || !body.name) return NextResponse.json({ error: "categoryId and name required" }, { status: 400 });
    const cat = await db.category.findUnique({ where: { id: body.categoryId } });
    if (!cat || cat.restaurantId !== r.id) return NextResponse.json({ error: "Category not found" }, { status: 404 });
    const count = await db.menuItem.count({ where: { categoryId: body.categoryId, restaurantId: r.id } });
    const item = await db.menuItem.create({ data: { categoryId: body.categoryId, restaurantId: r.id, name: body.name, description: body.description || null, basePrice: Number(body.basePrice) || 0, discountedPrice: body.discountedPrice ? Number(body.discountedPrice) : null, imageUrl: body.imageUrl || null, isVeg: body.isVeg ?? true, isVegan: body.isVegan ?? false, spiceLevel: body.spiceLevel ?? 0, allergens: body.allergens || null, available: body.available ?? true, featured: body.featured ?? false, displayOrder: body.displayOrder ?? count, customLabels: body.customLabels || null, variants: JSON.stringify(body.variants || []), addons: JSON.stringify(body.addons || []) } });
    return NextResponse.json({ item });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}