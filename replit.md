# Batwara - AI-Powered Expense Splitter

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Architecture

### Artifacts
- **`artifacts/batwara`** — React + Vite frontend, port 19790, served at `/`
- **`artifacts/api-server`** — Express API server, port 8080, served at `/api`

### Packages
- **`lib/db`** — Drizzle ORM schema + PostgreSQL client
- **`lib/api-spec`** — OpenAPI spec + orval codegen config
- **`lib/api-client-react`** — Generated React Query hooks from OpenAPI spec

## Tech Stack

**Frontend**: React, Vite, TypeScript, TailwindCSS v4, Framer Motion, Recharts, Wouter, Clerk Auth
**Backend**: Express, Drizzle ORM, PostgreSQL, Clerk Express middleware
**Design**: Dark glassmorphism — zinc palette + violet accent, Inter/Geist font

## Features

- Clerk authentication (sign-in/sign-up with styled dark theme)
- Group management (TRIP / HOME / EVENT types)
- Expense splitting: EQUAL, EXACT, PERCENT split types
- Greedy debt simplification algorithm
- UPI payment deep links (`upi://pay?pa=...`)
- Dashboard with spending analytics (pie chart by category)
- Recent activity feed
- Settlement tracking (pending/completed)
- Mobile-responsive: sidebar on desktop, bottom nav on mobile

## DB Schema (Drizzle)

Tables: `users`, `groups`, `group_members`, `expenses`, `splits`, `settlements`

Enums: `group_type` (TRIP/HOME/EVENT), `group_member_role` (ADMIN/MEMBER), `split_type` (EQUAL/EXACT/PERCENT), `settlement_status` (PENDING/COMPLETED)

## API Routes

- `GET/PUT /api/users/me` — current user profile
- `GET/POST /api/groups` — list/create groups
- `GET/PUT/DELETE /api/groups/:id` — group CRUD
- `GET/POST /api/groups/:id/members` — add/remove members
- `GET /api/groups/:id/balances` — greedy debt balances
- `GET/POST /api/groups/:id/expenses` — group expenses
- `GET/DELETE /api/expenses/:id` — expense detail/delete
- `GET/POST /api/settlements` — list/create settlements
- `POST /api/settlements/:id/complete` — mark as completed
- `GET /api/dashboard/summary` — net balance stats
- `GET /api/dashboard/activity` — recent activity
- `GET /api/dashboard/spending-by-category` — pie chart data
- `POST /api/upi/link` — generate UPI deep link

## Frontend Pages

- `/` — Landing page (redirects to `/dashboard` if signed in)
- `/sign-in`, `/sign-up` — Clerk auth pages
- `/dashboard` — Analytics, balances, recent activity
- `/groups` — Group list, create group modal
- `/groups/:groupId` — Group detail (tabs: Expenses, Balances, Members)
- `/groups/:groupId/expenses/new` — Create expense form
- `/settlements` — Pending and completed settlements
- `/settings` — User profile + UPI ID

## Environment Variables

- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk publishable key (frontend)
- `VITE_CLERK_PROXY_URL` — Clerk proxy URL (frontend)
- `CLERK_SECRET_KEY` — Clerk secret key (backend)
- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Session secret
