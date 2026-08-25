# Environment

Copy to `.env.local` (gitignored). Never commit real values.

```
ADMIN_PASSWORD=
DATABASE_URL=file:./data/bmg.sqlite
UPLOAD_DIR=./public/uploads
GOOGLE_SHEETS_SA_JSON=
GOOGLE_CALENDAR_SA_JSON=
GOOGLE_CALENDAR_ID=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_ENDPOINT_URL_S3=
BUCKET_NAME=
BACKUP_LOCAL_DIR=./data/backups
```

`GOOGLE_*_SA_JSON` is the full service-account JSON as a single-line string, or a path to a gitignored file.

`AWS_*` / `BUCKET_NAME` are Tigris (Fly's S3-compatible object store) credentials for [backups](backups.md). Without them, `src/lib/backup.ts` falls back to writing backup files under `BACKUP_LOCAL_DIR` on local disk — fine for dev, not for production (the whole point is surviving disk loss). Provision with `fly storage create` — do not invent these values.

## Local

`.env` / `.env.local`

## GitHub Actions

Set with `gh secret set NAME` (values are not stored in git):

- `ADMIN_PASSWORD` (optional e2e)
- `FLY_API_TOKEN` (deploy)
- `GOOGLE_SHEETS_SA_JSON` (only if CI syncs the Form sheet)

Registering an empty secret is not supported; set them when you have values.

CI workflow file: [github-ci.md](github-ci.md). Enable `.github/workflows/ci.yml` after `gh auth refresh -s workflow`.

## Fly.io

```
fly secrets set ADMIN_PASSWORD=...
fly secrets set GOOGLE_SHEETS_SA_JSON=...
fly secrets set GOOGLE_CALENDAR_SA_JSON=...
fly secrets set GOOGLE_CALENDAR_ID=...
fly storage create   # provisions a Tigris bucket and sets AWS_*/BUCKET_NAME secrets for you
```

Agent API keys are created in `/admin/settings` and stored hashed in SQLite. Do not put them in git or GitHub secrets.

## Scheduled backups (GitHub Actions)

`.github/workflows/backup.yml` calls `POST /api/v1/admin/backup` on a schedule. It needs two more GitHub Actions secrets, set once Tigris and a dedicated agent key exist:

- `BMG_BASE_URL` — e.g. `https://be-my-guest.fly.dev`
- `BMG_BACKUP_AGENT_KEY` — an agent key minted in `/admin/settings` with **only** the `backup:trigger` scope (least privilege; this key can do nothing else)

The workflow skips itself (exit 0) if either secret is missing, so it's safe to merge before they're set.
