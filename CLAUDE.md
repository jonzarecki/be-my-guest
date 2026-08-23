# Be My Guest

Dinner-club operations for Be My Guest / בואו לאכול עם חברים: Form sync, grouping, host logistics, scoring, bilingual seasons (IL + NYC).

## Quick start

```bash
cp .env.example .env.local
# set ADMIN_PASSWORD
npm install
npm run db:seed
npm run dev
```

Admin: `/admin` (password from env). Seed magic links print in the seed script output.

## Build & test

```bash
npm test
npm run lint
npm run typecheck
```

## Architecture

- Next.js App Router, SQLite on a volume, Fly.io
- Guest copy in `messages/*.json` only
- Scoring in `src/lib/scoring.ts` (pure)
- See `ARCH.md` and `SPEC.md`

## Non-negotiables

- Strict typing — no `any`
- Every new module has tests
- Reference `SPEC.md`
- Do not commit `.env`, GCP JSON, or Streamlit `secrets.toml`
- No compatibility with seasons 1–8
- `dir` from locale; never assume RTL

## How to work here

- Conventional commits
- Update `.context/progress.md` after completing tasks
- `/status`, `/plan`, `/review`

## Forbidden patterns

- User-facing strings hardcoded in JSX
- Overwriting submitted ballots
- Self-scoring a HostUnit you belong to
- Public unauthenticated agent API
