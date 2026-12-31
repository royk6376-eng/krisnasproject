# BengalAssist — Deployment & Operations Guide

> **Important (2026-12-31):** Do **not** deploy this app to
> `krisnasproject.omnexlab.site`. That domain serves the original “Krishna's
> Projects” hub (legacy Pages on `krisnas-omnexlab`). BengalAssist is preserved in
> this repo but currently not hosted; if hosting resumes, use a separate repo and
> domain/subpath instead of overwriting the hub. See `docs/STATUS.md`.

This document covers everything needed to run BengalAssist in production
without the developer's phone: GitHub Pages hosting, the custom domain, the
optional Supabase backend, the AI Edge Function, admin setup and verification.

---

## 1. Architecture

| Layer | Service | Notes |
|-------|---------|-------|
| Frontend | Next.js 16 static export (`out/`) | `trailingSlash: true`, `assetPrefix` set to the canonical site URL in production |
| Hosting | GitHub Pages via Actions (`deploy.yml`) | Free, cloud-hosted; keeps running when the phone is off |
| Domain | `https://krisnasproject.omnexlab.site` | Attached to the `krisnasproject` repo's Pages site |
| Backend (optional) | Supabase (Postgres + Auth + RLS + Edge Functions) | Activated at build time by `NEXT_PUBLIC_SUPABASE_*` variables |
| AI (optional) | Supabase Edge Function `ai` → any OpenAI-compatible API | Falls back to the built-in offline helper when absent |
| Object recognition | TensorFlow.js + MobileNet loaded lazily from CDN | Runs entirely in the browser; no API key or server needed |

**Demo mode vs Supabase mode**

- No `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` at build time
  → the amber demo banner is shown and all accounts, posts, bookmarks,
  notifications and activity live in `localStorage` on the device.
- Both variables present → login, data, RLS and the AI function are used
  automatically; the demo banner disappears.

The repository's original `index.html` and the `Domain watch` workflow are kept
intact. `index.html` is no longer in the published `out/` artifact (the Next
app replaces the root), but it remains on `main` for the domain-watch flow and
as a fallback.

---

## 2. GitHub Pages deployment (one-time switch)

The repo originally used **legacy Pages** (`main` branch, `/` root) which only
served `index.html`. The new site is deployed from GitHub Actions.

1. Push the code to `main`. This triggers **Deploy BengalAssist to GitHub Pages**
   (`.github/workflows/deploy.yml`).
2. If the deploy job fails with a Pages configuration error, switch the build
   type once:

   ```bash
   gh api -X PUT repos/royk6376-eng/krisnasproject/pages \
     -f build_type=workflow
   # or: printf '{"build_type":"workflow"}' | \
   #   gh api -X PUT repos/royk6376-eng/krisnasproject/pages --input -
   ```

3. Re-run the workflow (`gh workflow run deploy.yml --repo royk6376-eng/krisnasproject`)
   or push again. Confirm the run is green and the artifact was deployed.
4. Check that `https://royk6376-eng.github.io/krisnasproject/` returns HTTP 200
   and contains BengalAssist markup. (In production, scripts/CSS are addressed
   from the canonical custom domain, so the custom domain must be live too.)

### Custom domain

The domain `krisnasproject.omnexlab.site` was previously attached to the
`krisnas-omnexlab` repo. To move it to `krisnasproject`:

```bash
# 1. Remove the domain from the old repo
printf '{"cname":null}' | gh api -X PUT repos/royk6376-eng/krisnas-omnexlab/pages --input -

# 2. Attach it to krisnasproject
printf '{"cname":"krisnasproject.omnexlab.site"}' | \
  gh api -X PUT repos/royk6376-eng/krisnasproject/pages --input -

# 3. Enforce HTTPS after GitHub issues the certificate (can take a few minutes)
printf '{"https_enforced":true}' | \
  gh api -X PUT repos/royk6376-eng/krisnasproject/pages --input -
```

If step 2 returns a conflict, wait for the Pages settings on the old repo to
clear and retry with `-f cname=krisnasproject.omnexlab.site`.

DNS itself (CNAME/A records pointing to GitHub Pages) does not change — the
domain already resolves to `royk6376-eng.github.io`. GitHub routes the hostname
to whichever repo currently claims it in Pages settings.

### Domain automations — important

Several automations keep free subdomains wired to Pages:

