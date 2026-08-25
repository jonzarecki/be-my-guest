# SPEC — Be My Guest

Dinner-club matching and operations for **Be My Guest / בואו לאכול עם חברים**. Groups of people who do not already know each other host one another for invested dinners. Scores cover food, plating (*hagasha*), hospitality, and general impression.

Product starts at **season 9** (Israel) plus **NYC**. Do not migrate seasons 1–8.

## Brand

Only **Be My Guest** / **בואו לאכול עם חברים**. Ignore invented names from mock images.

## Goals

- Run multiple live seasons in one app (e.g. Israel Hebrew RTL `Asia/Jerusalem`, NYC English LTR `America/New_York`).
- Keep **Google Forms** as signup. The app **reads the response sheet**; it does not replace the Form.
- Group, poll dates, host logistics, score dinners, reveal winners in admin.
- WhatsApp stays the hallway. The app is the clipboard (paste kits, not a send-bot).

## Out of v1

WhatsApp send-bot, Instagram, alumni rematch, historical season import, in-app Form builder, guest email (except Google Calendar invites), push notifications, locked-down staff silos.

## Locales

- Catalogs: `messages/en.json`, `messages/he.json`. No user-facing strings in components.
- First paint uses season `defaultLocale`. Guest/host language switcher writes a cookie.
- `html lang` and `dir="rtl"` only when locale is `he`.
- Dates/times use season `timezone`. User-entered content is stored as written.

## Screens

| Route | Who | Job |
| --- | --- | --- |
| `/admin` | Staff | Season home: Seasons dropdown (default latest), group table, group-admin picker |
| `/admin/registration` | Staff | Form response sheet view (refresh) |
| `/admin/placement` | Staff | Form rows → groups; assign group admin; lock memberships |
| `/admin/groups/:id` | Staff | Group ops: dinners, ballots, photos, calendar, reveal, WA paste kit |
| `/admin/settings` | Staff | Form IDs, calendar, season admins, agent API keys |
| `/g/:group` | Guest | Day-of card, poll, menu, calendar, gallery, score CTA |
| `/host/:dinner` | Host | Address from Form (read-only), time + access notes, diet list, attach menu |
| `/rate/:dinner` | Guest | Four 1–10 axes; no edit after submit |

Staff UI is **open**: anyone with `ADMIN_PASSWORD` can open the season. **Season admin** and **group admin** are who is on the hook, not permission walls. Guests use magic links, never passwords.

Host completeness pills: time / menu / access — never “missing address”. Address is required on the Form and copied to the hosting person.

Diet is **per-person free text**, not vegan/gluten chips.

## Scoring

Gradee is a **HostUnit** (single or couple), not a Person. Per-grader non-zero marks scaled so their mean is **7**. Headline mix **0.2 food + 0.2 hagasha + 0.2 hospitality + 0.4 general**. Couples submit twice (each partner grades). No self-score. No overwrite.

Must match `yahel1/bemyguest-il` behavior; tests lock the formula.

## Calendar

When a date locks, create/update a Google Calendar event on the **Be My Guest org account** and invite guest emails. `.ics` only if a guest has no email.

## Notifications (v1)

Email **group admins only**. Triggers: host incomplete within N days, poll missing votes (digest), date locked, dinner done with missing ballots, new signup if the recipient is also a season admin.

## Agent API

Versioned `/api/v1`. Hashed keys `bmg_live_…`, scopes, optional season allowlist, rate limit, audit, revoke in Settings. Magic links are not agent credentials. Default new key is read-only.

Write scopes (`groups:write`, `dinners:write`, `media:write`, `seasons:write`, `backup:trigger`) let an agent do the same season-bootstrap work a human admin does — pair HostUnits, open a date poll, lock it (which also assigns the host from whoever voted `can_host`), create dinners, place signups into groups, create/edit seasons, trigger a backup — through the same shared mutation layer the admin UI uses (`src/lib/mutations.ts`), never raw SQL. No hard deletes. Writes require an `Idempotency-Key` header for safe retries, support a `dryRun` flag that runs for real and rolls back, and are rate-limited per key.

## Backups

App-level SQLite snapshots (manual, pre-write, scheduled) on top of Fly's own volume snapshots. See `docs/backups.md`. Restore is admin-UI only, never agent-reachable, and requires a process restart afterward.

## Success

A season admin can sync a Form, place a group, lock a night, host can attach a menu, guests can rate, admin can reveal a winner — in Hebrew RTL and English LTR with correct timezones.
