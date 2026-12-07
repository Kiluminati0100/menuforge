export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { NextRequest, NextResponse } from "next/server";
import { chat, isOpenRouterConfigured } from "@/lib/openrouter";

const SYSTEM_PROMPT = `You are a restaurant menu assistant. Categorize menu items accurately.
Return a JSON array with the same number of items, each with:
- "i": the original index
- "category": one of "Starters", "Main Course", "Breads", "Biryani & Rice", "Beverages", "Desserts", "Salads", "Soups", "Sides", "Fast Food"
- "isVeg": true if vegetarian, false if it contains meat/egg/fish
- "spiceLevel": 0 (none), 1 (mild), 2 (medium), or 3 (hot)
- "allergens": comma-separated allergens (e.g. "Dairy, Gluten") or empty string
- "description": one-line appetizing description (max 80 chars)

Never invent or change prices. Return ONLY the JSON array. No markdown fences. No prose.`

interface Row { i: number; name: string; price: number; category: string; description: string }

async function categorizeChunk(chunk: Row[]): Promise<any[]> {
  const userPrompt = `Categorize these menu items:\n\n${JSON.stringify(chunk)}`
  const result = await chat(
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    { temperature: 0.2, maxTokens: 1500, timeoutMs: 30000 }
  )
  if (result.error) throw new Error(result.error)
  const text = result.content
  const jsonMatch = text.match(/\[[\s\S]*\]/)
  if (!jsonMatch) throw new Error("AI did not return a JSON array")
  return JSON.parse(jsonMatch[0])
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const _id = id;
    const body = await req.json();
    const rows: any[] = body.rows || [];
    if (rows.length === 0) return NextResponse.json({ error: "No rows to categorize" }, { status: 400 });

    if (!isOpenRouterConfigured()) {
      return NextResponse.json({ error: "AI not configured (OPENROUTER_API_KEY missing)" }, { status: 503 });
    }

    const itemList: Row[] = rows.map((r, i) => ({
      i,
      name: r.name,
      price: r.price,
      category: r.category || "",
      description: (r.description || "").slice(0, 100),
    }))

    // Process in chunks of 25 items so the prompt stays small and the model
    // responds fast (1-3s for non-reasoning models instead of 10-30s).
    const CHUNK_SIZE = 25
    const chunks: Row[][] = []
    for (let i = 0; i < itemList.length; i += CHUNK_SIZE) {
      chunks.push(itemList.slice(i, i + CHUNK_SIZE))
    }

    const allResults: any[] = []
    let lastModel = ""
    // Process chunks in parallel (max 3 at a time to avoid rate limits)
    const CONCURRENCY = Math.min(3, chunks.length)
    for (let i = 0; i < chunks.length; i += CONCURRENCY) {
      const batch = chunks.slice(i, i + CONCURRENCY)
      const settled = await Promise.allSettled(batch.map(categorizeChunk))
      for (const s of settled) {
        if (s.status === "fulfilled") {
          for (const item of s.value) allResults.push(item)
        }
      }
    }

    const aiMap = new Map<number, any>()
    for (const ai of allResults) { if (ai.i != null) aiMap.set(ai.i, ai) }

    const enriched = rows.map((row, idx) => {
      const ai = aiMap.get(idx) || {}
      return {
        ...row,
        category: ai.category || row.category || "Imported",
        isVeg: ai.isVeg ?? row.isVeg ?? true,
        spiceLevel: ai.spiceLevel ?? row.spiceLevel ?? 0,
        allergens: ai.allergens || row.allergens || "",
        description: ai.description || row.description || "",
        confidence: "high",
        aiEnriched: true,
      }
    })

    const categories = Array.from(new Set(enriched.map((e) => e.category)))
    return NextResponse.json({
      ok: true,
      rowCount: enriched.length,
      categories,
      rows: enriched,
      provider: `openrouter:free-tier`,
    })
  } catch (e: any) {
    return NextResponse.json({ error: "AI categorization failed", details: e.message }, { status: 500 })
  }
}
