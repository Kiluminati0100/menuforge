export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedRestaurant } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await getOwnedRestaurant(id);
    const body = await req.json();
    const rows: any[] = body.rows || [];
    if (rows.length === 0) return NextResponse.json({ error: "No rows to categorize" }, { status: 400 });
    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const ai = await ZAI.create();
    const itemList = rows.map((r, i) => ({ i, name: r.name, price: r.price, category: r.category || "", description: r.description || "" }));
    const systemPrompt = `You are a restaurant menu assistant. You categorize menu items accurately.\nGiven a list of menu items, return a JSON array with the same number of items, each with:\n- "i": the original index\n- "category": a sensible category name (e.g. "Starters", "Main Course", "Breads", "Biryani & Rice", "Beverages", "Desserts", "Salads", "Soups", "Sides", "Fast Food")\n- "isVeg": true if the item is vegetarian, false if it contains meat/egg/fish\n- "spiceLevel": 0 (none), 1 (mild), 2 (medium), or 3 (hot)\n- "allergens": comma-separated list of likely allergens (e.g. "Dairy, Gluten") or empty string\n- "description": a one-line appetizing description (max 80 chars). If the original has a description, improve it. If not, create one from the item name.\n\nIMPORTANT: Never invent or change prices. Return ONLY the JSON array, no other text.`;
    const userPrompt = `Categorize these menu items:\n\n${JSON.stringify(itemList, null, 2)}`;
    const completion = await ai.chat.completions.create({ messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }] });
    const responseText: string = completion?.choices?.[0]?.message?.content || completion?.message?.content || (typeof completion === "string" ? completion : "");
    let aiResults: any[] = [];
    try {
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) aiResults = JSON.parse(jsonMatch[0]);
      else aiResults = JSON.parse(responseText);
    } catch { return NextResponse.json({ error: "AI returned an unparseable response", raw: responseText.substring(0, 500) }, { status: 500 }); }
    const aiMap = new Map<number, any>();
    for (const ai of aiResults) { if (ai.i != null) aiMap.set(ai.i, ai); }
    const enriched = rows.map((row, idx) => {
      const ai = aiMap.get(idx) || {};
      return { ...row, category: ai.category || row.category || "Imported", isVeg: ai.isVeg ?? row.isVeg ?? true, spiceLevel: ai.spiceLevel ?? row.spiceLevel ?? 0, allergens: ai.allergens || row.allergens || "", description: ai.description || row.description || "", confidence: "high", aiEnriched: true };
    });
    const categories = Array.from(new Set(enriched.map((e) => e.category)));
    return NextResponse.json({ ok: true, rowCount: enriched.length, categories, rows: enriched, provider: "z-ai-free" });
  } catch (e: any) {
    const status = e.message === "UNAUTHORIZED" ? 401 : e.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: "AI categorization failed", details: e.message }, { status });
  }
}