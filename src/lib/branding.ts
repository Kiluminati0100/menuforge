/**
 * Shared branding helpers used by both the design-studio preview and the
 * customer-facing menu. Keeping them in one place guarantees the preview
 * matches what customers actually see.
 */

export interface Branding {
  template?: string
  primaryColor: string
  secondaryColor: string
  bgColor: string
  font: string
  layout: string // "list" | "grid" | "compact"
  imageShape: string // "rounded" | "square" | "circle"
}

export const DEFAULT_BRANDING: Branding = {
  template: "minimal-modern",
  primaryColor: "#0F172A",
  secondaryColor: "#64748B",
  bgColor: "#FFFFFF",
  font: "Inter",
  layout: "list",
  imageShape: "rounded",
}

// Map our font dropdown names to Google Fonts family + CSS stack.
// We load these dynamically from Google Fonts so they actually render.
export const FONT_SPEC: Record<string, { google?: string; stack: string }> = {
  Inter:      { google: "Inter:wght@400;500;600;700", stack: "'Inter', system-ui, sans-serif" },
  Poppins:    { google: "Poppins:wght@400;500;600;700", stack: "'Poppins', system-ui, sans-serif" },
  Geist:      { google: "Geist:wght@400;500;600;700", stack: "'Geist', system-ui, sans-serif" },
  "System UI":{ stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  Serif:      { google: "Noto+Serif:wght@400;500;600;700", stack: "'Noto Serif', Georgia, serif" },
  Georgia:    { stack: "Georgia, 'Times New Roman', serif" },
  "Playfair Display": { google: "Playfair+Display:wght@400;500;600;700", stack: "'Playfair Display', Georgia, serif" },
  Lora:       { google: "Lora:wght@400;500;600;700", stack: "'Lora', Georgia, serif" },
  Montserrat: { google: "Montserrat:wght@400;500;600;700", stack: "'Montserrat', system-ui, sans-serif" },
  "Cormorant Garamond": { google: "Cormorant+Garamond:wght@400;500;600;700", stack: "'Cormorant Garamond', Georgia, serif" },
}

export const FONTS = Object.keys(FONT_SPEC)
export const LAYOUTS = ["list", "grid", "compact"]
export const SHAPES = ["rounded", "square", "circle"]

export function fontStack(font: string | undefined): string {
  return FONT_SPEC[font || "Inter"]?.stack || "system-ui, sans-serif"
}

export function borderRadiusForShape(shape: string | undefined): string {
  if (shape === "circle") return "9999px"
  if (shape === "square") return "0px"
  return "12px" // rounded
}

/**
 * Injects a one-time <link> to Google Fonts for the requested family.
 * Safe to call many times — only injects once per font.
 */
const loadedFonts = new Set<string>()
export function ensureFontLoaded(font: string | undefined): void {
  if (typeof document === "undefined") return
  const spec = FONT_SPEC[font || "Inter"]
  if (!spec?.google) return
  if (loadedFonts.has(spec.google)) return
  loadedFonts.add(spec.google)
  const id = `font-${spec.google.replace(/[^a-z0-9]/gi, "")}`
  if (document.getElementById(id)) return
  const link = document.createElement("link")
  link.id = id
  link.rel = "stylesheet"
  link.href = `https://fonts.googleapis.com/css2?family=${spec.google}&display=swap`
  document.head.appendChild(link)
}
