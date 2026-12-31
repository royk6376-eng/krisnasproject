# BengalAssist

**One Platform. Endless Possibilities.** — a free, mobile-first, multilingual
(Bengali · Hindi · English) platform with 21 integrated modules for everyday
life in India, starting with West Bengal.

> **Hosting note (2026-12-31):** `https://krisnasproject.omnexlab.site` is the
> original “Krishna's Projects” hub (legacy Pages from `krisnas-omnexlab`).
> BengalAssist source is preserved in this repo but is **not currently deployed**
> there; `deploy.yml` is manual-only. To host it, use its own repo/domain (or a
> subpath with `basePath`) — never overwrite the hub domain.
- Optional Supabase backend (Postgres + Auth + RLS + Edge Function) turns on
  automatically when `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` are provided at build time. Without them the
  app runs in **demo mode**: accounts, posts and preferences live only in the
  browser's `localStorage`.

## The 21 modules

| # | Module | What it does |
|---|--------|--------------|
| 01 | BengalAssist AI Assistant | Ask about schemes, jobs, scholarships, forms, bills and the platform; offline helper when no AI provider is connected |
| 02 | SkillSwap | Offer/request skills, connect with nearby people |
| 03 | Proofly | Request a platform verification badge; admin reviews. Not a government certificate |
| 04 | NeedRadar | Post local needs, upvote demand signals, spot opportunities |
| 05 | CloneCraft | Create outlines, copy and templates for digital products |
| 06 | TimeCapsule | Write letters to your future self; private unless shared |
| 07 | LostLink | Lost & found board with contact requests |
| 08 | ReverseWorld | Ask questions, collect community answers and sources |
| 09 | WhatIf | Scenario simulator with outcomes and pros/cons |
| 10 | DreamMap | Goal planner with milestones, tasks and progress |
| 11 | ParallelMe | Compare two life/career paths side by side |
| 12 | ObjectIQ | Identify objects from a photo (TensorFlow.js + MobileNet in the browser) |
| 13 | ThenAndNow | Past vs present photo comparisons |
| 14 | BillBachao | Paste bill text for a plain-language breakdown and odd-fee flags |
| 15 | ScamLens | Check suspicious messages/links without opening them |
| 16 | RefundRadar | Track refund/complaint cases and draft messages |
| 17 | AcheNaki | Local product & service finder |
| 18 | LineFree | Digital queues/tokens and appointment slots |
| 19 | KachraCash / AgainBazar | Reuse marketplace for old items |
| 20 | FormRakshak | Photo/signature size checker (local only) + application checklist & deadline tracker |
| 21 | Smart Services Hub | One dashboard: search, bookmarks, notifications, activity, recommendations, help |

## Tech stack

- Next.js 16 (App Router, `output: "export"` static export) + React 19 + TypeScript
- Tailwind CSS v4 (CSS-first `@theme` tokens in `app/globals.css`)
- Lucide icons, glassmorphism component system (`components/ui.tsx`)
- Supabase: Postgres, Auth, Row Level Security, Edge Function `ai`
- GitHub Actions + GitHub Pages for hosting and deployment
- PWA: manifest, icons, service worker for offline-friendly shell

## Local development

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build      # static site in out/
npm start          # serve out/ locally
```

Demo mode needs no environment variables. To use Supabase locally, create
`.env.local` (never commit it):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
NEXT_PUBLIC_ADMIN_EMAILS=you@example.com
NEXT_PUBLIC_SITE_URL=https://krisnasproject.omnexlab.site
```

## Repository layout

```
app/                    Routes (static export; trailingSlash: true)
  page.tsx              Homepage
  tools/page.tsx        All modules with search & category filter
  tools/[slug]/page.tsx One static page per module
  assistant/            AI assistant page
  login/ dashboard/ admin/ search/
  about/ privacy/ terms/ contact/ not-found.tsx
components/             Shell, shared UI, ItemBoard, module components
lib/                    modules registry, i18n, auth, store (dual-mode), AI, utils
public/                 Icons, manifest, sw.js, robots.txt, sitemap.xml, images
supabase/schema.sql     Tables, RLS, triggers (run once in Supabase)
supabase/functions/ai/  Optional AI proxy Edge Function
.github/workflows/      deploy.yml (Pages build) + domain-watch.yml (kept)
docs/DEPLOYMENT.md      Full deployment and operations guide
index.html              Original hub page, kept for the domain-watch flow
```

## Data & privacy

- Demo mode stores everything in `localStorage` on the device.
- Supabase mode uses Row Level Security: community boards are public, while
  personal modules (DreamMap, FormRakshak, TimeCapsule, CloneCraft, saved
  analyses, Proofly requests) are visible only to their owner and admins.
- Profile role/verification columns are protected by triggers against
  self-promotion.
- Never enter OTPs, UPI PINs, passwords, card numbers or Aadhaar/PAN numbers.
- See `/privacy` and `/terms` on the site.

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the
static export and deploys it to GitHub Pages. See
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the one-time setup (Pages build
type, custom domain, Supabase project, Edge Function secrets, admin promotion).

## Founder portrait

The homepage looks for `public/images/owner-portrait.png` and falls back to a
labelled placeholder (`public/images/owner-portrait.svg`) until the founder's
own portrait is added. See `public/images/README.md`.
