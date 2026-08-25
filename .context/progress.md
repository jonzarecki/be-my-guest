# Progress

## Session 1 — Cookiecutter + v1 app

- Added SPEC.md, ARCH.md, TASKS.md, CLAUDE.md, .context memory bank.
- Did not overwrite README.md, AGENTS.md, or existing .claude / .cursor rules.
- Scaffolded Next.js, Drizzle/SQLite, next-intl, Vitest, Fly Dockerfile/volume notes.
- Ported scoring (normalize-to-7, 0.2/0.2/0.2/0.4 mix, HostUnit ranking) with tests.
- Admin: login, season home, registration demo sync, placement, group ops, settings + agent keys.
- Chrome smoke and UI audit: RTL copy, formatted admin times, i18n leftovers, poll vote update, season-locale cookie.
- Visual pass: paper/terracotta cards, Heebo + Fraunces, guest/host/rate shells, admin table/KPI chrome.
- Design pass 2: guest hero time, poll vote highlight, 5×2 score pad, file drop labels, admin nav + mobile group cards.
- Design pass 3: layouts aligned to plan mocks (calendar tile, score circles, host checklist, admin sidebar + 3-col ops).
- Brand images in `public/brand/` (logo, table, pebbles, hero, empty gallery) wired into chrome, guest, host, home, login.
- Browser debug pass: removed `encType` on server-action file forms, native admin nav `<a>` links, season home table from `md`, empty groups hidden on home, group title i18n, score circles fill the row.
- Mock alignment: centered guest titles, always-on menu outline, diet in a card, rate warning icon, stacked sidebar brand, season-home phone cards + table columns, group-ops timeline and calendar tool row.
- Mock pass 2: guest day-of card without score CTA, overlay language switcher, host two-column on large screens, phone admin as group-management cards (KPIs desktop-only).
- Mock pass 3: centered 3-col guest header; Hebrew IL admin screenshots (sidebar on the right); season titles עונה 9 • ישראל / NYC 2026.
- Mock pass 4: guest first screen is day-of + diet (poll/photos behind details); desktop groups table has no extra Open column; group-ops reveal sits in a locked card.
- Mock pass 5: guest extras (score / poll / photos) in one chevron card; dinner rows prefixed מארח/ת; restored missing `backToGroups` copy.
- Mock pass 6: host first screen is address + menu + attach/save; time and access sit under “Time and access”.
- Mock pass 7: season-home table headers match the PC mock (next host, form address); phone cards use “המפגש הבא”.

- Mock pass 8: guest extras behind one “more” row; host first card is address+menu only; rate cloche divider; Hebrew rate shot via unsubmitted Tamar dinner; admin season dropdown uses named titles; phone admin nav in a hamburger; group-ops missing count as a terracotta chip.
- Mock pass 9: guest first viewport is day-of + diet; host first viewport is brand + two pills + attach/save (time/access and diet one scroll down). Live folds compared to v2/ops PNGs.
- Mock pass 10: IL seed uses Hebrew names, diets, and addresses; five IL groups on season home; rate circles start empty until tap.

- Mock pass 11: given names on diet lists, 19:30 / תל אביב-יפו on the IL day-of card, rate submit stays terracotta, group-ops gallery/calendar copy, phone admin wordmark.

- Mock pass 12: IL diet list order matches the guest mock; phone group cards use “חסרים ציונים” / “חסר מנהל”; group-ops title centered.

- Mock pass 13: lighter cream ground, Hebrew display face (Frank Ruhl Libre), outlined score circles, wine-glass hospitality icon.
- Mock pass 14: rate “me/hosts” use given names; group-ops dinner dates are numeric; date poll sits under a collapsed סקר so the timeline matches the PC mock.

- Mock pass 15: guest menu outline at full contrast; group-ops “who missing” without a jumping ?; paste kit in mock diet order; ops header uses given names.

- Mock pass 16: rate 1–10 stay circular; phone admin hamburger on the visual left; group-ops title “ניהול • קבוצה n” and back on the start edge; missing names stay behind the chip.

