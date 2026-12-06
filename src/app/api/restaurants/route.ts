export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureUniqueSlug, slugify } from "@/lib/helpers";
import { DEFAULT_TAX_CONFIG } from "@/lib/billing";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ restaurants: [] });
  const restaurants = await db.restaurant.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, slug: true, name: true, description: true, logoUrl: true, isOpen: true, currency: true, currencySymbol: true, createdAt: true },
  });
  return NextResponse.json({ restaurants });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const name: string = (body?.name || "").trim();
  if (!name) return NextResponse.json({ error: "Restaurant name is required" }, { status: 400 });
  const baseSlug = slugify(body.slug || name);
  const slug = await ensureUniqueSlug(baseSlug, async (s) => { const r = await db.restaurant.findUnique({ where: { slug: s } }); return !!r; });
  const restaurant = await db.restaurant.create({
    data: { ownerId: user.id, slug, name, description: body.description || null, currency: body.currency || "INR", currencySymbol: body.currencySymbol || "₹", taxConfig: JSON.stringify(DEFAULT_TAX_CONFIG), branding: JSON.stringify({ template: "minimal-modern" }) },
  });
  await db.menu.create({ data: { restaurantId: restaurant.id, name: "Main Menu", active: true, displayOrder: 0 } });
  return NextResponse.json({ restaurant });
}