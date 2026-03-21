# Pulse — Social Media Command Center

Next.js (App Router) + Supabase starter for a social media management console: publishing workflows (scaffold), scheduling, calendar, media library, analytics snapshot, and team collaboration primitives.

## Stack
- Next.js 16 (App Router, TypeScript, Tailwind v4)
- Supabase (Auth + Postgres + Storage)

## Setup
1) Install dependencies
```bash
npm install
```

2) Configure env (`.env.local`)
Use `.env.example` as a template.

3) Create database schema
- Supabase Dashboard → SQL Editor → run `supabase/schema.sql`

4) Create storage bucket
- Supabase Dashboard → Storage → New bucket → name: `media` → Public bucket (for demo)

5) Run
```bash
npm run dev
```

## Routes
- `/dashboard` — analytics snapshot + queue
- `/calendar` — calendar view (data from `schedules` + `posts`)
- `/schedule` — scheduling queue (data from `posts`)
- `/media` — media library (data from `media_assets`)
- `/integrations` — social accounts (data from `social_accounts`)
- `/login` — Supabase auth sign-in

## Server actions / API
- Posts: `src/lib/actions/posts.ts`
- Schedules: `src/lib/actions/schedules.ts`
- Integrations (token storage): `src/lib/actions/integrations.ts`
- Upload API: `POST /api/upload` (multipart: `file`, `organization_id`, `uploaded_by`) uploads to Storage `media` + inserts `media_assets`

## Notes
- This repo does not ship hardcoded dummy datasets. Populate demo content directly in Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` must never be exposed client-side; it is only used by server-side upload/admin operations.