- `.github/scripts/domain-watch.sh` in this repo (runs every 20 minutes from
  `.github/workflows/domain-watch.yml` using `secrets.DOMAIN_BOT_TOKEN`).
  The `omnexlab` line **must target `krisnasproject`** (not
  `krisnas-omnexlab`), otherwise the workflow would move the domain back to the
  old repo. It is already updated in this repo to:

  ```bash
  finalize omnexlab intuinode/omnexlab-registry 4 krisnasproject.omnexlab.site krisnasproject
  ```

- `/root/isadev_finalize.sh` (on-device automations every 30 min and 2 h) and
  the cloud twin `/root/domain-watch.sh` — keep the same `omnexlab` target
  `krisnasproject` if they exist on the device.

The script's `ensure_repo` / `ensure_pages` steps are no-ops for an existing
repo with Pages enabled, so it will only verify the CNAME and HTTPS.

---

## 3. Supabase setup (turn on real accounts & shared data)

Nothing here is required for the static site to work. Do it when you are ready
to switch from demo mode to real accounts.

### 3.1 Create the project

1. Sign in at https://supabase.com/dashboard (use the official login in your
   browser; never share the password or service-role key in chat).
2. **New project** → name `bengalassist`, choose a region near India
   (e.g. Mumbai / Singapore), set a strong database password and store it in
   your password manager.
3. Wait for the database to finish provisioning.

### 3.2 Apply the schema

1. Open **SQL Editor → New query**.
2. Paste the whole of [`supabase/schema.sql`](../supabase/schema.sql) and click
   **Run**. It creates:
   - tables: `profiles`, `items`, `bookmarks`, `notifications`, `votes`,
     `contact_requests`
   - helper functions: `is_admin()`, `is_public_module(m)`
   - triggers: auto-profile on signup, profile privilege protection, item
     ownership/status protection
   - Row Level Security policies for every table
3. The script is idempotent — safe to run again after updates.

### 3.3 Auth settings

1. **Authentication → Providers → Email**: keep Email enabled.
2. **Authentication → URL Configuration**:
   - Site URL: `https://krisnasproject.omnexlab.site`
   - Redirect URLs: add `https://krisnasproject.omnexlab.site/**` and
     `https://royk6376-eng.github.io/krisnasproject/**` (and
     `http://localhost:3000/**` for local testing).
3. Optional: turn off "Confirm email" for quicker testing, or keep it on for
   production. With confirmation on, sign-up shows a "check your email" notice
   and the profile is created on first sign-in via the trigger.

### 3.4 Add repository Variables (build-time config)

GitHub → repo **Settings → Secrets and variables → Actions → Variables → New repository variable**:

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` (Project Settings → API) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the **anon public** key (never the service-role key) |
| `NEXT_PUBLIC_ADMIN_EMAILS` | comma-separated owner/admin emails, e.g. `you@example.com` |
| `NEXT_PUBLIC_SITE_URL` | `https://krisnasproject.omnexlab.site` (optional; this is the default) |

These are **public** values embedded in the client bundle; RLS is what protects
the data. Never put the service-role key in a `NEXT_PUBLIC_*` variable.

After adding the variables, re-run the deploy workflow (push a commit or
`gh workflow run deploy.yml`). The demo banner disappears and login uses
Supabase Auth.

### 3.5 Promote the owner to admin

In the SQL editor, after the owner has signed up once:

```sql
update public.profiles
set role = 'admin', verified = true
where id = (select id from auth.users where email = 'YOUR_EMAIL@example.com');
```

