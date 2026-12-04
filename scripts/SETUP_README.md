# MENUFORGE — Component Setup

This repo contains the backend, API routes, and core lib files.
The React component files are included as setup scripts that extract
themselves when run.

## After cloning:

```bash
# 1. Install dependencies
bun install

# 2. Extract all component files (runs 7 setup scripts)
for i in 0 1 2 3 4 5 6; do bun run scripts/setup-part-$i.ts; done

# 3. Set up the database
bun run db:push

# 4. Seed demo data
bun run seed

# 5. Start the dev server
bun run dev
```

## What the setup scripts create:

- public/logo.svg (Z.ai logo)
- scripts/seed.ts (demo data seeder)
- All shadcn/ui components (40 files in src/components/ui/)
- All MENUFORGE components (auth, dashboard, landing, 13 section components)
- All customer components (customer-app, customer-menu, customer-checkout)

After extraction, the project structure is complete and ready to build.
