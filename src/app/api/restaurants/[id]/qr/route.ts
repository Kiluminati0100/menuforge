export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";
import { getBaseUrl } from "@/lib/helpers";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const url = req.nextUrl;
    const format = url.searchParams.get("format") || "json";
    const type = url.searchParams.get("type") || "restaurant";
    const tableId = url.searchParams.get("tableId");
    let target = `${getBaseUrl(req)}/#/r/${r.slug}`;
    if (type === "table") {
      if (!tableId) return NextResponse.json({ error: "tableId required" }, { status: 400 });
      const t = await db.table.findUnique({ where: { id: tableId } });
      if (!t || t.restaurantId !== r.id) return NextResponse.json({ error: "Table not found" }, { status: 404 });
      target = `${getBaseUrl(req)}/#/r/${r.slug}?t=${t.publicId}`;
    }
    if (format === "svg") {
      const svg = await QRCode.toString(target, { type: "svg", margin: 2, width: 512, color: { dark: "#000000", light: "#ffffff" } });
      return new NextResponse(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "no-store" } });
    }
    if (format === "png") {
      const png = await QRCode.toBuffer(target, { type: "png", margin: 2, width: 1024, color: { dark: "#000000", light: "#ffffff" } });
      return new NextResponse(png, { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
    }
    const dataUrl = await QRCode.toDataURL(target, { margin: 2, width: 512, color: { dark: "#000000", light: "#ffffff" } });
    return NextResponse.json({ qr: dataUrl, url: target });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}