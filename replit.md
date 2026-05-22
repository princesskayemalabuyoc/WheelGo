# WheelGo

A full-stack vehicle rental and booking management platform for admins and renters.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/wheelgo-web run dev` — run the web app (proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — build composite lib declarations (run this after editing `lib/db` or `lib/api-zod`)
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — express-session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + express-session + bcryptjs
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`, Orval-generated Zod schemas
- API codegen: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- Frontend: React + Vite, TanStack Query, Wouter routing, shadcn/ui, Framer Motion, Recharts
- Build: esbuild (CJS bundle for API server)

## Where things live

- `lib/db/src/schema/` — Drizzle ORM table definitions (users, vehicles, bookings, rentals, receipts)
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for hooks + Zod schemas)
- `lib/api-zod/src/generated/` — Orval-generated Zod schemas used by both API server and frontend
- `lib/api-client-react/src/generated/` — Orval-generated TanStack Query hooks
- `artifacts/api-server/src/routes/` — Express route handlers (auth, vehicles, bookings, rentals, users, receipts, dashboard)
- `artifacts/wheelgo-web/src/pages/` — React pages split by `admin/` and `renter/` folders
- `artifacts/wheelgo-web/src/layouts/` — `admin-layout.tsx` (dark navy sidebar) + `renter-layout.tsx` (top nav)
- `artifacts/wheelgo-web/src/hooks/use-auth.tsx` — AuthProvider and useAuth hook
- `artifacts/wheelgo-web/src/index.css` — theme tokens (electric teal primary, orange accent, navy secondary)

## Architecture decisions

- OpenAPI-first: all request/response shapes defined in `openapi.yaml`, Zod schemas and React Query hooks generated from it
- Session-based auth with express-session; session stored server-side; cookie sent with credentials
- Booking approval automatically creates a Rental + Receipt and marks the vehicle unavailable
- Booking rejection/completion marks the vehicle available again
- All money fields stored as `numeric` in Postgres, normalized to `Number()` in API responses

## Product

- **Landing page** — public hero with CTA
- **Auth** — register/login with role selection (Admin or Renter)
- **Admin panel** — full CRUD for Vehicles; approve/reject/complete Bookings; manage Rentals (mark overdue/complete); view Users (enable/disable); view Receipts; Dashboard with revenue charts, fleet stats, activity feed
- **Renter portal** — browse available vehicles with live booking dialog; track own Bookings; view active Rentals; download printable Receipts; personal dashboard overview

## Demo accounts

| Email | Password | Role |
|---|---|---|
| admin@wheelgo.com | admin123 | Admin |
| jane@example.com | renter123 | Renter |
| carlos@example.com | renter123 | Renter |

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm run typecheck:libs` after editing any file in `lib/db` or `lib/api-zod` before running the API server typecheck
- After editing OpenAPI spec, run `pnpm --filter @workspace/api-spec run codegen` then `pnpm run typecheck:libs`
- API server uses Express 5 pattern: `res.status(x).json(y); return;` — never `return res.status().json()`
- Wildcard routes in Express 5 use `/{*splat}` syntax
- The Vite dev server must have `server.allowedHosts: true` for the Replit proxy iframe to work

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
