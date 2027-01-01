# KrisnasProject — progress status

Last updated: 2027-01-01 (UTC)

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
| Cloud runner | every 30 min + dispatch | verifies the hub, **monitors every live service + dependency (HTTP, response time, retries; fails the run = GitHub alert on outage)**, guards restored Pages layout, reports pending domains/blockers, updates issue #1 + artifact |
| AI Chat → PDF CI (`krisnas-omnexlab`) | push + every 4 h + dispatch | parser unit tests, Playwright E2E of all flows with real PDF downloads, then the same E2E on the deployed `/ai-chat-pdf/` |
| Deploy BengalAssist | manual `workflow_dispatch` only | builds/publishes `out/` only if explicitly run |

### Monitored endpoints (Cloud Runner, every 30 min)

Critical (a failure fails the workflow run → GitHub notification):

- `https://krisnasproject.omnexlab.site/` and both GitHub Pages project URLs (hub)
- `https://krisnasproject.omnexlab.site/ai-chat-pdf/` + `app.js`, `parse.js`, `dom-parse.js`
- `/ai-chat-pdf/` on `royk6376-eng.github.io/krisnasproject/` and `/krisnas-omnexlab/`
- OmniChat — `https://royk6376-eng.github.io/omnichat/`
- SyncBeat — `https://krishnasproject.vercel.app/`

Dependencies (a failure marks the status `DEGRADED`):

- jsDelivr: `marked@15.0.12`, `dompurify@3.2.4`, `html2pdf.js@0.10.2`
- public reader `https://r.jina.ai/` (probed by reading the hub)

Each endpoint is retried up to 3 times before a failure is reported; responses
slower than 5 s are flagged `⚠️ slow`. Results (status, ms, attempts) are saved
in `cloud-runner-status.json`, the artifact, and section 2 of the status issue.

## Resume pointers

- Read the `cloud-runner` issue, then this file and `docs/DEPLOYMENT.md`.
- Hub file: root `index.html` (same content in `krisnas-omnexlab`).
- AI Chat → PDF service: `ai-chat-pdf/` in `krisnas-omnexlab` (CI lives there) and
  mirrored in `krisnasproject`; keep both copies identical when editing.
- Do not change the custom domain back to `krisnasproject` unless the hub is moved
  elsewhere intentionally.

## AI Chat → PDF service (2027-01-01, DONE)

Owner request: add a saveai.net-style service to the live hub — paste an AI
conversation share link, get a clean PDF with **no watermark** (any AI chat).

Status: DEPLOYED — a service page inside the hub at
`https://krisnasproject.omnexlab.site/ai-chat-pdf/` (hub card “AI Chat → PDF”),
source in `ai-chat-pdf/` of both `krisnas-omnexlab` and `krisnasproject`.

- Static, browser-only: no account, no watermark, PDF built locally with
  html2pdf.js (jsPDF + html2canvas). Optional page numbers (off by default);
  Print → Save as PDF fallback.
- Share-link mode fetches through the public reader `https://r.jina.ai/`
  (`x-return-format: text|html|markdown`, CORS verified):
  - ChatGPT: `https://chatgpt.com/backend-api/share/<id>` JSON → `parseChatGPTShare`
  - Claude: `https://claude.ai/api/chat_snapshots/<id>?rendering_mode=messages&render_all_tools=true` → `parseClaudeSnapshot`
  - Gemini: rendered share page HTML → `parseGeminiShareHtml` (`share-turn-viewer`, `.query-text-line`, `.markdown.markdown-main-panel`)
  - Grok: rendered share page HTML → `parseGrokShareHtml` (`[data-message-bubble]`, `[data-bubble-text]`, `[data-response-markdown]`)
  - DeepSeek / Perplexity / Qwen / Copilot / any other public link:
    rendered-markdown `parseConversationText` or single clean document.
- Reader JSON can carry raw control characters inside strings → `repairJsonControlChars`
  re-escapes them before `JSON.parse`.
- Manual-paste mode always works for any AI (speaker markers `You:` / `ChatGPT:` /
  `User:` / `Assistant:` / `… said …`; plain text becomes a single document).
- Files: `ai-chat-pdf/index.html`, `app.js`, `parse.js` (pure, Node-testable),
  `dom-parse.js` (DOMParser for Gemini/Grok), `README.md`, `THIRD-PARTY-NOTICES.md`,
  `tests/parse.test.mjs` (8 unit tests), `tests/e2e.mjs` (Playwright: mocks
  r.jina.ai, drives every platform flow + pasted text, downloads real PDFs and
  checks `%PDF-` / size / pages; `E2E_BASE_URL=…` runs the same against the live site).
- Real share links verified live (ChatGPT 10 msgs, Claude 2, Gemini 4, Grok 7 —
  PDFs downloaded, no watermark).
- CI: `.github/workflows/ai-chat-pdf.yml` in `krisnas-omnexlab` (push, PR,
  every 4 h, dispatch): unit tests → install Playwright/Chromium → E2E (mocked
  reader) → wait for Pages → live E2E on the deployed site.
- Monitoring: Cloud Runner section 2 (see above) covers the service, its assets,
  dependencies and the other live sites every 30 min.
