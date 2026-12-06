/**
 * OpenRouter AI helper for MENUFORGE.
 *
 * - Free-tier models are tried first (provider tags ending in ":free")
 * - Cycles through the free list, so if one hits daily credit limits
 *   we automatically fall back to the next free model.
 * - GPT-4o / GPT-4o-mini are kept as PAID fallback at the end — only
 *   used if every free model fails (so daily free credits always win first).
 * - Reads OPENROUTER_API_KEY from the environment.
 */

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_KEY || ""
const OPENROUTER_BASE = "https://openrouter.ai/api/v1"

// Ordered list of models we try in turn.
// Free-tier models first; if a model returns 429 / 403 / credit error we move to the next.
// GPT-4o is added at the END as a paid fallback — only used if every free model is exhausted.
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
  // Paid fallback (only used if every free model above fails — uses up OpenRouter credits)
  "openai/gpt-4o",
  "openai/gpt-4o-mini",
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
  for (const model of FREE_MODELS) {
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
        // Rate / credit / permission error — try the next free model
        lastErr = `model ${model} returned ${res.status}`
        continue
      }
      if (!res.ok) {
        const txt = await res.text().catch(() => "")
        lastErr = `model ${model} returned ${res.status}: ${txt.slice(0, 200)}`
        // 4xx other than above usually means bad model id — try next
        if (res.status >= 400 && res.status < 500) continue
        // 5xx — try next too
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
