export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";
import * as XLSX from "xlsx";

async function extractPdfText(buf: Buffer): Promise<string[]> {
  // pdfjs-dist v4+ ships ESM modules. Use the legacy build for Node compatibility.
  const pdfjs: any = await import("pdfjs-dist/legacy/build/pdf.mjs").catch(async () => {
    // Fallback to the non-legacy path if legacy isn't available
    return await import("pdfjs-dist/build/pdf.mjs");
  });
  try {
    const workerModule: any = await import("pdfjs-dist/legacy/build/pdf.worker.mjs").catch(async () => {
      return await import("pdfjs-dist/build/pdf.worker.mjs");
    });
    if (workerModule?.default) pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
    else if (typeof workerModule === "string") pdfjs.GlobalWorkerOptions.workerSrc = workerModule;
  } catch {
    pdfjs.GlobalWorkerOptions.workerSrc = "";
  }
  const data = new Uint8Array(buf);
  const loadingTask = pdfjs.getDocument({ data, disableWorker: true, isEvalSupported: false, useSystemFonts: true });
  const doc = await loadingTask.promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const items: any[] = content.items as any[];
    items.sort((a, b) => { const dy = (a.transform[5] || 0) - (b.transform[5] || 0); if (Math.abs(dy) > 3) return -dy; return (a.transform[4] || 0) - (b.transform[4] || 0); });
    let currentY: number | null = null;
    let line = "";
    const lines: string[] = [];
    for (const it of items) { const y = it.transform[5] || 0; if (currentY === null) currentY = y; if (Math.abs(y - currentY) > 3) { if (line.trim()) lines.push(line.trim()); line = ""; currentY = y; } line += (it.str || "") + " "; }
    if (line.trim()) lines.push(line.trim());
    pages.push(lines.join("\n"));
  }
  return pages;
}

function parsePrice(s: string): number { const cleaned = s.replace(/[^0-9.]/g, ""); return parseFloat(cleaned) || 0; }
function detectVeg(text: string): boolean { const lower = text.toLowerCase(); if (/\b(chicken| mutton|fish|prawn|egg|beef|pork|lamb|crab|meat|kebab)\b/.test(lower)) return false; if (/\b(veg|vegetarian|paneer|dal|aloo|gobi| mushroom)\b/.test(lower)) return true; return true; }