- Mock pass 17: guest date line uses a long month and a white calendar tile; phone admin meetings include the year; group-ops poll sits under “show all dinners”; missing column has a people/form mark.

- Mock pass 18: seasons dropdown pinned to the physical top-left; rate divider is grapes; group-ops header can reassign the group admin without leaving the page; missing list includes rate links.

- Visual-match audit (live `/tmp/bmg-browser-shots` vs plan + five canonical PNGs): guest day-of+diet, rate empty circles, host address/menu fold, season-home table/phone cards, and group-ops 3-col chrome match. Plan chrome kept where mocks conflict (language switcher, 4 nav items, Form address, WhatsApp paste kit). Overlay on group ops is gone.

- Deployed to Fly.io: https://be-my-guest.fly.dev/ (`iad`, volume `bmg_data`, `ADMIN_PASSWORD` secret). Seeded SQLite copied onto the volume.

- Admin default season follows the UI locale (`he` → IL even if NYC starts later). Group-ops gallery expands to photos (or empty art). Revealed scores print once in the ranking list; the lock card only holds unrevealed dinners.

## Session 2 — Design review pass ("generic AI vibe" fixes)

- Button/card hierarchy: added real hover/press feedback (`transition`, `active:scale-[0.97]`, hover shadow lift) to `.bmg-btn*` and a new `.bmg-card-hover` instead of static color-swap-only buttons.
- Login screen: replaced the empty centered-card scaffold with a pebbles-texture background and the (previously unused) `shadow-card` token to make the auth card feel bespoke.
- Host wayfinding: added an olive "מארח/ת הערב" badge and olive top-accent on host screens so host mode reads differently from guest/admin (previously all terracotta, indistinguishable).
- Rate scoring: 1–10 circles now ramp color on selection (terracotta-deep low → terracotta mid → olive-deep high) via `scoreCircleClass` in `src/components/ui.tsx`, with a press-scale animation. Tested in `ui.test.ts`.
- Diet lists (guest + host): new `.bmg-panel-tint` warm panel with dashed dividers instead of a plain white card, to feel less like a spreadsheet row.
- Admin season-home table: rows needing attention (missing group admin, dinner within 7 days) get a subtle tint instead of uniform white rows.
- Icon badges: rating axes (food/hagasha/hospitality/general) now each get a distinct accent color instead of an identical terracotta-deep circle; the admin phone group-card people icon is tinted (not solid) to match the KPI treatment, freeing solid terracotta for true emphasis.
- Group-ops 3-column board: "dinners" and "tools" column headers are now a calm ink bar (`.bmg-col-head-muted`) so the urgent "missing scores" column (still terracotta) reads as the one that needs attention, instead of three identically loud headers.
- Root `/` page: guests never land here in normal use (they get token-gated `/g`, `/host`, `/rate` links via WhatsApp/calendar), but the page previously offered only a big "Admin" button, which read as if the whole site were staff-only. Added guest copy explaining personal links arrive by WhatsApp/calendar, and demoted "Admin" to a small text link.

## Session 3 — Plan/userflow audit

Audited every flow in the v1 plan against the real code (not just screens). Biggest finding, **not yet fixed**: `hostUnits`, `dinners`, and `polls` are only ever created by `seed.ts` — there is no admin action anywhere to pair HostUnits, open a date poll, or create a Dinner for a real (non-seeded) group, and `lockPoll` doesn't set the host from `can_host` votes as the plan specifies. This blocks running a real new season end-to-end; needs a dedicated implementation pass.

Fixed this session (user picked these two out of the audit):
- Agent key minting had no scope picker and always minted read-only keys — added read/write scope checkboxes to Settings, `sanitizeScopes` in `src/lib/agent-auth.ts` (tested), and the key list now shows each key's granted scopes.
- Registration table now surfaces `whoIKnow` and host `notes` (captured from the Form sync but previously invisible) plus a real status pill (pending/grouped/waitlisted/declined).
- Placement pending cards show city and who-they-know; added waitlist/decline actions (`setSignupStatus`) and collapsible "Waitlisted"/"Declined" sections with a way back to pending — previously only `pending → grouped` existed.

