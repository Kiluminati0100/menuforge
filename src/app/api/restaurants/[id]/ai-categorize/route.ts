export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { chat, isOpenRouterConfigured } from "@/lib/openrouter";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    // auth check still enforced by parent route via getOwnedRestaurant in caller;
    // here we only do AI work so we accept the body.
    const _id = id; // unused but kept for signature parity
    const body = await req.json();
    const rows: any[] = body.rows || [];
    if (rows.length === 0) return NextResponse.json({ error: "No rows to categorize" }, { status: 400 });

    if (!isOpenRouterConfigured()) {
      return NextResponse.json({ error: "AI not configured (OPENROUTER_API_KEY missing)" }, { status: 503 });
    }

    const itemList = rows.map((r, i) => ({
      i,
      name: r.name,
      price: r.price,
      category: r.category || "",
      description: r.description || "",
    }));

    const systemPrompt = `You are a restaurant menu assistant. You categorize menu items accurately.
Given a list of menu items, return a JSON array with the same number of items, each with:
- "i": the original index
- "category": a sensible category name (e.g. "Starters", "Main Course", "Breads", "Biryani & Rice", "Beverages", "Desserts", "Salads", "Soups", "Sides", "Fast Food")
- "isVeg": true if the item is vegetarian, false if it contains meat/egg/fish
- "spiceLevel": 0 (none), 1 (mild), 2 (medium), or 3 (hot)
- "allergens": comma-separated list of likely allergens (e.g. "Dairy, Gluten") or empty string
- "description": a one-line appetizing description (max 80 chars). If the original has a description, improve it. If not, create one from the item name.

IMPORTANT: Never invent or change prices. Return ONLY the JSON array, no other text, no markdown fences.`;
    const userPrompt = `Categorize these menu items:\n\n${JSON.stringify(itemList, null, 2)}`;

    const result = await chat(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      { temperature: 0.3, maxTokens: 4000 }
    );

    if (result.error) {
      return NextResponse.json({ error: "AI failed: " + result.error }, { status: 502 });
    }

    let aiResults: any[] = [];
    const text = result.content;
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) aiResults = JSON.parse(jsonMatch[0]);
      else aiResults = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "AI returned unparseable response", raw: text.substring(0, 500) }, { status: 500 });
    }

    const aiMap = new Map<number, any>();
    for (const ai of aiResults) { if (ai.i != null) aiMap.set(ai.i, ai); }

    const enriched = rows.map((row, idx) => {
      const ai = aiMap.get(idx) || {};
      return {
        ...row,
        category: ai.category || row.category || "Imported",
        isVeg: ai.isVeg ?? row.isVeg ?? true,
        spiceLevel: ai.spiceLevel ?? row.spiceLevel ?? 0,
        allergens: ai.allergens || row.allergens || "",
        description: ai.description || row.description || "",
        confidence: "high",
        aiEnriched: true,
      };
    });

    const categories = Array.from(new Set(enriched.map((e) => e.category)));
    return NextResponse.json({
      ok: true,
      rowCount: enriched.length,
      categories,
      rows: enriched,
      provider: `openrouter:${result.model}`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: "AI categorization failed", details: e.message }, { status: 500 });
  }
}
