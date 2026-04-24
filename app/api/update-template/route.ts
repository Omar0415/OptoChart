// POST /api/update-template
// Input:  { messages: ChatMessage[], currentTemplate: TemplateDraft | null }
// Output: { reply: string, updatedTemplate: TemplateDraft | null }
//
// Claude acts as a conversational template builder. After each user turn we
// ask it to both (a) reply conversationally and (b) return the current best
// guess at the template structure.

import { NextRequest, NextResponse } from "next/server";
import { extractJsonObject, extractText, getAnthropic, MODEL } from "@/lib/anthropic";
import type { ChatMessage, TemplateDraft } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  messages?: ChatMessage[];
  currentTemplate?: TemplateDraft | null;
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON in request body." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const currentTemplate = body.currentTemplate ?? null;

  if (messages.length === 0) {
    return NextResponse.json({ error: "No messages supplied." }, { status: 400 });
  }

  const system = [
    "You are helping an optometry student design a chart note template by chatting with her.",
    "Your job is to turn her description into a clean, practical template made up of named sections. Each section has a short 'instructions' string describing what kind of content Claude should place there when later generating a real chart from a patient transcript.",
    "",
    "How to behave:",
    "- Ask a clarifying question only when the answer materially changes the template. Otherwise, make reasonable defaults and show them.",
    "- Prefer fewer, purposeful sections over many narrow ones. 4–8 sections is typical.",
    "- Use plain English in the 'instructions' fields. They are prompts for yourself later, so be specific about what data belongs there.",
    "- Keep conversational replies short and warm. One or two sentences. No markdown headers.",
    "- Update the template after every user turn based on the full conversation so far.",
    "- If the user hasn't given you enough to propose anything yet, return null for the template and ask a focused question.",
    "",
    "Respond with ONLY a single JSON object, no prose, no markdown fences, shaped like:",
    `{ "reply": "short message to the user", "template": { "name": "string", "sections": [{ "name": "string", "instructions": "string" }] } | null }`,
    "",
    currentTemplate
      ? `Current draft template (from the previous turn):\n${JSON.stringify(currentTemplate, null, 2)}`
      : "There is no draft template yet.",
  ].join("\n");

  try {
    const client = getAnthropic();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system,
      messages: [
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        // Force JSON-only output by prefilling "{".
        { role: "assistant" as const, content: "{" },
      ],
    });

    const raw = extractText(response.content);
    const parsed = extractJsonObject("{" + raw) as {
      reply?: unknown;
      template?: unknown;
    };

    const reply = typeof parsed.reply === "string" ? parsed.reply : "";
    let updatedTemplate: TemplateDraft | null = null;

    if (parsed.template && typeof parsed.template === "object") {
      const t = parsed.template as { name?: unknown; sections?: unknown };
      if (
        typeof t.name === "string" &&
        Array.isArray(t.sections) &&
        t.sections.every(
          (s) =>
            s &&
            typeof s === "object" &&
            typeof (s as { name: unknown }).name === "string" &&
            typeof (s as { instructions: unknown }).instructions === "string",
        )
      ) {
        updatedTemplate = {
          name: t.name,
          sections: (t.sections as { name: string; instructions: string }[]).map((s) => ({
            name: s.name,
            instructions: s.instructions,
          })),
        };
      }
    }

    return NextResponse.json({ reply, updatedTemplate });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("update-template error:", err);
    return NextResponse.json(
      { error: `Failed to update template: ${message}` },
      { status: 500 },
    );
  }
}
