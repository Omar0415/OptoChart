// All localStorage reads/writes for templates.
// Everything here is client-only — never import from a server component
// without guarding with a "use client" wrapper.

import { STARTER_TEMPLATES } from "./starter-templates";
import type { Template } from "./types";

const KEY = "optochart:templates:v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

// Read templates from localStorage. On first run (or if storage is empty/corrupt)
// we seed the starter templates so the app always has at least one default.
export function loadTemplates(): Template[] {
  if (!isBrowser()) return STARTER_TEMPLATES;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      saveTemplates(STARTER_TEMPLATES);
      return STARTER_TEMPLATES;
    }
    const parsed = JSON.parse(raw) as Template[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      saveTemplates(STARTER_TEMPLATES);
      return STARTER_TEMPLATES;
    }
    // Make sure both starter templates always exist — if the user somehow lost
    // one, re-seed the missing ones without touching their custom templates.
    const merged = [...parsed];
    for (const starter of STARTER_TEMPLATES) {
      if (!merged.some((t) => t.id === starter.id)) {
        merged.push({ ...starter, isDefault: false });
      }
    }
    return merged;
  } catch {
    saveTemplates(STARTER_TEMPLATES);
    return STARTER_TEMPLATES;
  }
}

export function saveTemplates(templates: Template[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(KEY, JSON.stringify(templates));
}

export function getDefaultTemplate(): Template {
  const templates = loadTemplates();
  const def = templates.find((t) => t.isDefault);
  return def ?? templates[0];
}

export function getTemplateById(id: string): Template | undefined {
  return loadTemplates().find((t) => t.id === id);
}

// Upsert — if a template with this id exists replace it, otherwise append.
export function upsertTemplate(template: Template): Template[] {
  const templates = loadTemplates();
  const idx = templates.findIndex((t) => t.id === template.id);
  if (idx >= 0) {
    templates[idx] = template;
  } else {
    templates.push(template);
  }
  saveTemplates(templates);
  return templates;
}

export function deleteTemplate(id: string): Template[] {
  const templates = loadTemplates().filter((t) => t.id !== id);
  // If we just deleted the default, promote the first remaining template.
  if (!templates.some((t) => t.isDefault) && templates.length > 0) {
    templates[0].isDefault = true;
  }
  saveTemplates(templates);
  return templates;
}

export function setDefaultTemplate(id: string): Template[] {
  const templates = loadTemplates().map((t) => ({ ...t, isDefault: t.id === id }));
  saveTemplates(templates);
  return templates;
}
