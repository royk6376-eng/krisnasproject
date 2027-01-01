// AI Chat → PDF — page controller (browser only).
// Fetches share pages through the public reader https://r.jina.ai/ (CORS-friendly),
// renders the conversation and produces a watermark-free PDF locally with html2pdf.js.

import {
  detectPlatform,
  stripJinaEnvelope,
  extractJson,
  parseChatGPTShare,
  parseClaudeSnapshot,
  parseConversationText,
  slugifyFilename,
  roleLabel,
} from "./parse.js";
import { parseGeminiShareHtml, parseGrokShareHtml } from "./dom-parse.js";

const JINA = "https://r.jina.ai/";
const $ = (id) => document.getElementById(id);

let current = null; // { title, platform, source, messages }
let busy = false;

/* ---------------------------------------------------------------- status */

function setStatus(msg, kind = "") {
  const el = $("status");
  el.textContent = msg || "";
  el.className = "status" + (kind ? " " + kind : "");
  el.hidden = !msg;
}

/* ------------------------------------------------------------ jina reader */

async function jinaRead(url, { format = "markdown", timeoutMs = 90000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let res;
    try {
      res = await fetch(JINA + url, {
        method: "GET",
        headers: { "x-return-format": format },
        signal: ctrl.signal,
      });
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error("Fetching timed out. Try again, or use the “Paste conversation” tab.");
      throw new Error("Network error while reading the link. Check your internet connection and try again.");
    }
    if (!res.ok) {
      if (res.status === 404) throw new Error("That conversation link was not found. Check the link is correct and still public.");
      if (res.status === 429 || res.status === 402) throw new Error("The public reader is busy right now. Wait a minute and try again, or use the “Paste conversation” tab.");
      if (res.status === 403) throw new Error("The page refused to be read (it may be private). Make sure the conversation is shared publicly.");
      throw new Error(`The public reader returned HTTP ${res.status}. Try again in a moment, or use the “Paste conversation” tab.`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/* --------------------------------------------------------------- converters */

async function convertLink(rawUrl) {
  const info = detectPlatform(rawUrl);
  if (!info) throw new Error("Enter a conversation link starting with https://");

  if (info.platform === "chatgpt") {
    setStatus("Reading the ChatGPT conversation… (can take 5–15 s)", "working");
    const raw = await jinaRead(info.apiUrl, { format: "text" });
    const conv = parseChatGPTShare(extractJson(raw));
    return { ...conv, platform: "ChatGPT", source: info.url };
  }
  if (info.platform === "claude") {
    setStatus("Reading the Claude conversation… (can take 5–15 s)", "working");
    const raw = await jinaRead(info.apiUrl, { format: "text" });
    const conv = parseClaudeSnapshot(extractJson(raw));
    return { ...conv, platform: "Claude", source: info.url };
  }
  if (info.platform === "gemini") {
    setStatus("Rendering the Gemini share page… (can take 10–25 s)", "working");
    const html = await jinaRead(info.url, { format: "html", timeoutMs: 120000 });
    const conv = parseGeminiShareHtml(html);
    return { ...conv, platform: "Gemini", source: info.url };
  }
  if (info.platform === "grok") {
    setStatus("Rendering the Grok share page… (can take 10–25 s)", "working");
    const html = await jinaRead(info.url, { format: "html", timeoutMs: 120000 });
    const conv = parseGrokShareHtml(html);
    return { ...conv, platform: "Grok", source: info.url };
  }

  // DeepSeek, Perplexity, Qwen, Copilot and any other public link:
  // read the rendered page as Markdown and turn it into a document.
  const label = info.platform === "generic" ? info.host : prettyPlatform(info.platform);
  setStatus(`Reading ${label}… (can take 10–25 s)`, "working");
  const md = stripJinaEnvelope(await jinaRead(info.url, { format: "markdown", timeoutMs: 120000 })).trim();
  if (!md) throw new Error("The page returned no readable text. Try the “Paste conversation” tab instead.");

  // If the rendered text looks like a dialogue with speaker markers, split it.
  try {
    const parsed = parseConversationText(md, `${label} conversation`);
    if (parsed.messages.length >= 2) {
      return { ...parsed, platform: prettyPlatform(info.platform), source: info.url };
    }
  } catch {
    /* ignore and use the single-document fallback */
  }

  const { title, body } = splitLeadingHeading(md);
  return {
    title: title || `${label} — conversation`,
    platform: prettyPlatform(info.platform),
    source: info.url,
    messages: [{ role: "document", text: body || md }],
  };
}

function prettyPlatform(p) {
  const map = {
    chatgpt: "ChatGPT",
    gemini: "Gemini",
    claude: "Claude",
    grok: "Grok",
    deepseek: "DeepSeek",
    qwen: "Qwen",
    perplexity: "Perplexity",
    copilot: "Copilot",
    generic: "Web page",
  };
  return map[p] || p || "Web page";
}

function splitLeadingHeading(md) {
  const m = md.match(/^#{1,3}\s+(.+?)\s*\n+([\s\S]*)$/);
  if (m) return { title: m[1].trim().slice(0, 120), body: m[2].trim() };
  return { title: "", body: md };
}

/* ---------------------------------------------------------------- preview */

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderMessageHtml(text) {
  const md = String(text || "");
  if (window.marked && window.DOMPurify) {
    const raw = window.marked.parse(md, { gfm: true, breaks: true });
    return window.DOMPurify.sanitize(raw, {
      FORBID_TAGS: ["style", "form", "input", "textarea", "select", "button", "iframe", "object", "embed"],
      ADD_ATTR: ["target"],
    });
  }
  return escapeHtml(md).replace(/\n/g, "<br />");
}

function updateTitle() {
  const t = $("titleInput").value.trim() || "AI conversation";
  $("docTitle").textContent = t;
}

function renderConversation(conv) {
  current = conv;
  $("inputPanel").hidden = true;
  $("resultPanel").hidden = false;

  $("titleInput").value = conv.title || "AI conversation";
  updateTitle();

  const count = conv.messages.length;
  const dateStr = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  $("metaLine").textContent = `${conv.platform} · ${count} ${count === 1 ? "message" : "messages"}${conv.source ? " · " + hostOf(conv.source) : ""}`;
  $("docMeta").textContent = `${conv.platform} · ${count} ${count === 1 ? "message" : "messages"} · ${dateStr}`;
  $("docSource").textContent = conv.source ? "Source: " + conv.source : "";
  $("docSource").hidden = !conv.source;

  const wrap = $("messages");
  wrap.innerHTML = "";
  conv.messages.forEach((msg, i) => {
    const article = document.createElement("article");
    article.className = "msg msg-" + (msg.role === "user" ? "user" : msg.role === "assistant" ? "assistant" : "document");
    const role = document.createElement("div");
    role.className = "msg-role";
    role.textContent = roleLabel(msg.role, conv.platformKey || conv.platform);
    const body = document.createElement("div");
    body.className = "msg-body";
    body.innerHTML = renderMessageHtml(msg.text);
    body.querySelectorAll("a").forEach((a) => {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
    article.appendChild(role);
    article.appendChild(body);
    wrap.appendChild(article);
  });

  setStatus("");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/* ------------------------------------------------------------------- PDF */

async function downloadPdf() {
  if (!current || busy) return;
  if (!window.html2pdf) {
    setStatus("The PDF library did not load. Check your internet connection, or use Print → Save as PDF.", "error");
    return;
  }
  busy = true;
  const btn = $("downloadBtn");
  const oldLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Building PDF…";
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const sheet = $("sheet");
    const filename = slugifyFilename($("titleInput").value || current.title || "ai-conversation");
    const options = {
      margin: [10, 10, 14, 10],
      filename,
      image: { type: "jpeg", quality: 0.9 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: document.documentElement.scrollWidth,
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: ["pre", "table", "blockquote", "tr", "img"] },
    };
    const worker = window.html2pdf().set(options).from(sheet);
    if ($("pageNumbers").checked) {
      await worker
        .toPdf()
        .get("pdf")
        .then((pdf) => {
          const total = pdf.internal.getNumberOfPages();
          const w = pdf.internal.pageSize.getWidth();
          const h = pdf.internal.pageSize.getHeight();
          pdf.setFontSize(9);
          pdf.setTextColor(130);
          for (let i = 1; i <= total; i++) {
            pdf.setPage(i);
            pdf.text(String(i), w / 2, h - 5, { align: "center" });
          }
          pdf.save(filename);
        });
    } else {
      await worker.save();
    }
    setStatus("PDF downloaded — clean, no watermark. ✅", "ok");
  } catch (e) {
    console.error(e);
    setStatus("PDF export failed (" + (e && e.message ? e.message : e) + "). Try the Print button → Save as PDF.", "error");
  } finally {
    busy = false;
    btn.disabled = false;
    btn.textContent = oldLabel;
  }
}

const PRINT_CSS = `
  @page { margin: 14mm 13mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #16181d; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Bengali", sans-serif; line-height: 1.6; }
  .sheet { background: #fff; }
  .doc-head { border-bottom: 2px solid #e7e9ee; padding-bottom: 14px; margin-bottom: 8px; }
  .doc-head h1 { font-size: 23px; line-height: 1.25; margin: 0 0 6px; color: #111318; }
  .doc-meta { font-size: 12px; color: #666; }
  .doc-source { font-size: 11px; color: #777; word-break: break-all; }
  .msg { padding: 12px 0 2px; }
  .msg + .msg { border-top: 1px solid #e5e7eb; margin-top: 10px; }
  .msg-role { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; margin: 0 0 6px; color: #555; }
  .msg-user .msg-role { color: #1b5fbe; } .msg-assistant .msg-role { color: #0c7a58; }
  .msg-body { font-size: 13.5px; color: #1d2027; overflow-wrap: anywhere; }
  .msg-body p { margin: 0 0 8px; }
  .msg-body h1, .msg-body h2, .msg-body h3, .msg-body h4 { margin: 12px 0 6px; line-height: 1.3; }
  .msg-body pre { white-space: pre-wrap; word-break: break-word; background: #f5f6f8; border: 1px solid #e2e5eb; border-radius: 6px; padding: 10px; font-size: 11.5px; }
  .msg-body code { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11.5px; }
  .msg-body table { border-collapse: collapse; width: 100%; font-size: 12px; }
  .msg-body th, .msg-body td { border: 1px solid #ccc; padding: 4px 6px; text-align: left; vertical-align: top; }
  .msg-body pre, .msg-body table, .msg-body blockquote, .msg-body img { break-inside: avoid; }
  .msg-body a { color: #1b5fbe; }
`;

function printConversation() {
  if (!current) return;
  updateTitle();
  const win = window.open("", "_blank");
  if (!win) {
    setStatus("Popup blocked — allow popups for this site, or use Download PDF.", "error");
    return;
  }
  const title = escapeHtml($("titleInput").value || current.title || "AI conversation");
  win.document.write(
    "<!DOCTYPE html><html><head><meta charset=\"utf-8\" /><title>" +
      title +
      "</title><style>" +
      PRINT_CSS +
      "</style></head><body>" +
      $("sheet").outerHTML +
      "</body></html>"
  );
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 450);
  win.onafterprint = () => {
    try {
      win.close();
    } catch {
      /* ignore */
    }
  };
}

/* ------------------------------------------------------------------- UI */

function selectTab(name) {
  const isLink = name === "link";
  $("tabBtnLink").classList.toggle("active", isLink);
  $("tabBtnText").classList.toggle("active", !isLink);
  $("tabBtnLink").setAttribute("aria-selected", String(isLink));
  $("tabBtnText").setAttribute("aria-selected", String(!isLink));
  $("paneLink").hidden = !isLink;
  $("paneText").hidden = isLink;
}

function resetToInput() {
  current = null;
  $("resultPanel").hidden = true;
  $("inputPanel").hidden = false;
  $("messages").innerHTML = "";
  $("titleInput").value = "";
  setStatus("");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function withBusy(btn, fn) {
  if (busy) return;
  busy = true;
  const old = btn.textContent;
  btn.disabled = true;
  try {
    await fn();
  } catch (e) {
    console.error(e);
    setStatus(e && e.message ? e.message : String(e), "error");
  } finally {
    busy = false;
    btn.disabled = false;
    btn.textContent = old;
  }
}

$("tabBtnLink").addEventListener("click", () => selectTab("link"));
$("tabBtnText").addEventListener("click", () => selectTab("text"));

$("convertLinkBtn").addEventListener("click", () =>
  withBusy($("convertLinkBtn"), async () => {
    const url = $("urlInput").value.trim();
    if (!url) {
      setStatus("Paste a conversation share link first.", "error");
      return;
    }
    const conv = await convertLink(url);
    const key = detectPlatform(url)?.platform;
    renderConversation({ ...conv, platformKey: key });
  })
);

$("urlInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("convertLinkBtn").click();
});

$("convertTextBtn").addEventListener("click", () =>
  withBusy($("convertTextBtn"), async () => {
    const text = $("textInput").value;
    const conv = parseConversationText(text, "AI conversation");
    renderConversation({ ...conv, platform: "Pasted text", platformKey: "pasted", source: null });
  })
);

$("titleInput").addEventListener("input", updateTitle);
$("downloadBtn").addEventListener("click", downloadPdf);
$("printBtn").addEventListener("click", printConversation);
$("resetBtn").addEventListener("click", resetToInput);

// Small convenience: open the page with ?url=<encoded share link> to start right away.
try {
  const preset = new URLSearchParams(location.search).get("url");
  if (preset) {
    $("urlInput").value = preset;
    $("convertLinkBtn").click();
  }
} catch {
  /* ignore */
}
