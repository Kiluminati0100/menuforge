export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";
import { safeParseJson } from "@/lib/helpers";
import { DEFAULT_TAX_CONFIG, TaxConfig } from "@/lib/billing";

function normalizeTaxConfig(raw: string): TaxConfig {
  const parsed = safeParseJson<TaxConfig>(raw, DEFAULT_TAX_CONFIG);
  return { ...DEFAULT_TAX_CONFIG, ...parsed, customTaxes: Array.isArray((parsed as any).customTaxes) ? (parsed as any).customTaxes : [] };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    return NextResponse.json({ restaurant: { ...r, taxConfig: normalizeTaxConfig(r.taxConfig), branding: safeParseJson(r.branding, { template: "minimal-modern" }), socials: safeParseJson(r.socials, {}), hours: safeParseJson(r.hours, {}) } });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    const update: any = {};
    const allowed = ["name","description","logoUrl","coverUrl","address","phone","whatsapp","email","website","isOpen","currency","currencySymbol","enableDineIn","enableTakeaway","enableDelivery","enableWhatsapp","enableWebKitchen","whatsappApiEnabled","whatsappApiToken","whatsappPhoneNumberId"];
    for (const k of allowed) { if (body[k] !== undefined) update[k] = body[k]; }
    if (body.socials !== undefined) update.socials = JSON.stringify(body.socials);
    if (body.hours !== undefined) update.hours = JSON.stringify(body.hours);
    if (body.taxConfig !== undefined) update.taxConfig = JSON.stringify(body.taxConfig);
    if (body.branding !== undefined) update.branding = JSON.stringify(body.branding);
    const updated = await db.restaurant.update({ where: { id: r.id }, data: update });
    return NextResponse.json({ restaurant: { ...updated, taxConfig: normalizeTaxConfig(updated.taxConfig), branding: safeParseJson(updated.branding, {}), socials: safeParseJson(updated.socials, {}), hours: safeParseJson(updated.hours, {}) } });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    await db.restaurant.delete({ where: { id: r.id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}