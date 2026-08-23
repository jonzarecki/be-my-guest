# Tech Context

## Stack

- Language: TypeScript
- Framework: Next.js App Router
- UI: Tailwind CSS
- i18n: next-intl (`messages/en.json`, `messages/he.json`)
- DB: Drizzle + SQLite (`better-sqlite3`), Fly volume
- Tests: Vitest
- Deploy: Fly.io
- Signup source: Google Form response sheet (read-only)
- Calendar: Google Calendar API as org account
- Admin auth: `ADMIN_PASSWORD` cookie
- Guest auth: magic-link tokens

## Key Technical Decisions Pending

- Tigris vs volume for production photos (v1 uses volume / local `public/uploads`)
- Google auth: service-account JSON env vs OAuth refresh (env shape supports SA JSON)
