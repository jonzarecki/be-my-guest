# Fly.io

1. Install the Fly CLI and log in.
2. `fly apps create be-my-guest` (or pick another name and update `fly.toml`).
3. Create the volume: `fly volumes create bmg_data --size 1 --region iad`
4. Set secrets (see [docs/secrets.md](secrets.md)):

```bash
fly secrets set ADMIN_PASSWORD="..."
# optional Google:
# fly secrets set GOOGLE_SHEETS_SA_JSON='...' GOOGLE_CALENDAR_SA_JSON='...' GOOGLE_CALENDAR_ID='...'
```

5. `fly deploy`
6. SSH once and seed: `fly ssh console -C "node -e \"console.log('run npm run db:seed locally against a copied db, or seed on first boot')\""`

First-boot seed: if `/data/bmg.sqlite` is missing, the app creates an empty schema. Run `DATABASE_URL=file:/data/bmg.sqlite npm run db:seed` from a machine with the app image, or copy a local sqlite file onto the volume.

GitHub Actions can deploy with `FLY_API_TOKEN` (`gh secret set FLY_API_TOKEN`).