function parsePdfTextToRows(pages: string[]): any[] {
  const rows: any[] = [];
  let currentCategory = "Imported";
  let rowId = 0;
  for (const pageText of pages) {
    const lines = pageText.split("\n");
    for (let raw of lines) {
      const line = raw.trim();
      if (!line || line.length < 2) continue;
      if (/^(page\s*)?\d{1,3}$/.test(line)) continue;
      const priceMatch = line.match(/(?:₹|Rs\.?|INR|\$|€|£)?\s*(\d{1,3}(?:[,\d]{1,7})?(?:\.\d{1,2})?)\s*\/?-?\s*$/);
      const hasPrice = priceMatch && line.length > 4;
      if (!hasPrice && line.length < 40 && /^[A-Za-z][A-Za-z\s&'-]+$/.test(line) && !line.includes(".")) { if (!/\d/.test(line)) { currentCategory = line; continue; } }
      if (hasPrice) {
        const price = parsePrice(priceMatch![1]);
        let name = line.slice(0, priceMatch!.index).trim();
        name = name.replace(/^[\d.\-•*]+\s*/, "").trim();
        name = name.replace(/[\s.\-—]+$/, "").trim();
        if (!name) continue;
        rows.push({ rowId: rowId++, name, description: "", price, discountedPrice: null, category: currentCategory, isVeg: detectVeg(name), spiceLevel: 0, allergens: "", confidence: name.length > 3 && price > 0 ? "high" : "medium", warnings: [] as string[] });
      }
    }
  }
  return rows;
}

function parseHtmlToRows(html: string): any[] {
  // Extract text from HTML and apply the same PDF parser (price-line detection works well for menus).
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h1|h2|h3|h4|h5|h6|td|th)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&rsquo;|&lsquo;|&#39;/g, "'")
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/[ \t]+/g, " ");
  return parsePdfTextToRows([text]);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const contentType = req.headers.get("content-type") || "";
    let rows: any[] = [];
    let detectedColumns: string[] = [];
    let sourceType = "excel";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
      // Server-side size cap (matches the 5 MB client cap)
      const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json({
          error: `File too large. Max 5 MB (yours is ${(file.size / 1024 / 1024).toFixed(1)} MB).`,
        }, { status: 413 });
      }
      const buf = Buffer.from(await file.arrayBuffer());
      const fileName = (file.name || "").toLowerCase();
      if (fileName.endsWith(".pdf") || file.type === "application/pdf") {
        sourceType = "pdf";
        try { const pages = await extractPdfText(buf); rows = parsePdfTextToRows(pages); detectedColumns = ["name", "price", "category"]; }
        catch (pdfErr: any) {
          return NextResponse.json({ error: "PDF parsing failed", details: pdfErr.message }, { status: 500 });
        }
      } else if (fileName.endsWith(".csv") || file.type === "text/csv") {
        sourceType = "csv";
        const text = buf.toString("utf-8");
        const wb = XLSX.read(text, { type: "string", raw: false });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        detectedColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
      } else if (fileName.endsWith(".xlsx") || fileName.endsWith(".xls") || file.type.includes("spreadsheet") || file.type.includes("excel")) {
        sourceType = "excel";
        const wb = XLSX.read(buf, { type: "buffer" });
        const sheetName = wb.SheetNames[0];
        const sheet = wb.Sheets[sheetName];
        rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        detectedColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
      } else {
        // Try as text — could be a CSV without the .csv extension
        const text = buf.toString("utf-8");
        if (text.includes(",") && text.includes("\n")) {
          sourceType = "csv";
          const wb = XLSX.read(text, { type: "string" });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
          detectedColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
        } else {
          return NextResponse.json({ error: "Unsupported file type. Use .xlsx, .xls, .csv or .pdf" }, { status: 400 });
        }
      }
    } else {
      // JSON body — either { rows: [...] } for direct import, or { url: "..." } to fetch & parse.
      const body = await req.json();
      if (body.url && typeof body.url === "string") {
        sourceType = "url";
        try {
          const targetUrl: string = body.url;
          const fetchRes = await fetch(targetUrl, {
            method: "GET",
            redirect: "follow",
            headers: { "User-Agent": "MENUFORGE-Importer/1.0 (+https://menuforge.app)" },
            cache: "no-store",
          });
          if (!fetchRes.ok) {
            return NextResponse.json({ error: `Failed to fetch URL (${fetchRes.status})` }, { status: 502 });
          }
          const fetchContentType = (fetchRes.headers.get("content-type") || "").toLowerCase();
          const urlLower = targetUrl.toLowerCase();
          const buf = Buffer.from(await fetchRes.arrayBuffer());

          if (urlLower.endsWith(".pdf") || fetchContentType.includes("pdf")) {
            sourceType = "url-pdf";
            try { const pages = await extractPdfText(buf); rows = parsePdfTextToRows(pages); detectedColumns = ["name", "price", "category"]; }
            catch (e: any) { return NextResponse.json({ error: "URL PDF parse failed", details: e.message }, { status: 500 }); }
          } else if (urlLower.endsWith(".csv") || fetchContentType.includes("csv")) {
            sourceType = "url-csv";
            const wb = XLSX.read(buf.toString("utf-8"), { type: "string" });
            rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
            detectedColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
          } else if (urlLower.endsWith(".xlsx") || urlLower.endsWith(".xls") || fetchContentType.includes("spreadsheet") || fetchContentType.includes("excel")) {
            sourceType = "url-xlsx";
            const wb = XLSX.read(buf, { type: "buffer" });
            rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
            detectedColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
          } else {
            // Treat as HTML page — extract menu items from the rendered text.
            sourceType = "url-html";
            const html = buf.toString("utf-8");
            rows = parseHtmlToRows(html);
            detectedColumns = ["name", "price", "category"];
          }
        } catch (e: any) {
          return NextResponse.json({ error: "URL fetch failed", details: e.message }, { status: 502 });
        }
      } else {
        rows = Array.isArray(body.rows) ? body.rows : [];
        detectedColumns = rows.length > 0 ? Object.keys(rows[0]) : [];
        sourceType = "json";
      }
    }
    const normalized = rows.map((row, idx) => {
      const get = (keys: string[]) => { for (const k of Object.keys(row)) { const lower = k.toLowerCase().trim(); if (keys.includes(lower)) return row[k]; } return ""; };
      const name = String(get(["name", "item", "item name", "dish", "dish name", "title"]) || "").trim();
      const description = String(get(["description", "desc", "details", "remarks"]) || "").trim();
      const priceRaw = get(["price", "base price", "mrp", "amount", "rate", "₹"]);
      const price = parseFloat(String(priceRaw).replace(/[^0-9.]/g, "")) || 0;
      const category = String(get(["category", "section", "type", "group"]) || "Imported").trim();
      const vegRaw = String(get(["veg", "vegetarian", "type", "food type"]) || "").toLowerCase();
      const isVeg = vegRaw === "" ? true : ["veg", "v", "vegetarian", "yes", "y", "1"].includes(vegRaw);
      const spiceRaw = String(get(["spice", "spice level", "spiciness"]) || "").toLowerCase();
      let spiceLevel = 0;
      if (spiceRaw.includes("mild")) spiceLevel = 1;
      else if (spiceRaw.includes("medium")) spiceLevel = 2;
      else if (spiceRaw.includes("hot") || spiceRaw.includes("spicy")) spiceLevel = 3;
      const allergens = String(get(["allergens", "allergy"]) || "").trim();
      const discountedRaw = get(["discount", "discounted price", "offer price"]);
      const discountedPrice = discountedRaw ? parseFloat(String(discountedRaw).replace(/[^0-9.]/g, "")) || null : null;
      return { rowId: idx, name, description, price, discountedPrice, category: category || "Imported", isVeg, spiceLevel, allergens, confidence: name && price > 0 ? "high" : name ? "medium" : "low", warnings: [] as string[] };
    });
    const seen = new Map<string, number>();
    for (const row of normalized) { const key = row.name.toLowerCase(); if (key && seen.has(key)) row.warnings.push("Possible duplicate within import"); if (key) seen.set(key, 1); if (!row.name) row.warnings.push("Missing item name"); if (!row.price) row.warnings.push("Missing or zero price"); }
    const categories = Array.from(new Set(normalized.map((n) => n.category)));
    return NextResponse.json({ rowCount: normalized.length, categories, detectedColumns, rows: normalized, sourceType });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message, details: String(e) }, { status });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    const menuId = body.menuId;
    if (!menuId) return NextResponse.json({ error: "menuId required" }, { status: 400 });
    const menu = await db.menu.findUnique({ where: { id: menuId } });
    if (!menu || menu.restaurantId !== r.id) return NextResponse.json({ error: "Menu not found" }, { status: 404 });
    const items: any[] = body.items || [];
    const existingCategories = await db.category.findMany({ where: { menuId, restaurantId: r.id } });
    const catMap = new Map(existingCategories.map((c) => [c.name.toLowerCase(), c]));
    let orderCounter = await db.menuItem.count({ where: { restaurantId: r.id } });
    let created = 0;
    for (const it of items) {
      const catName = (it.category || "Imported").trim();
      let cat = catMap.get(catName.toLowerCase());
      if (!cat) { cat = await db.category.create({ data: { menuId, restaurantId: r.id, name: catName, displayOrder: catMap.size } }); catMap.set(catName.toLowerCase(), cat); }
      await db.menuItem.create({ data: { categoryId: cat.id, restaurantId: r.id, name: it.name, description: it.description || null, basePrice: Number(it.price) || 0, discountedPrice: it.discountedPrice ? Number(it.discountedPrice) : null, isVeg: it.isVeg ?? true, spiceLevel: it.spiceLevel ?? 0, allergens: it.allergens || null, available: true, displayOrder: orderCounter++, variants: "[]", addons: "[]" } });
      created++;
    }
    return NextResponse.json({ created, total: items.length });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e.message }, { status });
  }
}