Emails listed in `NEXT_PUBLIC_ADMIN_EMAILS` are also treated as admins by the
client (used for showing admin links and the admin page). Database moderation
actions (approving Proofly, deleting others' entries, updating `verified`)
require `profiles.role = 'admin'` because of RLS — so run the SQL above.

The first account registered in demo mode is admin automatically, and the
"Try demo account" button creates `demo@bengalassist.local` (admin, verified)
for exploring all modules.

### 3.6 Optional: deploy the AI Edge Function

The assistant works without this using the built-in offline helper. For smarter
answers:

```bash
# one-time, on a machine with the Supabase CLI and Docker/login
supabase login
supabase link --project-ref <project-ref>
supabase functions deploy ai
supabase secrets set \
  AI_API_KEY=<provider key> \
  AI_API_URL=https://api.openai.com/v1 \
  AI_MODEL=gpt-4o-mini
```

- `AI_API_URL` can be any OpenAI-compatible base URL (OpenAI, OpenRouter,
  Groq, Together, a self-hosted gateway, etc.).
- Secrets stay in Supabase; nothing is exposed to the browser.
- The function accepts `POST { prompt, system? }` and returns `{ text }`.
  It limits prompt size, applies a safety system prompt, uses a 25 s timeout
  and returns JSON errors; the client silently falls back to the local helper.
- If you prefer to disable it, simply don't deploy it (or delete the function).

### 3.7 Optional: customizing AI behaviour

Edit `SYSTEM_PROMPT` at the top of `supabase/functions/ai/index.ts`, then
redeploy with `supabase functions deploy ai`.

---

## 4. Build & test locally

```bash
npm install
npm run typecheck     # strict TypeScript
npm run build         # static export → out/
npm start             # serves out/ (npx serve)
```

Test checklist:

- Homepage loads, language switch (English / বাংলা / हिंदी) updates labels.
- `/tools/` lists 21 modules; search and category filter work.
- `/tools/<slug>/` works for every slug; unknown slug → 404.
- Sign up / sign in / demo account → `/dashboard/` tabs (overview, posts,
  bookmarks, notifications, activity, profile).
- Admin account → `/admin/` tabs (overview, moderation, entries, users).
- Proofly request → admin approve → user gets badge + notification.
- FormRakshak photo checks run locally (no network upload).
- ObjectIQ loads TensorFlow.js lazily and identifies a test image.
- In DevTools → Application → Service Workers, production build registers
  `/sw.js`; cached pages open offline.
- Demo mode: DevTools → Application → Local Storage shows `ba_*` keys only.

---

## 5. Data model & security summary

| Table | Purpose | RLS |
|-------|---------|-----|
| `profiles` | display name, role, verified badge, bio | read all; insert/update own; role/verified columns locked by trigger unless admin |
| `items` | every module entry (community boards + personal trackers) | select: public modules (skillswap, needradar, lostlink, reverseworld, thenandnow, achenaki, linefree, kachracash) or own or admin; insert: own; update: own/admin (linefree: any signed-in user may update `data` only); delete: own/admin |
| `bookmarks` | saved tool pages | own rows only |
| `notifications` | in-app notices (e.g. Proofly decision) | own rows (admins can insert for others) |
| `votes` | NeedRadar / ReverseWorld upvotes | read all; insert/delete own |
| `contact_requests` | "request contact" on listings | insert as self; read own / own-item / admin |

Safety notes:

- Verification status and admin role cannot be self-granted from the client.
- Proofly entries are forced to `status = 'pending'` on insert and cannot be
  edited by their owner; only admins can flip them.
- `owner_id` and `module` are immutable for non-admins.
- Personal modules are never publicly readable in Supabase mode.
- No file storage bucket is used; FormRakshak and ObjectIQ process images
  locally in the browser.

---

## 6. Troubleshooting

| Symptom | Fix |
|---------|-----|
| Site still shows the old hub page | Pages build type is still `legacy`; switch to `workflow`, re-run deploy and confirm the run is green |
| Demo banner still visible after adding Supabase vars | Variables were added after the last build; re-run `deploy.yml` and hard-refresh |
| Custom domain shows 404 or old repo | Domain is attached to `krisnas-omnexlab`; follow §2 "Custom domain" |
| Domain flips back to old repo after ~20 minutes | `domain-watch` still targets `krisnas-omnexlab`; update `.github/scripts/domain-watch.sh` and `/root/isadev_finalize.sh` |
| Login works but admin page says access denied | Account is not admin in DB; run the SQL in §3.5 (and/or add to `NEXT_PUBLIC_ADMIN_EMAILS`) or check RLS moderation needs DB role |
| Proofly approve/reject fails | Caller is not `role = 'admin'` in `profiles`; check with `select id, role from public.profiles` |
| AI answers look basic | Edge Function not deployed/configured → shown as offline helper; follow §3.6 |
| Assets 404 on custom domain | Domain not active on this repo yet, or CDN cache; confirm Pages settings + hard refresh |
| ObjectIQ does not load | TensorFlow.js CDN blocked on that network; the module shows an error instead of crashing |
| `npm run build` fails locally | Ensure Node 22+, run `npm ci`, then `npm run typecheck` to see details |

---

## 7. Operational notes

- **Phone independence**: GitHub Actions + Pages + Supabase keep the site and
  shared data online without the developer's device. Only device-local demo
  data and on-device maintenance scripts need the phone.
- **Updating content**: push to `main`; Actions rebuilds and deploys.
- **Secrets**: never commit `.env`, Supabase service-role keys, AI provider
  keys, `DOMAIN_BOT_TOKEN` or the OpenCode router config. Use GitHub Variables
  for public build settings and Supabase secrets for server-side keys.
- **Removing the site**: disable Pages / delete the repo only with the owner's
  explicit permission (destructive operation).
