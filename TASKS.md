# Tasks

## Completed

- [x] Research Drive, Yahel Streamlit app, WhatsApp ops patterns
- [x] Product plan (multi-city, Form signup, admin IA, agent API)
- [x] AI-native cookiecutter project docs
- [x] Public GitHub plumbing (.env.example, docs/secrets.md)
- [x] Next.js scaffold, Drizzle, Fly, media storage
- [x] Scoring formula + tests
- [x] Registration sync + placement
- [x] Group page, host home, calendar, diet list
- [x] Rate + ballot inbox + reveal
- [x] next-intl en/he
- [x] Agent API + OpenAPI
- [x] Agent API write endpoints (seasons/groups/host-units/dinners/polls/memberships) with idempotency keys, dry-run, rate limiting
- [x] Shared mutation layer (`src/lib/mutations.ts`) for admin UI + agent API; season-bootstrap admin controls (pair host unit, add dinner, open poll)
- [x] App-level SQLite backups (Tigris + local fallback), retention, admin-only restore, scheduled GitHub Action

## In Progress

- [x] Browser verification (Chrome smoke: HE RTL, EN LTR, NYC 7:30, host address, rate lock, admin) + Fly notes

## Backlog

- [ ] Group-admin email notifications
- [ ] Tigris for photo/menu uploads too (currently only backups use Tigris; media still lives on the Fly volume)
- [ ] Real Google Sheets/Calendar credentials in Fly secrets
- [ ] `fly storage create` for production + set `BMG_BASE_URL` / `BMG_BACKUP_AGENT_KEY` GitHub secrets for scheduled backups
- [ ] Wire `acquaintances` table into placement (currently schema-only, unused)

## Follow-up Ideas

- [ ] WhatsApp send-bot
- [ ] Guest email besides Calendar
- [ ] Instagram / marketing
- [ ] Alumni rematch
- [ ] Import historical seasons 1–8 (explicitly out of v1)
