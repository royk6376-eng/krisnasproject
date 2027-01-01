// Unit tests for the pure parsing helpers (run with: node --test ai-chat-pdf/tests/)
import test from "node:test";
import assert from "node:assert/strict";
import {
  detectPlatform,
  stripJinaEnvelope,
  repairJsonControlChars,
  extractJson,
  parseChatGPTShare,
  parseClaudeSnapshot,
  parseConversationText,
  slugifyFilename,
  roleLabel,
} from "../parse.js";

test("detectPlatform recognises the supported AI share links", () => {
  const cg = detectPlatform("https://chatgpt.com/share/69343092-91ac-800b-996c-7552461b9b70?x=1");
  assert.equal(cg.platform, "chatgpt");
  assert.equal(cg.id, "69343092-91ac-800b-996c-7552461b9b70");
  assert.equal(cg.url, "https://chatgpt.com/share/69343092-91ac-800b-996c-7552461b9b70");
  assert.equal(cg.apiUrl, "https://chatgpt.com/backend-api/share/69343092-91ac-800b-996c-7552461b9b70");
  assert.equal(detectPlatform("https://chat.openai.com/share/abc").platform, "chatgpt");

  const cl = detectPlatform("https://claude.ai/share/549c846d-f6c8-411c-9039-a9a14db376cf");
  assert.equal(cl.platform, "claude");
  assert.match(cl.apiUrl, /claude\.ai\/api\/chat_snapshots\/549c846d-f6c8-411c-9039-a9a14db376cf\?/);

  const gm = detectPlatform("https://gemini.google.com/share/66d944b0e6b9#frag");
  assert.equal(gm.platform, "gemini");
  assert.equal(gm.url, "https://gemini.google.com/share/66d944b0e6b9");

  assert.equal(detectPlatform("https://share.gemini.google/abc123").platform, "gemini");
  assert.equal(detectPlatform("https://grok.com/share/bGVnYWN5_abc").platform, "grok");
  assert.equal(detectPlatform("https://chat.deepseek.com/share/abc").platform, "deepseek");
  assert.equal(detectPlatform("https://chat.qwen.ai/s/abc").platform, "qwen");
  assert.equal(detectPlatform("https://www.perplexity.ai/search/some-slug").platform, "perplexity");
  assert.equal(detectPlatform("https://copilot.microsoft.com/shares/abc").platform, "copilot");

  const gen = detectPlatform("https://some-other-ai.example/chat/123");
  assert.equal(gen.platform, "generic");
  assert.equal(gen.url, "https://some-other-ai.example/chat/123");

  assert.equal(detectPlatform("not a url"), null);
  assert.equal(detectPlatform("javascript:alert(1)"), null);
});

test("stripJinaEnvelope removes the reader header", () => {
  const raw = "Title: Example\n\nURL Source: https://example.com\n\nMarkdown Content:\n# Hello\n\nBody text";
  assert.equal(stripJinaEnvelope(raw), "# Hello\n\nBody text");
  assert.equal(stripJinaEnvelope("plain"), "plain");
});

test("repairJsonControlChars + extractJson parse JSON containing raw newlines", () => {
  const broken = '{"title":"T","parts":["line one\nline two\tand tab"]}';
  assert.equal(repairJsonControlChars(broken), '{"title":"T","parts":["line one\\nline two\\tand tab"]}');
  const parsed = extractJson("Markdown Content:\n" + broken);
  assert.equal(parsed.parts[0], "line one\nline two\tand tab");

  const ok = extractJson('prefix {"a":1} suffix');
  assert.deepEqual(ok, { a: 1 });
  assert.throws(() => extractJson("no json here"));
});

test("parseChatGPTShare keeps visible user/assistant messages only", () => {
  const data = {
    title: "Test ChatGPT chat",
    linear_conversation: [
      { message: { author: { role: "system" }, content: { content_type: "text", parts: ["sys"] } } },
      { message: { author: { role: "user" }, content: { content_type: "text", parts: ["Hello there"] } } },
      { message: { author: { role: "assistant" }, channel: "final", content: { content_type: "text", parts: ["Hi! **bold**"] } } },
      { message: { author: { role: "assistant" }, channel: "analysis", content: { content_type: "text", parts: ["hidden thinking"] } } },
      {
        message: {
          author: { role: "assistant" },
          channel: "final",
          metadata: { is_visually_hidden_from_conversation: true },
          content: { content_type: "text", parts: ["hidden"] },
        },
      },
      { message: { author: { role: "user" }, content: { content_type: "text", parts: ["<html> prompt"] } } },
      {
        message: {
          author: { role: "assistant" },
          channel: "final",
          content: { content_type: "code", language: "python", text: "print(1)" },
        },
      },
      { message: { author: { role: "tool" }, content: { content_type: "text", parts: ["tool output"] } } },
      {},
    ],
  };
  const out = parseChatGPTShare(data);
  assert.equal(out.title, "Test ChatGPT chat");
  assert.deepEqual(out.messages, [
    { role: "user", text: "Hello there" },
    { role: "assistant", text: "Hi! **bold**" },
    { role: "user", text: "<html> prompt" },
    { role: "assistant", text: "```python\nprint(1)\n```" },
  ]);
  assert.throws(() => parseChatGPTShare({ linear_conversation: [] }), /No visible messages/);
});

