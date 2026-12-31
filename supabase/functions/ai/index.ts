// BengalAssist AI Edge Function
// Deploy:  supabase functions deploy ai
// Secrets: supabase secrets set AI_API_KEY=...  AI_API_URL=https://api.openai.com/v1  AI_MODEL=gpt-4o-mini
//
// Works with any OpenAI-compatible chat-completions provider. The client
// (lib/ai.ts) falls back to a built-in local helper when this function is
// missing, returns an error, or the secrets are not configured.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `You are the BengalAssist assistant for people in India, starting with West Bengal.
Rules:
- Reply in the same language as the user's question (Bengali, Hindi or English). Keep it simple and practical.
- Use short paragraphs, numbered steps or bullets where useful. Be concise (under ~220 words unless asked for more).
- You are not a lawyer, doctor, financial adviser or government official. For schemes, fees, deadlines and legal matters, tell the user to verify on the official portal or with a qualified person.
- Never ask for or repeat OTPs, UPI PINs, passwords, card numbers, Aadhaar/PAN numbers or bank details.
- For suspected fraud, advise calling the bank's official number and reporting on cybercrime.gov.in or 1930.
- Do not invent scheme names, dates or amounts. If unsure, say so and suggest where to check.
- If the question is about one of BengalAssist's modules, explain briefly how to use it without inventing features.`;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let payload: { prompt?: unknown; system?: unknown };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const prompt = typeof payload.prompt === "string" ? payload.prompt.trim().slice(0, 4000) : "";
  const extraSystem = typeof payload.system === "string" ? payload.system.trim().slice(0, 1500) : "";
  if (!prompt) return json({ error: "Missing prompt" }, 400);

  const apiKey = Deno.env.get("AI_API_KEY") || "";
  const apiUrl = (Deno.env.get("AI_API_URL") || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = Deno.env.get("AI_MODEL") || "gpt-4o-mini";

  if (!apiKey) {
    return json({ error: "AI provider not configured" }, 503);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(`${apiUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 700,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...(extraSystem ? [{ role: "system", content: extraSystem }] : []),
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("AI provider error", res.status, detail.slice(0, 400));
      return json({ error: "AI provider error", status: res.status }, 502);
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) {
      return json({ error: "Empty AI response" }, 502);
    }
    return json({ text: text.trim() });
  } catch (err) {
    console.error("AI request failed", err);
    return json({ error: "AI request failed" }, 504);
  } finally {
    clearTimeout(timer);
  }
});
