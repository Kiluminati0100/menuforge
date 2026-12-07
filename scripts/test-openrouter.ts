// Quick integration test for the OpenRouter helper.
// Run: npx tsx scripts/test-openrouter.ts
import { chat, isOpenRouterConfigured, FREE_MODELS } from "../src/lib/openrouter"

async function main() {
  console.log("configured:", isOpenRouterConfigured())
  console.log("free models in list:", FREE_MODELS.length)
  console.log("---")

  const items = [
    { i: 0, name: "Paneer Tikka", price: 220, category: "", description: "" },
    { i: 1, name: "Chicken 65", price: 260, category: "", description: "" },
    { i: 2, name: "Veg Biryani", price: 180, category: "", description: "" },
    { i: 3, name: "Gulab Jamun", price: 90, category: "", description: "" },
  ]

  const systemPrompt = `You are a restaurant menu assistant. You categorize menu items accurately.
Given a list of menu items, return a JSON array with the same number of items, each with:
- "i": the original index
- "category": a sensible category name (e.g. "Starters", "Main Course", "Breads", "Biryani & Rice", "Beverages", "Desserts", "Salads", "Soups", "Sides", "Fast Food")
- "isVeg": true if the item is vegetarian, false if it contains meat/egg/fish
- "spiceLevel": 0 (none), 1 (mild), 2 (medium), or 3 (hot)
- "allergens": comma-separated list of likely allergens (e.g. "Dairy, Gluten") or empty string
- "description": a one-line appetizing description (max 80 chars). If the original has a description, improve it. If not, create one from the item name.

IMPORTANT: Never invent or change prices. Return ONLY the JSON array, no other text, no markdown fences.`

  const userPrompt = `Categorize these menu items:\n\n${JSON.stringify(items, null, 2)}`

  const result = await chat(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    { temperature: 0.3, maxTokens: 1500 }
  )

  console.log("model used:", result.model)
  console.log("error:", result.error)
  console.log("content (first 800 chars):")
  console.log(result.content.slice(0, 800))

  // Try to extract JSON array
  const jsonMatch = result.content.match(/\[[\s\S]*\]/)
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0])
      console.log("\n--- parsed JSON ---")
      console.log(JSON.stringify(parsed, null, 2))
    } catch (e: any) {
      console.log("JSON parse failed:", e.message)
    }
  } else {
    console.log("\nNo JSON array found in response")
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
