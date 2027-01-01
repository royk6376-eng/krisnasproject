// End-to-end browser test for the AI Chat → PDF service.
//
//   node ai-chat-pdf/tests/e2e.mjs
//
// Requires Playwright (`playwright` in the repo or `PLAYWRIGHT_MODULE` pointing at
// an installed playwright-core) with Chromium. Starts a local static server, mocks
// the r.jina.ai reader responses with realistic fixtures, drives the UI and checks
// that real PDF files are downloaded (and are watermark-free by construction —
// the page never draws any watermark/branding into the export sheet).

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

/* ------------------------------------------------------------- fixtures */

const CHATGPT_JSON = JSON.stringify({
  title: "Test ChatGPT chat",
  default_model_slug: "gpt-5",
  linear_conversation: [
    { message: { author: { role: "system" }, content: { content_type: "text", parts: ["sys"] } } },
    { message: { author: { role: "user" }, content: { content_type: "text", parts: ["Hello from the link"] } } },
    {
      message: {
        author: { role: "assistant" },
        channel: "final",
        content: { content_type: "text", parts: ["Hi! Here is **markdown** and code:\n\n```js\nconsole.log(1)\n```"] },
      },
    },
  ],
});

const CLAUDE_JSON = JSON.stringify({
  snapshot_name: "Claude test chat",
  chat_messages: [
    { sender: "human", content: [{ type: "text", text: "Claude question" }] },
    { sender: "assistant", content: [{ type: "text", text: "Claude answer" }] },
  ],
});

const GEMINI_HTML = `<!DOCTYPE html><html><head><title>\u200eGemini - direct access to Google AI</title></head><body>
<h1 class="title">Gemini test title</h1>
<share-turn-viewer>
  <div class="share-turn-viewer">
    <user-query><span class="user-query-container"><div class="query-content"><div class="query-text">
      <h5 class="cdk-visually-hidden">You said hidden label</h5>
      <p class="query-text-line"><span>What is </span><b>Gemini</b><span>?</span></p>
      <p class="query-text-line"><br></p>
      <p class="query-text-line"><span>Second paragraph</span></p>
    </div></div></span></user-query>
    <response-container><div class="response-container"><message-content><div class="markdown markdown-main-panel">
      <p>Gemini <strong>answer</strong> here.</p>
      <pre><code class="language-python">print("hi")</code></pre>
      <ul><li>One</li><li>Two</li></ul>
    </div></message-content></div></response-container>
  </div>
</share-turn-viewer>
</body></html>`;

const GROK_HTML = `<!DOCTYPE html><html><head><title>Grok test chat | Shared Grok Conversation</title></head><body>
<div data-testid="user-message" data-message-bubble="" class="bubble"><h2>You</h2><span data-bubble-text="">Grok question</span></div>
<div data-testid="assistant-message" data-message-bubble="" class="bubble"><h2>Grok</h2><div data-response-markdown="true"><p>Grok <strong>answer</strong></p></div></div>
</body></html>`;

const GENERIC_MD = `Title: Example chat

URL Source: https://example.com/chat/abc

Markdown Content:
# Example Chat Title

This is a generic AI page.

- point one`;

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "x-return-format",
};

/* --------------------------------------------------------------- server */

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let urlPath;
      try {
        urlPath = decodeURIComponent(new URL(req.url, "http://local").pathname);
      } catch {
        res.writeHead(400);
        res.end();
        return;
      }
      let file = path.join(ROOT, urlPath);
      if (urlPath.endsWith("/")) file = path.join(file, "index.html");
      if (!file.startsWith(ROOT)) {
        res.writeHead(403);
        res.end();
        return;
      }
      fs.readFile(file, (err, data) => {
        if (err) {
          res.writeHead(404, { "content-type": "text/plain" });
          res.end("not found");
          return;
        }
        const types = {
          ".html": "text/html; charset=utf-8",
          ".js": "text/javascript; charset=utf-8",
          ".css": "text/css; charset=utf-8",
          ".json": "application/json",
          ".md": "text/plain; charset=utf-8",
        };
        res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
        res.end(data);
      });
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

/* --------------------------------------------------------------- helpers */