test("parseChatGPTShare walks the mapping when linear_conversation is missing", () => {
  const data = {
    title: "Mapping chat",
    current_node: "c",
    mapping: {
      a: { id: "a", parent: null, children: ["b"], message: { author: { role: "system" }, content: { content_type: "text", parts: ["sys"] } } },
      b: { id: "b", parent: "a", children: ["c"], message: { author: { role: "user" }, content: { content_type: "text", parts: ["Question"] } } },
      c: { id: "c", parent: "b", children: [], message: { author: { role: "assistant" }, channel: "final", content: { content_type: "text", parts: ["Answer"] } } },
    },
  };
  const out = parseChatGPTShare(data);
  assert.deepEqual(out.messages, [
    { role: "user", text: "Question" },
    { role: "assistant", text: "Answer" },
  ]);
});

test("parseClaudeSnapshot filters tools, strips think blocks and keeps final text", () => {
  const data = {
    snapshot_name: "Claude test",
    chat_messages: [
      {
        sender: "human",
        content: [
          { type: "text", text: "Explain X" },
        ],
      },
      {
        sender: "assistant",
        content: [
          { type: "text", text: "thinking out loud" },
          { type: "tool_use", name: "search" },
          { type: "text", text: "Final answer about X" },
        ],
      },
      {
        sender: "assistant",
        content: [{ type: "text", text: "before tool" }, { type: "tool_result" }, { type: "text", text: "thinking secret response" }],
      },
    ],
  };
  // stripThinkBlocks only strips explicit  thinking tags; first assistant text is before the tool so it is dropped.
  const out = parseClaudeSnapshot(data);
  assert.equal(out.title, "Claude test");
  assert.deepEqual(out.messages, [
    { role: "user", text: "Explain X" },
    { role: "assistant", text: "Final answer about X" },
    { role: "assistant", text: "thinking secret response" },
  ]);

  const withThink = parseClaudeSnapshot({
    snapshot_name: "T",
    chat_messages: [
      { sender: "human", content: [{ type: "text", text: "q" }] },
      { sender: "assistant", content: [{ type: "text", text: " A" }] },
    ],
  });
  assert.equal(withThink.messages[1].text, "A");
  assert.throws(() => parseClaudeSnapshot({}), /did not contain messages/);
});

test("parseConversationText splits speaker-marked conversations", () => {
  const out = parseConversationText("You: hi\n\nChatGPT: hello\n\nYou: bye\n\nChatGPT: see ya");
  assert.deepEqual(out.messages, [
    { role: "user", text: "hi" },
    { role: "assistant", text: "hello" },
    { role: "user", text: "bye" },
    { role: "assistant", text: "see ya" },
  ]);

  const gem = parseConversationText("##### You said What is 2+2?\n\nWhat is 2+2?\n\nGemini said Four.");
  assert.deepEqual(gem.messages, [
    { role: "user", text: "What is 2+2?\n\nWhat is 2+2?" },
    { role: "assistant", text: "Four." },
  ]);

  const headings = parseConversationText("# My chat\n\n## User\nHello\n\n## Assistant\nWorld");
  assert.equal(headings.title, "My chat");
  assert.deepEqual(headings.messages, [
    { role: "user", text: "Hello" },
    { role: "assistant", text: "World" },
  ]);

  // A normal sentence that starts with "You " must not be treated as a speaker marker.
  const plain = parseConversationText("You can paste any text here.\nIt becomes one clean document.");
  assert.equal(plain.messages.length, 1);
  assert.equal(plain.messages[0].role, "document");
  assert.match(plain.messages[0].text, /^You can paste/);

  assert.throws(() => parseConversationText("   "), /Paste a conversation/);
});

test("slugifyFilename and roleLabel", () => {
  assert.equal(slugifyFilename("Hello World! / test"), "Hello-World-test.pdf");
  assert.equal(slugifyFilename("বাংলা কথোপকথন"), "বাংলা-কথোপকথন.pdf");
  assert.equal(slugifyFilename(""), "ai-conversation.pdf");
  assert.equal(slugifyFilename("!!!", 10), "ai-conversation.pdf");
  assert.equal(roleLabel("user", "chatgpt"), "You");
  assert.equal(roleLabel("assistant", "chatgpt"), "ChatGPT");
  assert.equal(roleLabel("assistant", "gemini"), "Gemini");
  assert.equal(roleLabel("assistant", "pasted"), "Assistant");
  assert.equal(roleLabel("document", "generic"), "Document");
});
