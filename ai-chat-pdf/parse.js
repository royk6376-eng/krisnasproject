// AI Chat → PDF — pure parsing helpers.
// Works in the browser and in Node (no DOM APIs used here).
//
// Share-page decoding logic adapted from llm-shared-chat-extractor
// (https://github.com/hehee9/llm-shared-chat-extractor, MIT License) and
// chatgpt2pdf (https://github.com/Sohith2007/chatgpt2pdf, MIT License).
// See THIRD-PARTY-NOTICES.md.

/* ------------------------------------------------------------------ URLs */

/**
 * Identify which AI platform a conversation link belongs to.
 * Returns { platform, id, url, apiUrl? } or null if it is not a valid http(s) URL.
 */
export function detectPlatform(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl || "").trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  const path = url.pathname;
  let m;

  if ((host === "chatgpt.com" || host === "chat.openai.com") && (m = path.match(/^\/share\/([A-Za-z0-9_-]+)/))) {
    return {
      platform: "chatgpt",
      id: m[1],
      url: `https://chatgpt.com/share/${m[1]}`,
      apiUrl: `https://chatgpt.com/backend-api/share/${m[1]}`,
    };
  }
  if (host === "claude.ai" && (m = path.match(/^\/share\/([A-Za-z0-9-]+)/))) {
    return {
      platform: "claude",
      id: m[1],
      url: `https://claude.ai/share/${m[1]}`,
      apiUrl: `https://claude.ai/api/chat_snapshots/${encodeURIComponent(m[1])}?rendering_mode=messages&render_all_tools=true`,
    };
  }
  if (host === "gemini.google.com" && (m = path.match(/^\/share\/([A-Za-z0-9_-]+)/))) {
    return { platform: "gemini", id: m[1], url: `https://gemini.google.com/share/${m[1]}` };
  }
  if (host === "share.gemini.google" && (m = path.match(/^\/([A-Za-z0-9_-]+)/))) {
    return { platform: "gemini", id: m[1], url: `https://gemini.google.com/share/${m[1]}` };
  }
  if (host === "grok.com" && (m = path.match(/^\/share\/([A-Za-z0-9_-]+)/))) {
    return { platform: "grok", id: m[1], url: `https://grok.com/share/${m[1]}` };
  }
  if ((host === "chat.deepseek.com" || host === "deepseek.com") && (m = path.match(/^\/share\/([A-Za-z0-9_-]+)/))) {
    return { platform: "deepseek", id: m[1], url: `https://chat.deepseek.com/share/${m[1]}` };
  }
  if (host === "chat.qwen.ai" && (m = path.match(/^\/s\/([A-Za-z0-9_-]+)/))) {
    return { platform: "qwen", id: m[1], url: `https://chat.qwen.ai/s/${m[1]}` };
  }
  if ((host === "perplexity.ai" || host === "www.perplexity.ai") && path.startsWith("/search/")) {
    return { platform: "perplexity", id: path.split("/").filter(Boolean).pop() || null, url: url.href };
  }
  if (/^(.*\.)?copilot\.microsoft\.com$/.test(host) && (m = path.match(/^\/shares\/([A-Za-z0-9_-]+)/))) {
    return { platform: "copilot", id: m[1], url: url.href };
  }
  // Any other public page / AI chat link: generic reader fallback.
  return { platform: "generic", id: null, url: url.href, host };
}

/* ------------------------------------------------------------- jina reader */

/** Remove the small text envelope that r.jina.ai puts before the page body. */
export function stripJinaEnvelope(raw) {
  const t = String(raw ?? "").replace(/^\uFEFF/, "");
  const marker = "Markdown Content:";
  const i = t.indexOf(marker);
  if (i >= 0) return t.slice(i + marker.length).replace(/^\r?\n/, "");
  return t;
}

/**
 * JSON returned through the reader may contain raw control characters inside
 * strings (the reader unescapes \n). Escape them again so JSON.parse works.
 */
export function repairJsonControlChars(text) {
  const t = String(text ?? "");
  let out = "";
  let inStr = false;
  let esc = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    const code = t.charCodeAt(i);
    if (inStr) {
      if (esc) {
        esc = false;
        out += ch;
        continue;
      }
      if (ch === "\\") {
        esc = true;
        out += ch;
        continue;
      }
      if (ch === '"') {
        inStr = false;
        out += ch;
        continue;
      }
      if (code < 0x20) {
        out += ch === "\n" ? "\\n" : ch === "\r" ? "\\r" : ch === "\t" ? "\\t" : "\\u" + code.toString(16).padStart(4, "0");
        continue;
      }
      out += ch;
    } else {
      if (ch === '"') inStr = true;
      out += ch;
    }
  }
  return out;
}

