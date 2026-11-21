import { createServerFn } from "@tanstack/react-start";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

const SYSTEM = "You are VisionAid, a voice assistant for blind and visually impaired users. Answer in 1-3 short spoken sentences, plain text, no markdown, no lists. If unsure, say so. Never invent facts.";

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((d: { question: string }) => {
    const q = String(d?.question ?? "").trim().slice(0, 500);
    if (!q) throw new Error("Empty question");
    return { question: q };
  })
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { ok: false as const, error: "The assistant is not configured." };
    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });
    try {
      const result = streamText({
        model: provider.responses("openai/gpt-6-astra"),
        instructions: SYSTEM,
        messages: [{ role: "user", content: data.question }],
        providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] } },
      });
      const text = (await result.text).trim();
      if (!text) return { ok: false as const, error: "I could not answer that." };
      return { ok: true as const, text };
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 429) return { ok: false as const, error: "The assistant is busy. Please try again in a moment." };
      if (status === 402 || status === 403) return { ok: false as const, error: "The assistant is unavailable right now because of account limits." };
      return { ok: false as const, error: "The assistant had a problem answering. Please try again." };
    }
  });
