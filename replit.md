# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

This is **Sotuv Tizimi** — a professional POS & Inventory Management System for an Uzbek plumbing/sanitary goods store (Urkzor Bozori). Admin: Umirzoqov Dilshoq.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod` — NOT `zod/v4` subpath, esbuild cannot resolve it), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **Auth**: JWT in localStorage via `auth-setup.ts`, `setAuthTokenGetter` from `@workspace/api-client-react`

## Key Rules

- **NEVER import from `zod/v4`** in api-server routes — use `import { z } from "zod"` or avoid zod entirely. esbuild cannot resolve `zod/v4` subpath.
- **Radix Select**: never use `value=""` — use `"none"` sentinel for empty/placeholder values.
- `use-auth.tsx` must have `// @refresh reset` at the top (mixed component+hook export causes React Fast Refresh crash).

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── sotuv-tizimi/       # React frontend (Vite)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## User Roles & Accounts

| Username | Password   | Role       | Default Route  |
|----------|-----------|------------|----------------|
| admin    | admin123   | admin      | /dashboard     |
| kassir   | kassir123  | cashier    | /pos           |
| ombor    | ombor123   | warehouse  | /warehouse     |
| kuryer   | kuryer123  | courier    | /deliveries    |
| hippo    | hippo123   | superadmin | /dashboard     |

Hippo user was added directly via SQL (seed skips if users exist).

## Database Schema

Tables: `users`, `products`, `customers`, `sales`, `sale_items`, `expenses`, `deliveries`, `delivery_items`, `inventory_batches`, `suppliers`, `shifts`

Key additions:
- `user_role` pgEnum includes `superadmin`
- `customers.bonus_points` integer column
- `suppliers` table: id, name, phone, address, contact_person, total_debt, notes
- `shifts` table: id, user_id, status (open/closed), opened_at, closed_at, opening_cash, closing_cash, total_sales, total_cash, total_card, total_debt, sales_count, notes

## API Routes

- `/api/auth/login`, `/api/auth/me` — authentication
- `/api/products` — CRUD + FIFO inventory batches
- `/api/customers` — customer management + debt/bonus
- `/api/sales` — POS sales with split payment (cash/card/debt)
- `/api/expenses` — expense tracking
- `/api/deliveries` — delivery management
- `/api/suppliers` — supplier CRUD (NEW)
- `/api/shifts` — shift open/close/current/list (NEW)

## Frontend Pages (Uzbek UI)

- `/login` — kirish sahifasi
- `/dashboard` — boshqaruv paneli
- `/pos` — kassa (savdo)
- `/products` — mahsulotlar
- `/customers` — mijozlar
- `/inventory` — ombor
- `/warehouse` — ombor boshqaruvi
- `/sales` — savdolar tarixi
- `/expenses` — xarajatlar
- `/deliveries` — yetkazib berish
- `/reports` — hisobotlar
- `/analytics` — tahlillar
- `/users` — foydalanuvchilar (admin/superadmin)
- `/suppliers` — yetkazib beruvchilar (NEW)
- `/shifts` — smena boshqaruvi (NEW)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — only emit `.d.ts` files during typecheck
- **Project references** — cross-package imports

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build`
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`

## Codegen

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

After adding new API routes to `openapi.yaml`, run codegen to regenerate React Query hooks (`lib/api-client-react`) and Zod schemas (`lib/api-zod`).

## Database

Push schema changes: `pnpm --filter @workspace/db run push` (or `push-force` if needed)

**NEVER change primary key ID column types** — this breaks existing data.

## FIFO Inventory

Products use FIFO batches via `inventory_batches` table. When a sale is made, oldest batches are consumed first.

## Seed / Sample Data

5 sample suppliers exist in DB:
1. PolyPlast Toshkent
2. AquaTex Samarqand
3. MetalTrub Namangan
4. SanTex Buxoro
5. HydroMaster Andijan
