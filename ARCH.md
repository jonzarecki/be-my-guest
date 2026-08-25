# Architecture

## Overview

Next.js App Router on Fly.io. SQLite (Drizzle) on a Fly volume. Guest/host magic-link routes and one password-gated admin. Google Form responses are read-only via Sheets. Calendar events are created as the Be My Guest Google account. Menus and photos are files on a Fly volume (or Tigris); the DB stores paths.

## File tree

```
.
├── SPEC.md, ARCH.md, TASKS.md, CLAUDE.md
├── .context/
├── e2e/browser-check.ts        # Chrome smoke (IL RTL, NYC, admin)
├── messages/en.json, messages/he.json
├── drizzle/                    # migrations
├── public/uploads/             # local media (gitignored)
├── docs/secrets.md, docs/backups.md
├── scripts/db-console.ts       # safe local DB REPL (auto-backup, prod guard)
├── .github/workflows/backup.yml
├── fly.toml, Dockerfile
├── openapi/v1.yaml
└── src/
    ├── app/                    # routes as specified (no locale prefix)
    │   └── api/v1/             # agent API: read routes + scoped write routes
    ├── i18n/                   # next-intl request config
    ├── lib/
    │   ├── db/                 # drizzle schema + client
    │   ├── scoring.ts          # pure scoring, no I/O
    │   ├── mutations.ts        # shared write logic: admin UI + agent API both call this, never raw SQL
    │   ├── backup.ts           # SQLite snapshot/upload/retention/restore
    │   ├── sheets.ts           # Form response sync
    │   ├── calendar.ts         # Google Calendar
    │   ├── tokens.ts           # magic links
    │   ├── agent-auth.ts       # keys, scopes, idempotency, rate limiting
    │   └── media.ts
    └── components/
```

Do not add new top-level folders without updating this file.

## Components

- **Admin** — cookie session from `ADMIN_PASSWORD`. Seasons dropdown scopes all staff screens (`seasonId` query or cookie; default latest `startsAt`).
- **Guest/host** — token in URL; scoped to group or dinner.
- **Scoring** — `src/lib/scoring.ts` only; tests in `src/lib/scoring.test.ts`.
- **i18n** — next-intl, `localePrefix: 'never'`, cookie `BMG_LOCALE`.
- **Agent API** — `Authorization: Bearer`; SHA-256 of key stored; prefix shown in Settings. Read routes and scoped write routes (seasons, groups, HostUnits, dinners, polls, memberships). Every write goes through `src/lib/mutations.ts` — the same functions the admin server actions call — so there is exactly one place business rules live. No hard-delete endpoints in v1; only status changes. Writes support an `Idempotency-Key` header (replays the prior response instead of re-applying), a `dryRun` body flag (runs for real inside a transaction that's always rolled back, via `withDryRunRollback`), and a simple per-key in-memory rate limit.
- **Backups** — `src/lib/backup.ts`. App-level logical backups (SQLite `.backup()` snapshot to Tigris, with local-disk fallback) on top of Fly's own volume snapshots. Manual, pre-write (before locking memberships or a poll), and scheduled (GitHub Actions hitting `POST /api/v1/admin/backup` with a `backup:trigger`-only key) triggers. Admin-only restore with an integrity check before swap. See `docs/backups.md`.

## Data model

See SPEC. Core tables: Season, Person, Signup, Group, Membership, HostUnit, HostUnitMember, Dinner, Ballot, Poll, PollOption, PollVote, Media, Token, Acquaintance, AgentKey, AuditLog, Backup, IdempotencyKey.

Street address lives on Person (from Form) and is copied onto Dinner when the HostUnit is assigned.

## Stack

TypeScript, Next.js, Tailwind, next-intl, Drizzle + better-sqlite3, Vitest, Fly.io.
