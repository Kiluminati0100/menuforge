/**
 * OpenRouter AI helper for MENUFORGE.
 *
 * - Uses ONLY free-tier models on OpenRouter (provider tags ending in ":free")
 * - Rotates through the free list, so if one hits daily credit limits
 *   we automatically fall back to the next free model.
 * - NEVER uses paid models (no gpt-4o, no claude, no non-:free tags).
 * - Reads OPENROUTER_API_KEY from the environment.
 */

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_KEY || ""
const OPENROUTER_BASE = "https://openrouter.ai/api/v1"

// Ordered list of FREE-tier models we rotate through.
// If a model returns 429 / 402 / 403 (credit or rate limit) we move to the next free one.
// Paid models are NEVER included here — strictly free only.
export const FREE_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemini-2.0-flash-exp:free",
  "deepseek/deepseek-r1:free",
  "deepseek/deepseek-chat-v3-0324:free",
  "qwen/qwen-2.5-72b-instruct:free",
  "mistralai/mistral-small-3.1-24b-instruct:free",
  "meta-llama/llama-3.1-8b-instruct:free",
  "google/gemma-2-9b-it:free",
  "nousresearch/hermes-3-llama-3.1-405b:free",
  "mistralai/mistral-7b-instruct:free",
  "huggingfaceh4/zephyr-7b-beta:free",
  "openchat/openchat-7b:free",
]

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

/**
 * Send a chat completion to OpenRouter, trying each free model in turn
 * until one succeeds. Returns the text content of the first reply.
 */
export async function chat(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number; json?: boolean } = {}
): Promise<ChatResult> {
  if (!OPENROUTER_API_KEY) {
    return { content: "", model: "", error: "OPENROUTER_API_KEY not set" }
  }

  const body: any = {
    messages,
    temperature: opts.temperature ?? 0.4,
    max_tokens: opts.maxTokens ?? 2000,
  }
  if (opts.json) {
    body.response_format = { type: "json_object" }
  }

  let lastErr = "no models tried"
  // Hard filter — only ever send to ":free" models. Even if someone edits FREE_MODELS
  // and adds a paid model, this guard prevents it from being called.
  const freeOnly = FREE_MODELS.filter((m) => m.endsWith(":free"))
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
        body: JSON.stringify({ ...body, model }),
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
      const content: string = data?.choices?.[0]?.message?.content || ""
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
