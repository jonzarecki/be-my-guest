# Environment

Copy to `.env.local` (gitignored). Never commit real values.

```
ADMIN_PASSWORD=
DATABASE_URL=file:./data/bmg.sqlite
UPLOAD_DIR=./public/uploads
GOOGLE_SHEETS_SA_JSON=
GOOGLE_CALENDAR_SA_JSON=
GOOGLE_CALENDAR_ID=
```

`GOOGLE_*_SA_JSON` is the full service-account JSON as a single-line string, or a path to a gitignored file.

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
```

Agent API keys are created in `/admin/settings` and stored hashed in SQLite. Do not put them in git or GitHub secrets.
