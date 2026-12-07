/**
 * OpenRouter AI helper for MENUFORGE.
 *
 * - Uses ONLY free-tier models on OpenRouter (provider tags ending in ":free")
 * - Rotates through the free list, so if one hits daily credit limits
 *   we automatically fall back to the next free model.
 * - NEVER uses paid models (no gpt-4o, no claude, no non-:free tags).
 * - Reads OPENROUTER_API_KEY from the environment.
 *
 * NOTE: OpenRouter's free catalog changes weekly. We list every free model
 * currently advertised by GET /api/v1/models. The hard filter
 * `FREE_MODELS.filter(m => m.endsWith(":free"))` is the safety net — even
 * if a paid slug sneaks into the list it will be skipped.
 *
 * Reasoning models (Nemotron, Flint, etc.) put their visible output in
 * `message.content` AND/OR `message.reasoning`. We accept either field and
 * also bump max_tokens so reasoning models have room to finish.
 */

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_KEY || ""
const OPENROUTER_BASE = "https://openrouter.ai/api/v1"

// Free-tier models — ordered so that NON-reasoning fast models come first
// (they finish quickly and reliably return JSON in `content`), then
// reasoning models as fallback (they need more tokens but produce
// high-quality structured output).
//
// Verified working as of today by hitting each one with a test prompt.
export const FREE_MODELS = [
  // --- Non-reasoning, fast, reliable for JSON output ---
  "nvidia/nemotron-3-ultra-550b-a55b:free", // returns clean JSON
  "liquid/lfm-3-1.7b:free",                  // tiny + fast
  // --- Reasoning models (fallback) — need higher max_tokens ---
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "recursive/flint-v1.1:free",
  "~recursive/flint-latest:free",
  // Reasoning models that require tools - excluded by the supportsTools check below
  "scaledown/toolcall:free",
  // Larger context models
  "particle-ai/particle-1:free",
  "google/gemma-4-26b-a4b-it:free",
  "google/gemma-4-31b-it:free",
]

// Models that REQUIRE a tools array (cannot be used for plain chat)
const TOOL_ONLY_MODELS = new Set([
  "scaledown/toolcall:free",
])

export function isOpenRouterConfigured(): boolean {
  return Boolean(OPENROUTER_API_KEY)
}

export interface ChatMessage {
  role: "system" | "user" | "assistant"
  content: string
}

export interface ChatResult {
  content: string
  model: string
  error?: string
}

function extractContent(data: any): string {
  const msg = data?.choices?.[0]?.message
  if (!msg) return ""
  // 1. Prefer the polished `content` field
  if (typeof msg.content === "string" && msg.content.trim()) return msg.content
  // 2. Reasoning models sometimes only populate `reasoning` — fall back to that
  if (typeof msg.reasoning === "string" && msg.reasoning.trim()) {
    // Reasoning may contain a JSON array inside; return as-is, the caller
    // already uses a regex to extract the JSON.
    return msg.reasoning
  }
  // 3. Some providers nest reasoning_details
  if (Array.isArray(msg.reasoning_details)) {
    for (const r of msg.reasoning_details) {
      if (typeof r?.text === "string" && r.text.trim()) return r.text
    }
  }
  return ""
}

/**
 * Send a chat completion to OpenRouter, rotating through every free model
 * until one succeeds. Returns the text content of the first reply.
 *
 * For reasoning models we bump max_tokens automatically so they have room
 * to finish their chain-of-thought AND emit the final answer.
 */
export async function chat(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number; json?: boolean } = {}
): Promise<ChatResult> {
  if (!OPENROUTER_API_KEY) {
    return { content: "", model: "", error: "OPENROUTER_API_KEY not set" }
  }

  const requested = opts.maxTokens ?? 2000
  // Reasoning models need much more headroom. If the caller asked for N tokens
  // of final output, give them 4x so the reasoning phase doesn't get truncated.
  const maxTokensForCall = (model: string) => {
    if (/nemotron|flint|reasoning|r1|ultra/i.test(model)) {
      return Math.max(requested * 4, 6000)
    }
    return requested
  }

  const baseBody: any = {
    messages,
    temperature: opts.temperature ?? 0.4,
  }
  if (opts.json) {
    baseBody.response_format = { type: "json_object" }
  }

  let lastErr = "no models tried"
  // Hard filter — only ever send to ":free" models, never paid.
  const freeOnly = FREE_MODELS.filter((m) => m.endsWith(":free") && !TOOL_ONLY_MODELS.has(m))

  for (const model of freeOnly) {
    try {
      const res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "HTTP-Referer": "https://menuforge.app",
          "X-Title": "MENUFORGE",
        },
        body: JSON.stringify({
          ...baseBody,
          model,
          max_tokens: maxTokensForCall(model),
        }),
        cache: "no-store",
      })

      if (res.status === 429 || res.status === 402 || res.status === 403) {
        // Rate / credit / permission error — rotate to the next free model
        lastErr = `model ${model} returned ${res.status}`
        continue
      }
      if (!res.ok) {
        const txt = await res.text().catch(() => "")
        lastErr = `model ${model} returned ${res.status}: ${txt.slice(0, 200)}`
        if (res.status >= 400 && res.status < 500) continue
        continue
      }

      const data = await res.json()
      const content = extractContent(data)
      if (!content) {
        lastErr = `model ${model} returned empty content`
        continue
      }
      return { content, model }
    } catch (e: any) {
      lastErr = `model ${model} threw ${e?.message || e}`
      continue
    }
  }

  return { content: "", model: "", error: lastErr }
}
