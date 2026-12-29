<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# MAESTRO.ONLINE Agent Guide

SIMPLE BY DESIGN.

## Product

MAESTRO.ONLINE is a teacher productivity SaaS. One teacher equals one account, one workspace, and one subscription.

## Development rules

- Implement one phase at a time.
- Do not start the next phase until the current phase is tested.
- Keep code modular, typed, and easy to follow.
- Reuse design-system components from `src/components`.
- Never hardcode a teacher name.
- Never expose secret keys.
- Never fake payments, OCR, authentication, or database writes.
- Never treat missing grades as zero.
- Never silently overwrite cloud data during sync.
- Update `DEVELOPMENT_STATUS.md` after every phase.

## Current phase

The local workspace is functioning: authentication, classroom records, attendance, grades, and the other teacher modules save real data.

Supabase, payments, OCR, and outgoing email are not connected yet. Do not fake those results.

## Folder map

- `src/app/(marketing)` public website
- `src/app/(auth)` login and registration
- `src/app/(workspace)` teacher application
- `src/components/ui` reusable primitives
- `src/components/layout` headers, sidebars, and navigation
- `src/lib/brand.ts` product identity and pricing
- `src/lib/navigation.ts` workspace and marketing navigation

## Design system

- Navy `#101C32`
- Mint `#56D6C2`
- Background `#F3F6FA`
- Text `#26364D`
- Secondary text `#778397`
- Font: Inter
- Large buttons, clear labels, visible focus, reduced-motion support

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
