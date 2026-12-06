export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { safeParseJson } from "@/lib/helpers";
import { DEFAULT_TAX_CONFIG, TaxConfig } from "@/lib/billing";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tableId = req.nextUrl.searchParams.get("table");
  const restaurant = await db.restaurant.findUnique({ where: { slug } });
  if (!restaurant) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  if (!restaurant.isOpen) return NextResponse.json({ restaurant: { name: restaurant.name, logoUrl: restaurant.logoUrl, isOpen: false, currencySymbol: restaurant.currencySymbol }, closed: true });
  let table: { id: string; name: string } | null = null;
  if (tableId) { const t = await db.table.findFirst({ where: { publicId: tableId, restaurantId: restaurant.id, active: true }, select: { id: true, name: true } }); if (t) table = t; }
  const menus = await db.menu.findMany({ where: { restaurantId: restaurant.id, active: true }, orderBy: { displayOrder: "asc" }, include: { categories: { orderBy: { displayOrder: "asc" }, include: { items: { where: { available: true }, orderBy: { displayOrder: "asc" } } } } } });
  const branding = safeParseJson(restaurant.branding, { template: "minimal-modern" });
  const taxConfig = safeParseJson<TaxConfig>(restaurant.taxConfig, DEFAULT_TAX_CONFIG);
  return NextResponse.json({ restaurant: { id: restaurant.id, slug: restaurant.slug, name: restaurant.name, description: restaurant.description, logoUrl: restaurant.logoUrl, coverUrl: restaurant.coverUrl, address: restaurant.address, phone: restaurant.phone, email: restaurant.email, website: restaurant.website, socials: safeParseJson(restaurant.socials, {}), hours: safeParseJson(restaurant.hours, {}), currency: restaurant.currency, currencySymbol: restaurant.currencySymbol, isOpen: restaurant.isOpen, enableDineIn: restaurant.enableDineIn, enableTakeaway: restaurant.enableTakeaway, enableDelivery: restaurant.enableDelivery, enableWhatsapp: restaurant.enableWhatsapp, enableWebKitchen: restaurant.enableWebKitchen, taxInclusive: taxConfig.gstInclusive, branding }, table, menus: menus.map((m) => ({ id: m.id, name: m.name, categories: m.categories.map((c) => ({ id: c.id, name: c.name, items: c.items.map((it) => ({ id: it.id, name: it.name, description: it.description, basePrice: it.basePrice, discountedPrice: it.discountedPrice, imageUrl: it.imageUrl, isVeg: it.isVeg, isVegan: it.isVegan, spiceLevel: it.spiceLevel, allergens: it.allergens, available: it.available, featured: it.featured, customLabels: it.customLabels, variants: safeParseJson(it.variants, []), addons: safeParseJson(it.addons, []) })) })) })) });
}