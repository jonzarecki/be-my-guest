# System Patterns

## General Conventions

- Conventional commits
- Strict typing
- Update `.context/progress.md` after completing tasks
- Reference `SPEC.md`

## Naming

- Routes match SPEC: `/admin`, `/g/:group`, `/host/:dinner`, `/rate/:dinner`, `/api/v1`
- Season slugs: `il-9`, `nyc-2026`
- Agent keys: prefix `bmg_live_`, store SHA-256
- Locales: `he` RTL, `en` LTR; `dir` from locale

## Copy

- All UI strings in `messages/`. Do not scatter Hebrew/English in JSX.

## Scoring

- Pure functions in `src/lib/scoring.ts`. Tests must match Yahel Streamlit mix and normalize-to-7.

## Secrets

- Never commit `.env`, `*-sa.json`, `secrets.toml`
