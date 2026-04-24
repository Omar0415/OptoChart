// POST /api/generate-chart
// Input:  { transcript: string, template: Template }
// Output: { sections: { [sectionName]: string } }
//
// Runs server-side only — the ANTHROPIC_API_KEY never touches the browser.

import { NextRequest, NextResponse } from "next/server";
import { extractJsonObject, extractText, getAnthropic, MODEL } from "@/lib/anthropic";
import type { Template } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  transcript?: string;
  template?: Template;
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON in request body." }, { status: 400 });
  }

  const { transcript, template } = body;
  if (!transcript || !transcript.trim()) {
    return NextResponse.json({ error: "Transcript is empty." }, { status: 400 });
  }
  if (!template || !Array.isArray(template.sections) || template.sections.length === 0) {
    return NextResponse.json({ error: "Template is missing or has no sections." }, { status: 400 });
  }

  const sectionSpec = template.sections
    .map((s, i) => `${i + 1}. "${s.name}" — ${s.instructions}`)
    .join("\n");
  const sectionKeys = template.sections.map((s) => `"${s.name}"`).join(", ");

  const system = [
    "You are a charting assistant for an optometry student in the United States.",
    "You receive a free-form transcript (dictated or typed) describing a patient encounter, and you produce a clean, professional chart note.",
    "",
    "Rules:",
    "- Use proper clinical optometric terminology. Examples: OD (right eye), OS (left eye), OU (both eyes), VA sc (uncorrected acuity), VA cc (corrected acuity), PERRL (pupils equal, round, reactive to light), APD (afferent pupillary defect), EOMs (extraocular movements), IOP (intraocular pressure), SLE (slit lamp exam), DFE (dilated fundus exam).",
    "- When the student uses lay language, silently translate to the correct clinical term. (e.g. \"eyes track well together\" → \"EOMs full OU, no restriction\".)",
    "- Do NOT invent findings. If the transcript does not mention something, leave it out of that section, or note \"not assessed\" if clinically expected.",
    "- Keep each section focused on its described purpose. Do not repeat content across sections.",
    "- Be concise. Use bullet points or short lines where appropriate for a clinical note.",
    "",
    `Template name: ${template.name}`,
    "Sections (use these exact names as JSON keys):",
    sectionSpec,
    "",
    "Respond with ONLY a single JSON object, no prose, no markdown fences, shaped like:",
    `{ "sections": { ${sectionKeys}: "..." } }`,
    "Every section key above must appear in the output, even if its value is a short note like \"not assessed\".",
  ].join("\n");

  try {
    const client = getAnthropic();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system,
      messages: [
        { role: "user", content: `Transcript:\n\n${transcript.trim()}` },
        // Prefill the assistant turn with "{" to force JSON output.
        { role: "assistant", content: "{" },
      ],
    });

    const raw = extractText(response.content);
    // We prefilled "{" so prepend it before parsing.
    const parsed = extractJsonObject("{" + raw) as { sections?: Record<string, unknown> };

    if (!parsed.sections || typeof parsed.sections !== "object") {
      throw new Error("Response did not include a sections object.");
    }

    // Normalize — coerce non-string values to strings and ensure every
    // template section key exists in the output.
    const out: Record<string, string> = {};
    for (const section of template.sections) {
      const v = parsed.sections[section.name];
      out[section.name] = typeof v === "string" ? v : v == null ? "" : JSON.stringify(v);
    }

    return NextResponse.json({ sections: out });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("generate-chart error:", err);
    return NextResponse.json(
      { error: `Failed to generate chart: ${message}` },
      { status: 500 },
    );
  }
}
