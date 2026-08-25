## Learned User Preferences

- Approve a plan before scaffolding or implementing; do not start cookiecutter or code until the plan is accepted.
- Run operations and scores in a dedicated admin UI, not by browsing Google Sheets. Keep Google Forms for registration and treat the response sheet as read-only intake.
- Do not keep compatibility with old dinner-club seasons; the product starts at season 9.
- Ship the app multilingual (Hebrew and English) for Israel plus an upcoming NYC season.
- Hosts do not plan menus in the app; do not design host desktop UX around menu planning.
- Create dinner calendar events from the Be My Guest Google account so guests share one club calendar.
- In plans, each screen should link directly to its mock; iterate the live UI until it is close to those mocks, and walk through screens in a demo-able state so the user can correct.
- Use WhatsApp guest and admin group conversation types as a source for product features and admin flows.
- Host addresses come from registration and are always present; do not treat address as an optional host-entered field.
- Admin is scoped by season and by group; the admin UI uses a top-left seasons dropdown defaulting to the latest season.
- Include a way for the club to add photos of each dinner.
- Provide a scoped, authenticated agent API; do not expose an unauthenticated public agent API.

## Learned Workspace Facts

- This repo manages Be My Guest (בואו לאכול עם חברים), a dinner-club matching and operations product.
- Historical seasons live in Google Drive sheets and older GitHub repos; this app is not a migration of those seasons.
- Guest UX is mobile-first; hosts and admins need both phone and PC screens.
- Hebrew RTL remains the default guest-facing locale; English is required for NYC.
- Signup stays in Google Forms; grouping/placement after registration is an in-app admin job.
- Yahel’s `bemyguest-il` Streamlit app is scoring and UX reference only; this stack is Next.js with SQLite on Fly.io.
- Brand copy is only Be My Guest / בואו לאכול עם חברים; ignore invented names from early mocks.
