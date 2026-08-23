# Be My Guest / בואו לאכול עם חברים

A home-hosted dinner competition, modeled on *Come Dine With Me*: groups of people who do not already know each other host one another for four invested dinners (starter, main + side, dessert, drinks). Scores cover food, plating (*hagasha*), and hospitality. Format tracks: **יחידים+** (solo hosts, optional +1 helper) and **זוגות**. Constraint: the group should not already know each other.

Run since 2022. Season 8 (2026) is the current Drive folder. Co-run with Yahel; shared ops account `dinewith.il@gmail.com`. Instagram: [@bemyguest_il](https://www.instagram.com/bemyguest_il).

## Canonical sources (do not duplicate blindly)

Drive root: [בואו לאכול עם חברים שלי](https://drive.google.com/drive/folders/17TU3265zYA_9UHXEorvzDwQlCpJiWo9_)

| What | Where |
| --- | --- |
| Format (living doc) | [בואו לאכול עם חברים שלי - הפורמט](https://docs.google.com/document/d/1rujfaJl_bDaEQjux-3Xz6Dolxun71QjRDv74o5IcaWQ/edit) |
| Ops methodology 2.0 | [מתודולוגיה 2.0](https://docs.google.com/document/d/1or_3cE-Pdao_E62vpS8ybwXM1VtTjD4ucqE3o9v6IIY/edit) |
| Group concepts | [קונספטי קבוצות](https://docs.google.com/document/d/1MQRiuvoj_4tGHtaR8uVzogu9aMpU9jw2uZ8ihHVigRA/edit) |
| Grades (s5–s8) | [bemyguest_grades](https://docs.google.com/spreadsheets/d/1Op27iRI7RSgTm0hbj8N46GqNYmuc2Ivtq9c_n2vv-aw/edit) |
| Season 8 signup + grouping | [BeMyGuest-season8](https://docs.google.com/spreadsheets/d/1UexQO2Uf3fW-3SoTVH8Fuv8CUm7ACyl05gBWePa7beo/edit) (`תגובות לטופס 1`, `FINAL`, `streamlit`) |
| Scoring app (2022, Streamlit) | https://github.com/jonzarecki/dinewith-final-grades |

Per-season folders exist for עונות 1–8. Signup is a Google Form; scores land in `bemyguest_grades` via the `be-my-guest-grade-calculator` service account. WhatsApp groups (per group + per season) and a Google Photos album are part of the runbook, not stored in this repo yet.

## This repo (season 9+)

TypeScript Next.js app: admin grouping/ops, guest/host magic links, scoring, Hebrew + English. Historical Drive sheets above are **reference**, not imported.

```bash
cp .env.example .env.local
npm install && npm run db:seed && npm run dev
```

Secrets: [docs/secrets.md](docs/secrets.md). Do not commit GCP JSON.

## Scoring (from the Streamlit app)

Three axes: `food`, `hagasha` (plating/presentation), `hospitality`. Per-grader scores are normalized so each grader’s non-zero marks sum as if they averaged 7, then totaled across graders. Couples are scored as a host unit; both partners still grade.

## Season ops loop (from methodology 2.0)

1. Prospect survey (emails/phones) → date alignment → announce groups.
2. WhatsApp groups + Streamlit grade server + shared Photos album.
3. During: 4-day dinner reminder; day-before menu in the group + Instagram story; host photo at the start; score nudges; album + story (avoid over-tagging people).
4. After: album reminder; photos to the season group; winner announcement from Streamlit; winners photo.
5. Desired later: a local WhatsApp nag-bot driven by `bemyguest_group_details.xlsx`.
