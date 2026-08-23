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
├── docs/secrets.md
├── fly.toml, Dockerfile
├── openapi/v1.yaml
└── src/
    ├── app/                    # routes as specified (no locale prefix)
    ├── i18n/                   # next-intl request config
    ├── lib/
    │   ├── db/                 # drizzle schema + client
    │   ├── scoring.ts          # pure scoring, no I/O
    │   ├── sheets.ts           # Form response sync
    │   ├── calendar.ts         # Google Calendar
    │   ├── tokens.ts           # magic links
    │   ├── agent-auth.ts
    │   └── media.ts
    └── components/
```

Do not add new top-level folders without updating this file.

## Components

- **Admin** — cookie session from `ADMIN_PASSWORD`. Seasons dropdown scopes all staff screens (`seasonId` query or cookie; default latest `startsAt`).
- **Guest/host** — token in URL; scoped to group or dinner.
- **Scoring** — `src/lib/scoring.ts` only; tests in `src/lib/scoring.test.ts`.
- **i18n** — next-intl, `localePrefix: 'never'`, cookie `BMG_LOCALE`.
- **Agent API** — `Authorization: Bearer`; SHA-256 of key stored; prefix shown in Settings.

## Data model

See SPEC. Core tables: Season, Person, Signup, Group, Membership, HostUnit, HostUnitMember, Dinner, Ballot, Poll, PollOption, PollVote, Media, Token, Acquaintance, AgentKey, AuditLog.

Street address lives on Person (from Form) and is copied onto Dinner when the HostUnit is assigned.

## Stack

TypeScript, Next.js, Tailwind, next-intl, Drizzle + better-sqlite3, Vitest, Fly.io.
