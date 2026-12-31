# KrisnasProject — progress status

Last updated: 2026-12-31 (UTC)

This file is the in-repo progress record so any new session or Cloud Run can resume
without the owner's phone. Live automated status is kept in the GitHub issue
**“Cloud Runner — KrisnasProject status”** (label `cloud-runner`), refreshed every
30 minutes by `.github/workflows/cloud-runner.yml`.

## Done

- [x] BengalAssist platform built in `royk6376-eng/krisnasproject` (Next.js 16 static
      export, TypeScript, Tailwind v4, 21 modules, bn/hi/en, PWA, demo mode).
- [x] GitHub Pages switched from legacy to the Actions workflow; `deploy.yml`
      publishes `out/` on every push to `main`.
- [x] Custom domain `krisnasproject.omnexlab.site` moved from `krisnas-omnexlab`
      to `krisnasproject`; live site returns 200 with BengalAssist and all 21
      `/tools/<slug>/` pages + assets load.
- [x] Domain automation (`.github/scripts/domain-watch.sh`) targets `krisnasproject`
      for the omnexlab entry and runs in the cloud every 20 minutes.
- [x] Cloud runner added (`.github/workflows/cloud-runner.yml` +
      `.github/scripts/cloud-runner.mjs`): live checks, Pages settings convergence,
      pending-domain status, blocker report, status issue + artifact.
- [x] Supabase schema (`supabase/schema.sql`) and `ai` Edge Function source
      (`supabase/functions/ai/index.ts`) committed, ready to apply.
- [x] Headless-browser E2E run against production: **29/29 steps pass** — language
      switch and persistence, 21 module routes, 404 page, demo login, signup, signin,
      sign out, bookmarks, Proofly request + admin approve + verified badge +
      notification, generic board post/search/status/contact/delete (two users),
      NeedRadar post/vote/delete, LineFree queue/token/serve, Assistant helper
      fallback, search, admin dashboard, mobile layout (no horizontal overflow),
      portrait placeholder fallback; 0 page errors.
- [x] Fixed after E2E: board status toggle now uses each board's own done/open
      labels (`Closed`/`Listed` on AcheNaki) instead of always writing `resolved`;
      founder portrait placeholder is decided at build time so the static HTML
      never shows a broken image before hydration.
- [x] Cloud Runner live: status issue
      [#1](https://github.com/royk6376-eng/krisnasproject/issues/1) updated by
      workflow runs; phone-free resume state for future cloud/agent runs.

## Waiting on owner (external, cannot be done automatically)

- [ ] Connect Supabase: create the project, run `supabase/schema.sql`, set Auth
      redirect URLs, add repository Variables `NEXT_PUBLIC_SUPABASE_URL` and
      `NEXT_PUBLIC_SUPABASE_ANON_KEY` (optional `NEXT_PUBLIC_ADMIN_EMAILS`),
      deploy `supabase/functions/ai` with provider secrets, promote owner to admin.
      Until then the site runs in browser-only demo mode.
- [ ] Add the founder portrait at `public/images/owner-portrait.png` (the site
      currently shows the placeholder `owner-portrait.svg`).
- [ ] GitHub-hosted HTTPS certificate for the custom domain is still being issued;
      Cloud Runner enables `https_enforced` automatically once it exists.
- [ ] Pending free-subdomain registrations are waiting for upstream merges; Domain
      watch finalizes each one automatically once merged and DNS is live.

## How work continues with the phone off

| Workflow | Schedule | What it does |
| --- | --- | --- |
| Deploy BengalAssist | push to `main` | builds + deploys the static site |
| Domain watch | every 20 min | finalizes pending free subdomains on their krisnas-* repos |
| Cloud runner | every 30 min | verifies live site, converges Pages settings, refreshes status issue |

Resume here: read the `cloud-runner` issue, then `docs/DEPLOYMENT.md` and this file.
