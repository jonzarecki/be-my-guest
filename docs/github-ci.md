# GitHub Actions CI (not in `.github/workflows` yet)

The GitHub token used to publish this repo lacked the `workflow` scope, so Actions
could not be pushed. After `gh auth refresh -s workflow`, copy this file to
`.github/workflows/ci.yml` and push.

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run typecheck
```

Then set secrets (values never belong in git):

```bash
gh secret set FLY_API_TOKEN
# optional:
gh secret set ADMIN_PASSWORD
gh secret set GOOGLE_SHEETS_SA_JSON
```
