// Server-only helper for talking to the Anthropic API.
// This file must never be imported from a client component.

import Anthropic from "@anthropic-ai/sdk";

// Single model constant so upgrades happen in one place.
export const MODEL = "claude-sonnet-4-5";

let _client: Anthropic | null = null;

export function getAnthropic(): Anthropic {
  if (_client) return _client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Copy .env.example to .env.local and paste your key.",
    );
  }
  _client = new Anthropic({ apiKey });
  return _client;
}

// Pulls the plain text out of a messages.create response. The SDK returns a
// ContentBlock array — we only ever expect text for this app.
export function extractText(blocks: Anthropic.Messages.ContentBlock[]): string {
  return blocks
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
}

// Claude sometimes wraps JSON in ```json fences or adds a short prefix even
// when asked not to. This extractor is forgiving: it pulls the first {...}
// block that balances braces correctly.
export function extractJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  if (start === -1) throw new Error("No JSON object found in response.");
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const slice = text.slice(start, i + 1);
        return JSON.parse(slice);
      }
    }
  }
  throw new Error("Unbalanced JSON in response.");
}