Still open from the audit (not requested yet): `acquaintances` table is completely unused (no UI reads/writes it); Settings has no locale/timezone editing; the "Notifications (v1)" email-digest section of the plan has no implementation at all.

## Session 4 — Agent DB writes with backups

Implemented the plan at `.cursor/plans/agent_db_writes_with_backups_fba7f05f.plan.md` end to end. This also fixes Session 3's biggest finding (no way to create HostUnits/dinners/polls outside `seed.ts`).

- **Shared mutation layer** (`src/lib/mutations.ts`): `createSeason`, `updateSeason`, `createGroup`, `placeSignup`, `createHostUnit` (validates singles=1/couple=2 people, all must be group members), `createDinner` (copies address from the host person, per the plan rule), `updateDinner`, `createPoll`, `lockPollAndAssignHost` (now actually sets the host from whoever voted `can_host` on the winning option — the gap found last session). `withDryRunRollback` runs a mutation for real inside a transaction that's always rolled back. Both `src/app/actions.ts` (human admin UI) and the agent API call these — never raw SQL in either place. Tested in `src/lib/mutations.test.ts`.
- **Human admin UI closes the bootstrap gap too**: group-ops page has a new "Host units" panel to pair a HostUnit from unassigned group members, add a dinner from a host unit that doesn't have one yet, and open a date poll — so a real (non-seeded) season can actually be run now, not just the demo data.
- **Backups** (`src/lib/backup.ts`, `docs/backups.md`): SQLite online `.backup()` snapshots uploaded to Tigris (local-disk fallback when Tigris env vars aren't set — dev-safe, warned about in Settings). Pure, tested retention policy (7 days full, then 1/day for 30 days, then pruned). Triggers: manual ("Backup now" in Settings), pre-write (before locking group memberships or a poll), scheduled (`.github/workflows/backup.yml` → `POST /api/v1/admin/backup`, minimal `backup:trigger` scope). Restore is admin-UI only, never agent-reachable — downloads, runs `PRAGMA integrity_check`, swaps the file, requires a manual process restart afterward (documented, not automated, since Node holds an open handle).
- **Agent API write endpoints**: `POST/PATCH /seasons[/:id]`, `POST /seasons/:id/groups`, `POST /groups/:id/host-units`, `POST/PATCH /groups/:id/dinners` & `/dinners/:id`, `POST /groups/:id/polls`, `POST /polls/:id/lock`, `POST /memberships`, `POST /admin/backup`. Shared plumbing in `src/app/api/v1/_write.ts`: scope check, per-key rate limit (in-memory token bucket, single-instance), `Idempotency-Key` header (replays prior response; conflicts on a reused key with a different body), `dryRun` body flag (via `withDryRunRollback`), audit-log entries with the request+result as `meta`. No hard-delete endpoints. New scopes `seasons:write` and `backup:trigger` (Settings scope-picker already supports arbitrary write scopes from last session). Integration-tested in `src/app/api/v1/write-routes.test.ts` (scope 403, seasonIds-allowlist 403, dry-run persists nothing, idempotency-key replay).
- **Local dev safety**: `npm run db:console` (`scripts/db-console.ts`) opens a REPL with `db`/`raw`/`mutations`/`queries` in scope, always backs up first, and refuses to target a `/data/...` (production-shaped) path unless `CONFIRM_PROD=1`.
- Docs: `docs/backups.md` (new), `docs/secrets.md`, `.env.example`, `ARCH.md`, `SPEC.md`, `TASKS.md`, `openapi/v1.yaml` all updated.

Not done (real infra, needs you): `fly storage create` to actually provision Tigris in production, and setting the `BMG_BASE_URL` / `BMG_BACKUP_AGENT_KEY` GitHub Actions secrets for the scheduled workflow. Both are safely no-ops until then (local-disk fallback; workflow skips itself).

