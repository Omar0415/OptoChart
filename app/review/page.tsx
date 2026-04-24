"use client";

// /review — show the generated chart as editable sections. The state comes
// from sessionStorage (written by /new). "Mark Complete" wipes state and
// returns home; "Back" returns to /new with the transcript preserved.

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ChartResult, Template } from "@/lib/types";

const SS_TRANSCRIPT = "optochart:pending:transcript";
const SS_RESULT = "optochart:pending:result";
const SS_TEMPLATE = "optochart:pending:template";

export default function ReviewPage() {
  const router = useRouter();
  const [template, setTemplate] = useState<Template | null>(null);
  const [sections, setSections] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const rawResult = sessionStorage.getItem(SS_RESULT);
      const rawTemplate = sessionStorage.getItem(SS_TEMPLATE);
      if (!rawResult || !rawTemplate) {
        // Someone navigated here directly — send them back.
        router.replace("/new");
        return;
      }
      const result = JSON.parse(rawResult) as ChartResult;
      const tpl = JSON.parse(rawTemplate) as Template;
      setTemplate(tpl);
      setSections(result.sections);
      setLoaded(true);
    } catch {
      router.replace("/new");
    }
  }, [router]);

  const orderedSections = useMemo(() => {
    if (!template) return [];
    return template.sections.map((s) => ({
      name: s.name,
      content: sections[s.name] ?? "",
    }));
  }, [template, sections]);

  function updateSection(name: string, value: string) {
    setSections((prev) => ({ ...prev, [name]: value }));
  }

  function handleComplete() {
    sessionStorage.removeItem(SS_TRANSCRIPT);
    sessionStorage.removeItem(SS_RESULT);
    sessionStorage.removeItem(SS_TEMPLATE);
    router.replace("/?toast=complete");
  }

  function handleBack() {
    // Keep SS_TRANSCRIPT so /new can restore the draft.
    sessionStorage.removeItem(SS_RESULT);
    router.push("/new");
  }

  if (!loaded || !template) {
    return <main className="p-6 text-gray-500">Loading…</main>;
  }

  return (
    <main className="min-h-screen px-5 pt-6 pb-32 flex flex-col">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Review</h1>
        <span className="text-xs text-gray-500">{template.name}</span>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        {orderedSections.map((s) => (
          <SectionCard
            key={s.name}
            name={s.name}
            value={s.content}
            onChange={(v) => updateSection(s.name, v)}
          />
        ))}
      </div>

      {/* Sticky action bar so the buttons are always reachable with a thumb. */}
      <div
        className="fixed left-0 right-0 bottom-0 bg-cream/95 backdrop-blur border-t border-gray-200 px-5 pt-3 flex gap-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
      >
        <button
          type="button"
          onClick={handleBack}
          className="flex-1 py-3 rounded-2xl border border-gray-300 text-gray-700 font-medium"
        >
          Back
        </button>
        <button
          type="button"
          onClick={handleComplete}
          className="flex-[2] py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-semibold"
        >
          Mark Complete
        </button>
      </div>
    </main>
  );
}

function SectionCard({
  name,
  value,
  onChange,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-4">
      <div className="text-xs uppercase tracking-wide text-brand-600 font-semibold mb-2">
        {name}
      </div>
      <AutoGrowTextarea value={value} onChange={onChange} />
    </div>
  );
}

function AutoGrowTextarea({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  // Auto-resize textarea so the full section content is always visible without
  // inner scrollbars — much nicer for reviewing on a phone.
  return (
    <textarea
      value={value}
      onChange={(e) => {
        onChange(e.target.value);
        const el = e.currentTarget;
        el.style.height = "auto";
        el.style.height = el.scrollHeight + "px";
      }}
      ref={(el) => {
        if (el) {
          el.style.height = "auto";
          el.style.height = el.scrollHeight + "px";
        }
      }}
      className="w-full resize-none bg-transparent outline-none leading-relaxed text-gray-900"
    />
  );
}
