import { randomBytes } from "crypto";

export function slugify(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}

export function generatePublicId(length = 12): string {
  return randomBytes(length).toString("hex");
}

export async function ensureUniqueSlug(base: string, exists: (slug: string) => Promise<boolean>): Promise<string> {
  let slug = base || "restaurant";
  let n = 2;
  while (await exists(slug)) { slug = `${base}-${n}`; n++; }
  return slug;
}

export function nextOrderNumber(counter: number): string { return `MF-${counter}`; }

export function safeParseJson<T>(s: string | null | undefined, fallback: T): T {
  if (!s) return fallback;
  try { return JSON.parse(s) as T; } catch { return fallback; }
}

export function getBaseUrl(req?: Request): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (req) {
    const proto = req.headers.get("x-forwarded-proto") || "https";
    const host = req.headers.get("host");
    if (host) return `${proto}://${host}`;
  }
  return "https://menuforge.example";
}