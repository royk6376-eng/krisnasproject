# AI Chat → PDF

A free, watermark-free AI conversation → PDF converter that runs entirely in the
browser and is served statically from this repository (GitHub Pages).

Live: <https://krisnasproject.omnexlab.site/ai-chat-pdf/>

## What it does

- Paste a public AI conversation **share link** → preview → **Download PDF** (no watermark).
- Works with **ChatGPT**, **Gemini**, **Claude**, **Grok**, **DeepSeek**, **Perplexity**,
  **Qwen**, **Copilot** and any other public link through the generic reader fallback.
- Or use **Paste conversation** for any AI chat text — speaker markers like
  `You:` / `Assistant:` / `ChatGPT:` / `ChatGPT said …` split the dialogue; plain text
  becomes a single clean document.
- No account, no sign-up, no watermark, no server of our own.
- PDF is generated locally with jsPDF + html2canvas (`html2pdf.js`), so the
  conversation never passes through a PDF service. Optional page numbers (off by default).

## How link reading works

Browsers cannot fetch chatgpt.com / claude.ai / gemini.google.com / grok.com directly
(CORS). The page reads them through the public reader **`https://r.jina.ai/`**
(CORS enabled, `x-return-format: text | html | markdown`):

| Platform | Request (via r.jina.ai) | Parser |
| --- | --- | --- |
| ChatGPT | `https://chatgpt.com/backend-api/share/<id>` as raw JSON | `parseChatGPTShare` (`linear_conversation`, mapping fallback) |
| Claude | `https://claude.ai/api/chat_snapshots/<id>?rendering_mode=messages&render_all_tools=true` as raw JSON | `parseClaudeSnapshot` |
| Gemini | share page as rendered **HTML** | `parseGeminiShareHtml` (`share-turn-viewer`, `.query-text-line`, `.markdown`) |
| Grok | share page as rendered **HTML** | `parseGrokShareHtml` (`[data-message-bubble]`, `[data-bubble-text]`, `[data-response-markdown]`) |
| Others | share page as rendered **Markdown** | `parseConversationText` or single document (`splitLeadingHeading`) |

JSON coming back through the reader can contain raw control characters inside strings;
`repairJsonControlChars` re-escapes them before `JSON.parse`.

## Files

- `index.html` — page + dark UI + `.sheet` (white PDF layout, no branding/watermark).
- `app.js` — fetch flow, preview rendering (marked + DOMPurify), PDF download, print.
- `parse.js` — pure helpers (platform detection, reader envelope/JSON, ChatGPT/Claude
  parsers, pasted-text splitter, filename slug, role labels). No DOM.
- `dom-parse.js` — browser-only DOM parsing for rendered Gemini / Grok pages
  (DOMParser + HTML→Markdown converter).
- `tests/parse.test.mjs` — Node unit tests (`node --test ai-chat-pdf/tests/parse.test.mjs`).
- `tests/e2e.mjs` — Playwright E2E: local static server + mocked `r.jina.ai`
  fixtures, drives every flow and validates real downloaded PDFs.
  Set `E2E_BASE_URL=https://krisnasproject.omnexlab.site` to run the same checks
  against the deployed site.
- `.github/workflows/ai-chat-pdf.yml` (repo root) — runs unit tests + E2E on push,
  every 30 min and on demand.

## Local testing

```bash
node --test ai-chat-pdf/tests/parse.test.mjs
npm i --no-save playwright && npx playwright install chromium
node ai-chat-pdf/tests/e2e.mjs
```

## Privacy note

Links are read through the third-party public reader `r.jina.ai`; only share
public conversations you are allowed to share. Manual text mode stays entirely local.

## Credits

Share-page decoding logic adapted (MIT) from
[llm-shared-chat-extractor](https://github.com/hehee9/llm-shared-chat-extractor)
by gyugy and [chatgpt2pdf](https://github.com/Sohith2007/chatgpt2pdf) by Sohith2007.
See `THIRD-PARTY-NOTICES.md`. Markdown rendering by
[marked](https://marked.js.org), sanitising by [DOMPurify](https://github.com/cure53/DOMPurify),
PDF by [html2pdf.js](https://github.com/eKoopmans/html2pdf.js) (jsPDF + html2canvas), loaded from jsDelivr.
