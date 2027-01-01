# KrisnasProject — progress status

Last updated: 2026-12-31 (UTC)

This file is the in-repo progress record so any new session or Cloud Run can resume
without the owner's phone. Live automated status is kept in the GitHub issue
**“Cloud Runner — KrisnasProject status”** (label `cloud-runner`), refreshed every
30 minutes by `.github/workflows/cloud-runner.yml`.

## Live website — restored to the original hub

- [x] `https://krisnasproject.omnexlab.site` serves the original **“Krishna's
      Projects”** hub page again — byte-identical to the page before the BengalAssist
      deployment (served by `krisnas-omnexlab` via legacy GitHub Pages).
- [x] `https://royk6376-eng.github.io/krisnasproject/` also serves the same hub
      (`krisnasproject` Pages: legacy, source `main /`, no custom domain).
- [x] Domain automations point the omnexlab entry back to `krisnas-omnexlab`:
      `.github/scripts/domain-watch.sh`, `/root/isadev_finalize.sh`,
      `/root/domain-watch.sh`.
- [x] `.github/workflows/deploy.yml` (BengalAssist) is manual-only and no longer runs
      on push, so pushing code cannot overwrite the hub.
- [x] Cloud Runner guards the restored layout (clears any custom domain from
      `krisnasproject`, restores `krisnasproject.omnexlab.site` on `krisnas-omnexlab`,
      keeps `krisnasproject` on legacy Pages) and verifies the hub every 30 minutes.

## BengalAssist code — preserved in repo, not currently deployed

- [x] Full source kept: `app/`, `components/`, `lib/`, `public/`, `supabase/`,
      `docs/DEPLOYMENT.md`, static export config in `next.config.ts`.
- [x] When last deployed it passed a 29/29 headless-browser E2E run (21 modules,
      auth flows, boards, Proofly, NeedRadar, LineFree, Assistant, mobile layout).
- [ ] Not hosted right now. To host it later, use its own repo/domain (or a subpath
      with `basePath`) — never redeploy it over `krisnasproject.omnexlab.site`.
- [ ] Supabase project + Actions variables (`NEXT_PUBLIC_SUPABASE_URL`,
      `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `supabase/schema.sql`, `supabase/functions/ai`
      deployment and admin promotion are still owner-gated (needed only when hosted).
- [ ] Founder portrait at `public/images/owner-portrait.png` still not provided
      (placeholder `owner-portrait.svg` is used).

## Cloud automation (runs with the phone off)

| Workflow | Schedule | What it does |
| --- | --- | --- |
| Domain watch | every 20 min | finalizes merged free-subdomain PRs on their `krisnas-*` repos; omnexlab entry targets `krisnas-omnexlab` |
| Cloud runner | every 30 min + dispatch | verifies the hub, guards restored Pages layout, reports pending domains/blockers, updates issue #1 + artifact |
| Deploy BengalAssist | manual `workflow_dispatch` only | builds/publishes `out/` only if explicitly run |

## Resume pointers

- Read the `cloud-runner` issue, then this file and `docs/DEPLOYMENT.md`.
- Hub file: root `index.html` (same content in `krisnas-omnexlab`).
- Do not change the custom domain back to `krisnasproject` unless the hub is moved
  elsewhere intentionally.

## AI Chat → PDF service (started 2027-01-01, in progress)

Owner request: add a saveai.net-style service to the live hub — paste an AI
conversation share link, get a clean PDF with **no watermark** (any AI chat).

Status: IN PROGRESS. Being built statically under `ai-chat-pdf/` in
`krisnas-omnexlab` (live domain) and mirrored in `krisnasproject`.
- Links are fetched through the public reader `https://r.jina.ai/` (CORS-friendly,
  supports GET; `x-return-format: text|html|markdown` verified working).
- ChatGPT: `https://chatgpt.com/backend-api/share/<id>` JSON (via jina text).
- Claude: `https://claude.ai/api/chat_snapshots/<id>?rendering_mode=messages&render_all_tools=true`.
- Gemini: share page rendered HTML (`share-turn-viewer` / `.markdown` blocks).
- Grok: share page rendered HTML (`[message-bubble]`, `h2` role, `[data-bubble-text]`, `[data-response-markdown]`).
- DeepSeek / Perplexity / Qwen / Copilot: generic rendered-markdown fallback.
- Manual paste mode always works (speaker markers like `You:` / `Assistant:`).
- PDF: client-side html2pdf.js (jsPDF + html2canvas), no watermark, all local.
- Tests: Node unit tests for parsers + Playwright E2E (link flow via mocked
  r.jina.ai responses, text flow, real PDF download check).
- Monitoring: extend Cloud Runner to monitor hub + `/ai-chat-pdf/` + other live
  sites with response times, alert on failure (workflow fails -> GitHub notice).
