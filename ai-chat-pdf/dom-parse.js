// AI Chat → PDF — DOM-based parsing for rendered share pages (Gemini, Grok).
// Browser-only (uses DOMParser). Uses selectors observed on rendered pages
// from r.jina.ai's HTML mode (2027-01).
// Share-page structure knowledge adapted from llm-shared-chat-extractor
// (https://github.com/hehee9/llm-shared-chat-extractor, MIT License).

function collapse(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function normalizeMarkdown(md) {
  return String(md || "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\s+|\s+$/g, "");
}

/** Convert a DOM subtree (rendered HTML) into readable Markdown text. */
export function htmlToMarkdown(root) {
  const walk = (node) => {
    if (!node) return "";
    if (node.nodeType === 3) return String(node.nodeValue || "").replace(/[ \t\r\n]+/g, " ");
    if (node.nodeType !== 1) return "";
    const tag = node.tagName.toLowerCase();
    if (["script", "style", "noscript", "svg", "template", "button", "select", "textarea"].includes(tag)) return "";
    if (tag === "br") return "\n";
    if (tag === "hr") return "\n\n---\n\n";

    if (tag === "pre") {
      const code = node.querySelector("code");
      const raw = String((code || node).textContent || "").replace(/\n+$/, "");
      const cls = (code && code.className) || node.className || "";
      const m = String(cls).match(/(?:language|lang)-([\w+#.-]+)/);
      const lang = m ? m[1] : "";
      return "\n\n```" + lang + "\n" + raw + "\n```\n\n";
    }
    if (tag === "code") {
      const t = collapse(node.textContent);
      return t ? "`" + t + "`" : "";
    }

    const children = () => Array.from(node.childNodes).map(walk).join("");

    if (/^h[1-6]$/.test(tag)) {
      const t = collapse(children());
      if (!t) return "";
      return "\n\n" + "#".repeat(Number(tag[1])) + " " + t + "\n\n";
    }
    if (tag === "strong" || tag === "b") {
      const t = collapse(children());
      return t ? "**" + t + "**" : "";
    }
    if (tag === "em" || tag === "i") {
      const t = collapse(children());
      return t ? "*" + t + "*" : "";
    }
    if (tag === "del" || tag === "s" || tag === "strike") {
      const t = collapse(children());
      return t ? "~~" + t + "~~" : "";
    }
    if (tag === "a") {
      const href = node.getAttribute("href") || "";
      const text = collapse(children());
      if (!href || /^javascript:/i.test(href)) return text;
      if (!text || text === href) return href;
      return "[" + text + "](" + href + ")";
    }
    if (tag === "img") {
      const alt = collapse(node.getAttribute("alt"));
      return alt ? "[image: " + alt + "]" : "";
    }
    if (tag === "blockquote") {
      const inner = children().trim();
      if (!inner) return "";
      return "\n\n" + inner.split("\n").map((l) => "> " + l).join("\n") + "\n\n";
    }
    if (tag === "table") {
      const rows = Array.from(node.querySelectorAll("tr"))
        .map((tr) =>
          Array.from(tr.children)
            .filter((c) => /^(td|th)$/i.test(c.tagName))
            .map((td) => collapse(Array.from(td.childNodes).map(walk).join(" ")).replace(/\|/g, "\\|"))
        )
        .filter((r) => r.length);
      if (!rows.length) return "";
      const head = rows[0];
      const body = rows.slice(1);
      const lines = [
        "| " + head.join(" | ") + " |",
        "| " + head.map(() => "---").join(" | ") + " |",
        ...body.map((r) => "| " + r.join(" | ") + " |"),
      ];
      return "\n\n" + lines.join("\n") + "\n\n";
    }
    if (tag === "ul" || tag === "ol") {
      const items = Array.from(node.children).filter((c) => c.tagName.toLowerCase() === "li");
      if (!items.length) return children();
      const lines = items.map((li, i) => {
        const text = collapse(Array.from(li.childNodes).map(walk).join(" "));
        return (tag === "ol" ? i + 1 + ". " : "- ") + text;
      });
      return "\n\n" + lines.join("\n") + "\n\n";
    }
    if (tag === "li") {
      const t = collapse(children());
      return t ? "\n- " + t + "\n" : "";
    }
    if (["p", "div", "section", "article", "header", "footer", "main", "figure", "figcaption", "details", "summary"].includes(tag)) {
      return "\n\n" + children() + "\n\n";
    }
    return children();
  };
  return normalizeMarkdown(walk(root));
}

function pageTitle(doc, selectors, cleanups, fallback) {
  for (const sel of selectors) {
    const el = doc.querySelector(sel);
    if (!el) continue;
    let t = collapse(el.getAttribute ? el.getAttribute("content") || el.textContent : el.textContent);
    for (const [re, rep] of cleanups) t = t.replace(re, rep);
    t = t.replace(/[\u200e\u200f\u202a-\u202e]/g, "").trim();
    if (t) return t;
  }
  return fallback;
}

/* ------------------------------------------------------------------ Gemini */

/** Parse a rendered gemini.google.com/share/<id> page. */
export function parseGeminiShareHtml(html) {
  const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
  let turns = Array.from(doc.querySelectorAll("share-turn-viewer"));
  if (!turns.length) turns = Array.from(doc.querySelectorAll("share-turn-viewer, .share-turn-viewer"));
  const messages = [];

  for (const turn of turns) {
    // User prompt
    const userEl = turn.querySelector("user-query") || turn;
    const lineEls = Array.from(userEl.querySelectorAll(".query-text-line"));
    if (lineEls.length) {
      const lines = lineEls.map((el) => collapse(el.textContent));
      // Keep blank lines between paragraphs (empty <p> elements separate them).
      const text = lines
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      if (text) messages.push({ role: "user", text });
    } else {
      const qt = userEl.querySelector(".query-text");
      const t = qt ? String(qt.textContent || "").trim() : "";
      if (t) messages.push({ role: "user", text: t });
    }

    // Model response
    const mdEl =
      turn.querySelector(".markdown.markdown-main-panel") ||
      turn.querySelector("message-content .markdown") ||
      turn.querySelector("model-response .markdown") ||
      turn.querySelector(".markdown");
    if (mdEl) {
      const text = htmlToMarkdown(mdEl).trim();
      if (text) messages.push({ role: "assistant", text });
    }
  }

  if (!messages.length) {
    throw new Error("No conversation turns were found in this Gemini share. It may be private or the page layout changed.");
  }
  const title = pageTitle(
    doc,
    ["h1", 'meta[property="og:title"]', "title"],
    [
      [/^Gemini\s*[-–—]\s*/i, ""],
      [/^‎/, ""],
      [/^Gemini$/i, ""],
    ],
    "Gemini conversation"
  );
  return { title: title || "Gemini conversation", messages };
}

/* -------------------------------------------------------------------- Grok */

/** Parse a rendered grok.com/share/<id> page. */
export function parseGrokShareHtml(html) {
  const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
  let bubbles = Array.from(
    doc.querySelectorAll('[data-message-bubble], [message-bubble], [data-testid="user-message"], [data-testid="assistant-message"]')
  );
  if (!bubbles.length) bubbles = Array.from(doc.querySelectorAll('[class*="message-bubble"]'));
  bubbles = [...new Set(bubbles)];
  const messages = [];

  for (const bubble of bubbles) {
    const testid = (bubble.getAttribute("data-testid") || "").toLowerCase();
    const h2 = bubble.querySelector("h2");
    const who = collapse(h2 ? h2.textContent : "").toLowerCase();
    const responseEl = bubble.querySelector("[data-response-markdown], [data-streamdown]");
    const userEl = bubble.querySelector("[data-bubble-text]");
    const isUser = testid === "user-message" || /^you$|^user$/.test(who) || (!!userEl && !responseEl);

    if (isUser && userEl) {
      const text = String(userEl.textContent || "").trim();
      if (text) messages.push({ role: "user", text });
    } else if (responseEl) {
      const text = htmlToMarkdown(responseEl).trim();
      if (text) messages.push({ role: "assistant", text });
    }
  }

  if (!messages.length) {
    throw new Error("No conversation was found in this Grok share. It may need sign-in or the page layout changed.");
  }
  const title = pageTitle(
    doc,
    ['meta[property="og:title"]', "title", "h1"],
    [[/\s*\|\s*Shared Grok Conversation\s*$/i, ""]],
    "Grok conversation"
  );
  return { title: title || "Grok conversation", messages };
}