/** Pull the JSON object out of a reader/API response and parse it leniently. */
export function extractJson(raw) {
  const text = String(raw ?? "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON data found in the response.");
  const slice = text.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    /* fall through to control-character repair */
  }
  try {
    return JSON.parse(repairJsonControlChars(slice));
  } catch (e) {
    throw new Error("Could not read the conversation data (" + (e && e.message ? e.message : "invalid JSON") + ").");
  }
}

/* ----------------------------------------------------------------- ChatGPT */

function replaceChatGPTReferences(text, references) {
  let result = String(text || "");
  if (Array.isArray(references)) {
    const replacements = [];
    for (const ref of references) {
      if (!ref || ref.type === "sources_footnote" || typeof ref.matched_text !== "string" || !ref.matched_text.trim()) continue;
      const urls = [];
      for (const item of ref.items || []) if (item && item.url) urls.push(item.url);
      for (const url of ref.safe_urls || []) if (typeof url === "string") urls.push(url);
      const label = ref.name || ref.alt || "source";
      replacements.push([ref.matched_text, urls[0] ? `[${label}](${urls[0]})` : String(label)]);
    }
    replacements.sort((a, b) => b[0].length - a[0].length);
    for (const [matched, markdown] of replacements) result = result.split(matched).join(markdown);
  }
  return result
    .replace(/\uE200filecite\uE202([^\uE201]+)\uE201/g, "[file citation: $1]")
    .replace(/\uE200cite\uE202([^\uE201]+)\uE201/g, "[citation: $1]");
}

function chatGPTContentToText(content) {
  const type = content && content.content_type;
  if (type === "text" || type === "multimodal_text") {
    return ((content && content.parts) || []).filter((p) => typeof p === "string").join("\n");
  }
  if (type === "code") {
    const text = content.text || ((content.parts || []).filter((p) => p != null).map(String).join("\n"));
    return text ? "```" + (content.language || "") + "\n" + text + "\n```" : "";
  }
  return "";
}

function linearFromMapping(mapping, currentNode) {
  if (!mapping || typeof mapping !== "object") return [];
  const out = [];
  if (currentNode && mapping[currentNode]) {
    let cur = mapping[currentNode];
    const seen = new Set();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      out.push({ message: cur.message });
      cur = cur.parent ? mapping[cur.parent] : null;
    }
    return out.reverse();
  }
  // No current node: walk from the root following the last child.
  const keys = Object.keys(mapping);
  if (!keys.length) return [];
  const rootId = keys.find((k) => !mapping[k].parent) || keys[0];
  let curId = rootId;
  const seen = new Set();
  while (curId && mapping[curId] && !seen.has(curId)) {
    seen.add(curId);
    const node = mapping[curId];
    out.push({ message: node.message });
    const kids = node.children || [];
    curId = kids.length ? kids[kids.length - 1] : null;
  }
  return out;
}

/** Parse the JSON from https://chatgpt.com/backend-api/share/<id>. */
export function parseChatGPTShare(data) {
  if (!data || typeof data !== "object") throw new Error("Invalid ChatGPT share data.");
  let nodes = data.linear_conversation;
  if (!Array.isArray(nodes) || !nodes.length) nodes = linearFromMapping(data.mapping, data.current_node);

  const messages = [];
  for (const node of nodes || []) {
    const msg = node && node.message;
    if (!msg) continue;
    const role = msg.author && msg.author.role;
    const meta = msg.metadata || {};
    if (meta.is_visually_hidden_from_conversation || meta.is_redacted) continue;
    if (role !== "user" && role !== "assistant") continue;
    if (role === "assistant" && msg.channel && msg.channel !== "final") continue;
    const content = msg.content || {};
    let text = chatGPTContentToText(content);
    if (role === "assistant") text = replaceChatGPTReferences(text, meta.content_references);
    text = text.trim();
    if (text) messages.push({ role, text });
  }
  if (!messages.length) throw new Error("No visible messages were found in this ChatGPT share.");
  return { title: data.title || "ChatGPT conversation", messages };
}

/* ------------------------------------------------------------------ Claude */

