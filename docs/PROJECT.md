# PROJECT

MAESTRO.ONLINE is an all-in-one personal workspace for individual teachers.

## Identity

- Product: MAESTRO.ONLINE
- Tagline: Teach Smarter. Achieve More.
- Philosophy: SIMPLE BY DESIGN.

## Business model

One teacher = one account = one workspace = one subscription.

Plans:

- 14-day free trial: PHP 0
- Basic: PHP 199/month
- Plus: PHP 299/month

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS
- shadcn/ui, Lucide React, Framer Motion
- Supabase Auth, PostgreSQL, Storage (later phases)
- Offline PWA with IndexedDB (later phases)

## Architecture

The app is organized into marketing, auth, and workspace route groups. Shared UI lives in `src/components`. Feature logic will live in `src/features` as later phases are implemented.
