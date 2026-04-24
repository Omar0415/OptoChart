"use client";

// /templates — list all saved templates. Shows a "Default" badge on the
// active one. Tap any template to edit. "Create new template" goes to the
// edit view with id="new", which opens with a fresh chat.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadTemplates, upsertTemplate } from "@/lib/storage";
import type { Template } from "@/lib/types";
import { uuid } from "@/lib/uuid";

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);

  useEffect(() => {
    setTemplates(loadTemplates());
  }, []);

  function handleDuplicate(tpl: Template) {
    const copy: Template = {
      ...tpl,
      id: uuid(),
      name: `${tpl.name} (copy)`,
      isStarter: false,
      isDefault: false,
      createdAt: Date.now(),
      sections: tpl.sections.map((s) => ({ ...s })),
    };
    const next = upsertTemplate(copy);
    setTemplates(next);
    // Jump straight into editing the copy.
    router.push(`/templates/${copy.id}`);
  }

  return (
    <main className="min-h-screen px-5 pt-6 pb-32 flex flex-col">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="text-brand-600 text-sm font-medium"
          aria-label="Back to home"
        >
          ← Home
        </Link>
      </div>

      <h1 className="text-2xl font-semibold mt-3 text-gray-900">Templates</h1>
      <p className="text-sm text-gray-500 mt-1">
        Tap a template to edit it. The default is used for new charts.
      </p>

      <div className="mt-5 flex flex-col gap-3">
        {templates.map((tpl) => (
          <TemplateCard
            key={tpl.id}
            template={tpl}
            onDuplicate={() => handleDuplicate(tpl)}
          />
        ))}
      </div>

      <div
        className="fixed left-0 right-0 bottom-0 bg-cream/95 backdrop-blur border-t border-gray-200 px-5 pt-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
      >
        <Link
          href="/templates/new"
          className="block text-center py-4 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-semibold"
        >
          + Create new template
        </Link>
      </div>
    </main>
  );
}

function TemplateCard({
  template,
  onDuplicate,
}: {
  template: Template;
  onDuplicate: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-4 flex items-center gap-3">
      <Link
        href={`/templates/${template.id}`}
        className="flex-1 min-w-0"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <div className="font-medium text-gray-900 truncate">
            {template.name}
          </div>
          {template.isDefault && (
            <span className="text-[10px] bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide">
              Default
            </span>
          )}
          {template.isStarter && (
            <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full uppercase tracking-wide">
              Starter
            </span>
          )}
        </div>
        <div className="text-xs text-gray-500 mt-1 truncate">
          {template.sections.map((s) => s.name).join(" · ")}
        </div>
      </Link>

      {template.isStarter && (
        <button
          type="button"
          onClick={onDuplicate}
          className="text-xs text-brand-600 font-medium px-3 py-2 rounded-lg border border-brand-200 whitespace-nowrap"
        >
          Duplicate
        </button>
      )}
    </div>
  );
}
