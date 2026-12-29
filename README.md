# MAESTRO.ONLINE

Teach Smarter. Achieve More.

Maestro.Online is a personal digital workspace for individual teachers.

## Current status

The app is usable locally: create an account, verify it, then manage classroom records, attendance, grades, and the other teaching modules.

See [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md) for remaining integrations.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

1. Register a teacher account.
2. Open the verification link shown after registration.
3. Add a subject, class, and students.
4. Take attendance and enter grades.

Local data is stored in `data/maestro.db`.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm run test
```

## Environment

Copy `.env.example` to `.env.local` when Supabase, payment, or OCR credentials are available. Never commit real secrets.

## Documentation

- [docs/PROJECT.md](./docs/PROJECT.md)
- [docs/FEATURES.md](./docs/FEATURES.md)
- [docs/WORKFLOWS.md](./docs/WORKFLOWS.md)
- [docs/DATABASE.md](./docs/DATABASE.md)
- [docs/TESTING.md](./docs/TESTING.md)
- [AGENTS.md](./AGENTS.md)
