// Tiny UUID helper. Uses crypto.randomUUID when available (all modern Safari),
// falls back to a simple random string otherwise.

export function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
