# MENUFORGE — Restaurant Menu, QR Ordering & Kitchen Platform

A multi-tenant restaurant platform: branded digital menus, table QR codes, WhatsApp ordering (click-to-chat + Business API), decimal billing engine, AI menu import, live kitchen dashboard. No mandatory paid APIs.

## Quick Start

```bash
# 1. Install dependencies
bun install

# 2. Set up the database
bun run db:push

# 3. Seed demo data (optional)
bun run seed

# 4. Start the dev server
bun run dev
```

Demo login: `owner@menuforge.demo` / `demo1234`
Demo menu: `http://localhost:3000/#/r/spice-route`

## Features

- **Multi-tenant** — each restaurant has its own workspace, unique public URL (`/#/r/<slug>`)
- **OTP email verification** — 6-digit code via Mailjet (API or SMTP)
- **Menu management** — categories, items, variants, add-ons, veg/non-veg, spice levels, allergens
- **Menu import** — Excel, CSV, PDF (via pdfjs-dist) + AI auto-categorization (Z.ai LLM, free)
- **Design Studio** — 11 templates, custom colors/fonts/layout, live preview
- **QR codes** — restaurant + per-table, PNG/SVG download, print sheets
- **Customer menu** — mobile-first, no app download, search, basket with localStorage
- **Billing engine** — decimal.js, GST/CGST/SGST/IGST, custom taxes, service charge, packaging, delivery, rounding
- **WhatsApp ordering** — click-to-chat (free) or Business Cloud API (auto-send)
- **Kitchen dashboard** — live order board with status workflow (NEW → ACCEPTED → PREPARING → READY → COMPLETED)
- **Analytics** — sales, popular items, daily charts
- **Multi-currency** — 26 currencies with correct symbols and decimals

## Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import the `menuforge` repo from GitHub
3. Add these environment variables:
   - `DATABASE_URL` — use [Turso](https://turso.tech) (free SQLite over HTTP) or Vercel Postgres
   - `SESSION_SECRET` — generate with `openssl rand -hex 32`
   - `MAILJET_API_KEY` — your Mailjet API key
   - `MAILJET_SECRET_KEY` — your Mailjet secret key
   - `MAILJET_FROM_EMAIL` — verified sender email
   - `MAILJET_FROM_NAME` — "MENUFORGE"
4. Click **Deploy**

### Database for production

SQLite won't persist on Vercel (read-only filesystem). Use **Turso** (free tier):
1. Create a Turso database: `turso db create menuforge`
2. Get the URL: `turso db show menuforge --url`
3. Get the auth token: `turso db tokens create menuforge`
4. Set `DATABASE_URL` to: `libsql://<your-db>.turso.io?authToken=<token>`

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui
- **Backend**: Next.js API routes
- **Database**: Prisma ORM + SQLite (local) / Turso (production)
- **Auth**: JWT cookies, bcryptjs, OTP email verification
- **Billing**: decimal.js (no floating-point)
- **QR**: qrcode npm package
- **Import**: xlsx (SheetJS), pdfjs-dist
- **AI**: z-ai-web-dev-sdk (free, built-in)
- **Email**: Mailjet (API + SMTP)
- **WhatsApp**: click-to-chat + Business Cloud API

## Project Structure

```
src/
  app/
    api/           — API routes (auth, restaurants, orders, QR, import, analytics, AI)
    globals.css    — Tailwind theme
    layout.tsx     — Root layout
    page.tsx       — Hash router (landing, auth, dashboard, customer menu)
  components/
    customer/      — Customer-facing menu, basket, checkout
    menuforge/     — Dashboard, auth, landing, side-confirmation
    ui/            — shadcn/ui components
  lib/
    auth.ts        — JWT session management
    billing.ts     — Decimal billing engine
    email.ts       — Mailjet email utility
    currency.ts    — Multi-currency support
    whatsapp-api.ts — WhatsApp Business API
    helpers.ts     — Slug, QR URL, JSON utilities
    client/        — Client-side router, auth context, basket store
  hooks/           — use-mobile, use-toast
prisma/
  schema.prisma    — Database schema (User, Restaurant, Menu, Category, MenuItem, Table, Order)
scripts/
  seed.ts          — Demo data seeder
```

## License

MIT