async function readPdf(page, label) {
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 180000 }),
    page.click("#downloadBtn"),
  ]);
  const file = await download.path();
  const buf = fs.readFileSync(file);
  const name = download.suggestedFilename();
  assert.equal(buf.subarray(0, 5).toString("latin1"), "%PDF-", `${label}: downloaded file is a PDF`);
  assert.ok(buf.length > 5000, `${label}: PDF has content (${buf.length} bytes)`);
  const pages = (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  assert.ok(pages >= 1, `${label}: PDF has at least one page`);
  assert.ok(name.endsWith(".pdf"), `${label}: file name ends with .pdf (${name})`);
  return { name, size: buf.length, pages };
}

async function convertLink(page, url) {
  if (await page.isVisible("#resetBtn")) await page.click("#resetBtn");
  if (await page.isVisible("#tabBtnLink")) await page.click("#tabBtnLink");
  await page.fill("#urlInput", url);
  await page.click("#convertLinkBtn");
  await page.waitForSelector("#resultPanel:not([hidden])", { timeout: 60000 });
  await page.waitForFunction(() => document.querySelectorAll("#messages .msg").length > 0, null, { timeout: 30000 });
  return page.evaluate(() => ({
    title: document.getElementById("docTitle").textContent,
    meta: document.getElementById("metaLine").textContent,
    roles: [...document.querySelectorAll("#messages .msg-role")].map((el) => el.textContent),
    bodies: [...document.querySelectorAll("#messages .msg-body")].map((el) => el.textContent),
    source: document.getElementById("docSource").textContent,
    html: document.getElementById("messages").innerHTML,
  }));
}

/* ------------------------------------------------------------------ main */

// E2E_BASE_URL=https://krisnasproject.omnexlab.site runs the same checks against
// the deployed site (r.jina.ai is still mocked, so the test is deterministic).
const externalBase = (process.env.E2E_BASE_URL || "").replace(/\/+$/, "");
let server = null;
let base;
if (externalBase) {
  base = externalBase;
  console.log(`Testing deployed site: ${base}`);
} else {
  const started = await startServer();
  server = started.server;
  base = `http://127.0.0.1:${started.port}`;
}

const launchOpts = {
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
};
// Inside proot/Android (no CI env) Playwright's default GPU flags crash; minimal args work.
if (!process.env.CI) {
  launchOpts.ignoreDefaultArgs = true;
  launchOpts.args = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--remote-debugging-pipe", "--headless"];
}

const browser = await chromium.launch(launchOpts);
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1100, height: 900 } });
const page = await context.newPage();

const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(String(e)));