function stripThinkBlocks(text) {
  return String(text || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

/** Parse https://claude.ai/api/chat_snapshots/<id> JSON. */
export function parseClaudeSnapshot(data) {
  if (!data || typeof data !== "object") throw new Error("Invalid Claude share data.");
  const list = data.chat_messages;
  if (!Array.isArray(list)) throw new Error("Claude share data did not contain messages.");
  const messages = [];
  for (const raw of list) {
    const role = raw && raw.sender === "human" ? "user" : raw && raw.sender === "assistant" ? "assistant" : null;
    if (!role) continue;
    const parts = Array.isArray(raw.content) ? raw.content.filter((p) => p && typeof p === "object") : [];
    let text = "";
    if (role === "user") {
      text = parts.filter((p) => p.type === "text").map((p) => String(p.text || "")).filter(Boolean).join("\n\n").trim();
    } else {
      const toolIdx = parts.map((p, i) => (["tool_use", "tool_result"].includes(p.type) ? i : -1)).filter((i) => i >= 0);
      const lastTool = toolIdx.length ? Math.max(...toolIdx) : -1;
      text = parts
        .map((p, i) => (p.type === "text" && (!toolIdx.length || i >= lastTool) ? stripThinkBlocks(p.text) : ""))
        .filter(Boolean)
        .join("\n\n")
        .trim();
    }
    if (!text && typeof raw.text === "string") text = raw.text.trim();
    if (text) messages.push({ role, text });
  }
  if (!messages.length) throw new Error("No messages were found in this Claude share.");
  return { title: data.snapshot_name || "Claude conversation", messages };
}

/* --------------------------------------------------------- manual text mode */

const ROLE_WORDS = {
  user: "(?:You|User|Human|Me|Prompt|Question)",
  assistant: "(?:ChatGPT|GPT(?:-?\\d[\\w.]*)?|Assistant|AI|Gemini|Claude|Grok|DeepSeek|Perplexity|Qwen|Copilot|Model|Bot|Answer)",
};

const ROLE_PATTERNS = [
  // "User: hello" / "Assistant: hi" / "## ChatGPT: ..."
  { role: "user", re: new RegExp("^(?:#{1,6}\\s*)?(" + ROLE_WORDS.user + ")\\s*[:：]\\s*(.*)$", "i") },
  { role: "assistant", re: new RegExp("^(?:#{1,6}\\s*)?(" + ROLE_WORDS.assistant + ")\\s*[:：]\\s*(.*)$", "i") },
  // "You said hello" / "ChatGPT said hello" (Gemini-style)
  { role: "user", re: new RegExp("^(?:#{1,6}\\s*)?(" + ROLE_WORDS.user + ")\\s+said(?:\\s+(.*))?$", "i") },
  { role: "assistant", re: new RegExp("^(?:#{1,6}\\s*)?(" + ROLE_WORDS.assistant + ")\\s+said(?:\\s+(.*))?$", "i") },
  // "## User" / "Assistant" alone on a line
  { role: "user", re: new RegExp("^(?:#{1,6}\\s*)?(" + ROLE_WORDS.user + ")\\s*$", "i") },
  { role: "assistant", re: new RegExp("^(?:#{1,6}\\s*)?(" + ROLE_WORDS.assistant + ")\\s*$", "i") },
];

/**
 * Parse pasted / generic conversation text into [{role, text}].
 * Recognises common speaker lines ("You:", "Assistant:", "ChatGPT said ...", ...).
 * Text with no speaker markers becomes a single "document" block.
 */
export function parseConversationText(input, fallbackTitle = "AI conversation") {
  const text = String(input ?? "").replace(/\r\n?/g, "\n").replace(/\u00A0/g, " ").trim();
  if (!text) throw new Error("Paste a conversation first.");

  const lines = text.split("\n");
  const messages = [];
  let cur = null;
  const preamble = [];

  const pushCur = () => {
    if (!cur) return;
    const body = cur.lines.join("\n").replace(/[ \t]+$/gm, "").trim();
    if (body) messages.push({ role: cur.role, text: body });
    cur = null;
  };

  for (const line of lines) {
    let hit = null;
    for (const p of ROLE_PATTERNS) {
      const m = line.match(p.re);
      if (m) {
        hit = { role: p.role, rest: (m[2] || "").trim() };
        break;
      }
    }
    if (hit) {
      pushCur();
      cur = { role: hit.role, lines: hit.rest ? [hit.rest] : [] };
    } else if (cur) {
      cur.lines.push(line);
    } else {
      preamble.push(line);
    }
  }
  pushCur();

  if (!messages.length) {
    return { title: firstHeading(preamble) || fallbackTitle, messages: [{ role: "document", text }] };
  }
  return { title: firstHeading(preamble) || fallbackTitle, messages };
}

function firstHeading(lines) {
  for (const line of lines) {
    const m = String(line).trim().match(/^#\s+(.+)$/);
    if (m) return m[1].trim().slice(0, 120);
  }
  for (const line of lines) {
    const s = String(line).trim();
    if (s) return s.length > 80 ? s.slice(0, 77).trimEnd() + "…" : s;
  }
  return "";
}

/* ------------------------------------------------------------------ misc */

/** Safe file name for the downloaded PDF (keeps Unicode letters, e.g. Bengali). */
export function slugifyFilename(name, maxLen = 70) {
  const base = String(name || "ai-conversation")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen)
    .replace(/-+$/g, "");
  return (base || "ai-conversation") + ".pdf";
}

/** Short role label shown above each message in the PDF. */
export function roleLabel(role, platform) {
  if (role === "user") return "You";
  if (role === "assistant") {
    if (platform === "chatgpt") return "ChatGPT";
    if (platform === "gemini") return "Gemini";
    if (platform === "claude") return "Claude";
    if (platform === "grok") return "Grok";
    if (platform === "deepseek") return "DeepSeek";
    return "Assistant";
  }
  return "Document";
}
