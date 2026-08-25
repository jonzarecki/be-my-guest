# Backups

Two layers, in order of how far back they can reach:

1. **Fly volume snapshots** — Fly automatically snapshots the `bmg_data` volume daily, with a few days' retention (see `fly volumes list` / `fly volumes snapshots list`). This is the disaster-recovery floor: if the whole volume is lost, restore from a Fly snapshot. We don't manage this; it's Fly's default behavior on volumes.
2. **App-level logical backups** (`src/lib/backup.ts`) — a consistent SQLite snapshot taken with `better-sqlite3`'s online `.backup()` API (safe to run against a live WAL-mode database; never a raw file copy, which can grab a torn page mid-write), uploaded to Tigris (or a local fallback directory in dev), with metadata in the `backups` table. This layer is what the app, admins, and agents actually interact with day to day.

## When a backup happens

- **Manual** — "Backup now" button in `/admin/settings`.
- **Pre-write** — automatically, before any admin action or agent write that would be painful to redo by hand: locking group memberships (`lockGroup`), locking a date poll and assigning a host (`lockPoll` / `POST /api/v1/polls/:id/lock`). See `snapshotBeforeRiskyChange` in `src/app/actions.ts`.
- **Scheduled** — `.github/workflows/backup.yml` calls `POST /api/v1/admin/backup` every 6 hours, authenticated with an agent key scoped to `backup:trigger` only.
- **Dev console** — `npm run db:console` (`scripts/db-console.ts`) always backs up before opening a write-capable handle.

A backup failure never blocks the primary action — it's logged to stderr and the action proceeds. Losing the ability to back up temporarily is preferable to blocking a season admin from running the club.

## Retention

Pure, tested policy in `selectBackupIdsToKeep` (`src/lib/backup.ts`):

- Everything from the last 7 days is kept.
- Between 7 and 37 days old, at most one backup per calendar day is kept.
- Older than 37 days is pruned.

Pruning runs after every `createBackup()` call.

## Restoring

Admin-only, in `/admin/settings` — **never exposed through the agent API**, given the blast radius of overwriting the whole database. Restoring:

1. Downloads the chosen backup.
2. Runs `PRAGMA integrity_check` on the downloaded file before touching anything live.
3. If it checks out, atomically copies it over the live SQLite file.
4. **You must restart the Fly machine (or local dev server) afterwards.** `better-sqlite3` holds an open handle to the old file in memory; the running process won't see the swap on its own.

If the integrity check fails, nothing is touched and the UI reports the failure.

## Storage configuration

Set via `fly storage create`, which provisions a Tigris bucket and sets `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, and `BUCKET_NAME` as Fly secrets. See `docs/secrets.md`. Without these set, backups still work but only write to `BACKUP_LOCAL_DIR` on local disk — fine for development, not sufficient for production (the Settings page shows a warning when this is the case).