await context.route("https://r.jina.ai/**", async (route) => {
  const req = route.request();
  if (req.method() === "OPTIONS") {
    await route.fulfill({ status: 204, headers: CORS_HEADERS });
    return;
  }
  const target = req.url().replace(/^https:\/\/r\.jina\.ai\//, "");
  let body = null;
  if (target.includes("chatgpt.com/backend-api/share/")) body = CHATGPT_JSON;
  else if (target.includes("claude.ai/api/chat_snapshots/")) body = CLAUDE_JSON;
  else if (target.includes("gemini.google.com/share/")) body = GEMINI_HTML;
  else if (target.includes("grok.com/share/")) body = GROK_HTML;
  else if (target.includes("example.com/chat/abc")) body = GENERIC_MD;
  if (body == null) {
    await route.fulfill({ status: 404, headers: { ...CORS_HEADERS, "content-type": "text/plain" }, body: "not found" });
    return;
  }
  await route.fulfill({
    status: 200,
    headers: { ...CORS_HEADERS, "content-type": "text/plain; charset=utf-8" },
    body,
  });
});

try {
  // 1. Service page loads
  await page.goto(`${base}/ai-chat-pdf/`, { waitUntil: "load" });
  assert.match(await page.title(), /AI Chat/);
  await page.waitForFunction(() => !!window.marked && !!window.DOMPurify && !!window.html2pdf, null, { timeout: 30000 });
  console.log("✓ page + libraries loaded");

  // 2. Hub links to the service
  await page.goto(`${base}/`, { waitUntil: "load" });
  const hubHtml = await page.content();
  assert.ok(hubHtml.includes("ai-chat-pdf/"), "hub links to the service");
  assert.ok(hubHtml.includes("AI Chat"), "hub card mentions AI Chat → PDF");
  console.log("✓ hub page links to /ai-chat-pdf/");

  await page.goto(`${base}/ai-chat-pdf/`, { waitUntil: "load" });
  await page.waitForFunction(() => !!window.marked && !!window.html2pdf, null, { timeout: 30000 });

  // 3. ChatGPT link → preview → PDF
  {
    const r = await convertLink(page, "https://chatgpt.com/share/69343092-91ac-800b-996c-7552461b9b70");
    assert.equal(r.title, "Test ChatGPT chat");
    assert.deepEqual(r.roles, ["You", "ChatGPT"]);
    assert.match(r.bodies[0], /Hello from the link/);
    assert.match(r.bodies[1], /Here is markdown and code/);
    assert.ok(r.html.includes("<pre>"), "ChatGPT markdown rendered (code block)");
    assert.ok(r.source.includes("chatgpt.com/share/"));
    const pdf = await readPdf(page, "ChatGPT");
    console.log(`✓ ChatGPT flow + PDF (${pdf.size} bytes, ${pdf.pages} page(s), ${pdf.name})`);
  }

  // 4. Claude link
  {
    const r = await convertLink(page, "https://claude.ai/share/549c846d-f6c8-411c-9039-a9a14db376cf");
    assert.equal(r.title, "Claude test chat");
    assert.deepEqual(r.roles, ["You", "Claude"]);
    assert.match(r.bodies[0], /Claude question/);
    assert.match(r.bodies[1], /Claude answer/);
    console.log("✓ Claude link flow");
  }

  // 5. Gemini link (rendered HTML → DOM parse)
  {
    const r = await convertLink(page, "https://gemini.google.com/share/66d944b0e6b9");
    assert.equal(r.title, "Gemini test title");
    assert.deepEqual(r.roles, ["You", "Gemini"]);
    assert.match(r.bodies[0], /What is Gemini\?/);
    assert.match(r.bodies[0], /Second paragraph/);
    assert.doesNotMatch(r.bodies[0], /hidden label/);
    assert.match(r.bodies[1], /Gemini answer here/);
    assert.ok(r.html.includes("<pre>"), "Gemini code block rendered");
    assert.ok(r.html.includes("<li>One</li>"), "Gemini list rendered");
    console.log("✓ Gemini link flow");
  }

  // 6. Grok link
  {
    const r = await convertLink(page, "https://grok.com/share/bGVnYWN5_d5329c61-f497-40b7-9472-c555fa71af9c");
    assert.equal(r.title, "Grok test chat");
    assert.deepEqual(r.roles, ["You", "Grok"]);
    assert.match(r.bodies[0], /Grok question/);
    assert.match(r.bodies[1], /Grok answer/);
    console.log("✓ Grok link flow");
  }

  // 7. Generic link fallback (any other AI page)
  {
    const r = await convertLink(page, "https://example.com/chat/abc");
    assert.equal(r.title, "Example Chat Title");
    assert.deepEqual(r.roles, ["Document"]);
    assert.match(r.bodies[0], /generic AI page/);
    console.log("✓ generic link flow");
  }

  // 8. Pasted text flow → preview → PDF with page numbers enabled
  {
    await page.click("#resetBtn");
    await page.click("#tabBtnText");
    await page.fill(
      "#textInput",
      "You: What is a black hole?\n\nChatGPT: A black hole is a region of space where gravity is so strong that nothing can escape.\n\nYou: Thanks!\n\nChatGPT: You are welcome."
    );
    await page.click("#convertTextBtn");
    await page.waitForSelector("#resultPanel:not([hidden])", { timeout: 30000 });
    const roles = await page.$$eval("#messages .msg-role", (els) => els.map((e) => e.textContent));
    assert.deepEqual(roles, ["You", "Assistant", "You", "Assistant"]);
    const bodies = await page.$$eval("#messages .msg-body", (els) => els.map((e) => e.textContent));
    assert.match(bodies[1], /region of space/);
    await page.check("#pageNumbers");
    const pdf = await readPdf(page, "pasted text");
    assert.equal(pdf.name, "AI-conversation.pdf");
    console.log(`✓ pasted text flow + PDF with page numbers (${pdf.size} bytes, ${pdf.pages} page(s))`);
  }

  assert.deepEqual(pageErrors, [], "no uncaught page errors");
  console.log("ALL E2E CHECKS PASSED");
} finally {
  await browser.close();
  if (server) server.close();
}
