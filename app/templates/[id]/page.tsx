"use client";

// /templates/[id] — chat with Claude to build/edit a template.
//   - id = "new" means we're building a brand new template (shows the opening
//          Claude greeting, no draft yet).
//   - any other id loads the existing template and uses it as the starting
//          draft; the chat history is not persisted so each edit session
//          starts fresh.
//
// Layout:
//   top bar: back + Save / Set Default / Delete
//   middle:  live preview of the current draft template
//   bottom:  chat log + input (voice or typed)

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import VoiceButton from "@/components/VoiceButton";
import { useSpeech } from "@/lib/speech";
import {
  deleteTemplate,
  getTemplateById,
  setDefaultTemplate,
  upsertTemplate,
} from "@/lib/storage";
import type { ChatMessage, Template, TemplateDraft } from "@/lib/types";
import { uuid } from "@/lib/uuid";

const OPENING_MESSAGE: ChatMessage = {
  role: "assistant",
  content:
    "What kind of chart template would you like to build? Tell me about it in your own words — what sections you want, what each should capture, any specific conventions your program uses.",
};

export default function TemplateEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const isNew = id === "new";

  // The existing template being edited, if any.
  const [existing, setExisting] = useState<Template | null>(null);
  // The current working draft — updated by Claude after each chat turn.
  const [draft, setDraft] = useState<TemplateDraft | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([OPENING_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice input for the chat box. Final chunks are appended to the text field.
  const { status, interim, start, stop } = useSpeech({
    onFinal: (t) => setInput((prev) => (prev ? prev + " " + t.trim() : t.trim())),
  });

  // Initial load — pull the existing template if we're editing one.
  useEffect(() => {
    if (isNew) return;
    const t = getTemplateById(id);
    if (!t) {
      router.replace("/templates");
      return;
    }
    setExisting(t);
    setDraft({ name: t.name, sections: t.sections.map((s) => ({ ...s })) });
    // Seed an assistant message that acknowledges the existing template, so
    // the chat is not empty when she opens it.
    setMessages([
      {
        role: "assistant",
        content: `You're editing "${t.name}". Tell me what you'd like to change — add a section, rename one, tweak what goes where.`,
      },
    ]);
  }, [id, isNew, router]);

  async function handleSend() {
    const text = input.trim();
    if (!text || sending) return;
    if (status === "listening") stop();

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/update-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages,
          currentTemplate: draft,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        updatedTemplate?: TemplateDraft | null;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);

      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply as string },
        ]);
      }
      if (data.updatedTemplate) {
        setDraft(data.updatedTemplate);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      setError(msg);
    } finally {
      setSending(false);
    }
  }

  function handleSave() {
    if (!draft) {
      alert("No template to save yet. Chat with Claude first.");
      return;
    }
    const defaultName = existing?.name ?? draft.name ?? "My Template";
    const name = window.prompt("Name this template:", defaultName);
    if (!name) return;

    const toSave: Template = existing
      ? {
          ...existing,
          name,
          sections: draft.sections,
        }
      : {
          id: uuid(),
          name,
          isStarter: false,
          isDefault: false,
          createdAt: Date.now(),
          sections: draft.sections,
        };

    upsertTemplate(toSave);
    router.push("/templates");
  }

  function handleSetDefault() {
    if (!existing) {
      alert("Save this template first, then you can set it as default.");
      return;
    }
    setDefaultTemplate(existing.id);
    router.push("/templates");
  }

  function handleDelete() {
    if (!existing) {
      router.push("/templates");
      return;
    }
    if (existing.isStarter) {
      alert("Starter templates can't be deleted. You can duplicate one instead.");
      return;
    }
    const ok = window.confirm(`Delete "${existing.name}"? This can't be undone.`);
    if (!ok) return;
    deleteTemplate(existing.id);
    router.push("/templates");
  }

  const canDelete = !!existing && !existing.isStarter;

  return (
    <main className="min-h-screen flex flex-col">
      <TopBar
        onBack={() => router.push("/templates")}
        onSave={handleSave}
        onSetDefault={handleSetDefault}
        onDelete={canDelete ? handleDelete : null}
        canSave={!!draft}
        existingIsDefault={existing?.isDefault ?? false}
      />

      <TemplatePreview draft={draft} />

      <ChatLog messages={messages} sending={sending} />

      {error && (
        <div className="px-5 pb-2">
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
            {error}
          </div>
        </div>
      )}

      <InputBar
        value={input}
        onChange={setInput}
        onSend={handleSend}
        sending={sending}
        voiceStatus={status}
        voiceInterim={interim}
        onVoiceStart={start}
        onVoiceStop={stop}
      />
    </main>
  );
}

function TopBar({
  onBack,
  onSave,
  onSetDefault,
  onDelete,
  canSave,
  existingIsDefault,
}: {
  onBack: () => void;
  onSave: () => void;
  onSetDefault: () => void;
  onDelete: (() => void) | null;
  canSave: boolean;
  existingIsDefault: boolean;
}) {
  return (
    <div className="sticky top-0 z-20 bg-cream/95 backdrop-blur border-b border-gray-200 px-4 py-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="text-brand-600 text-sm font-medium"
          aria-label="Back to templates"
        >
          ← Templates
        </button>
        <div className="ml-auto flex items-center gap-2">
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="text-xs text-red-600 font-medium px-3 py-2 rounded-lg border border-red-200"
            >
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={onSetDefault}
            disabled={existingIsDefault}
            className="text-xs font-medium px-3 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-40"
          >
            {existingIsDefault ? "Default ✓" : "Set Default"}
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!canSave}
            className="text-xs font-semibold px-3 py-2 rounded-lg bg-brand-500 text-white disabled:bg-gray-300"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function TemplatePreview({ draft }: { draft: TemplateDraft | null }) {
  return (
    <div className="px-5 pt-4">
      <div className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold mb-2">
        Live preview
      </div>
      {!draft ? (
        <div className="bg-white rounded-2xl shadow-sm p-4 text-sm text-gray-500">
          No sections yet. Tell Claude what you want the template to contain.
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <div className="font-semibold text-gray-900">{draft.name}</div>
          <div className="mt-2 flex flex-col gap-2">
            {draft.sections.map((s, i) => (
              <div key={i} className="border-l-2 border-brand-300 pl-3">
                <div className="text-sm font-medium text-gray-900">{s.name}</div>
                <div className="text-xs text-gray-500">{s.instructions}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ChatLog({
  messages,
  sending,
}: {
  messages: ChatMessage[];
  sending: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const rendered = useMemo(() => messages, [messages]);

  // Scroll to bottom whenever a new message arrives.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [rendered, sending]);

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3"
    >
      {rendered.map((m, i) => (
        <div
          key={i}
          className={[
            "max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed",
            m.role === "user"
              ? "self-end bg-brand-500 text-white"
              : "self-start bg-white text-gray-900 shadow-sm",
          ].join(" ")}
        >
          {m.content}
        </div>
      ))}
      {sending && (
        <div className="self-start bg-white text-gray-500 shadow-sm rounded-2xl px-4 py-2 text-sm">
          Thinking…
        </div>
      )}
    </div>
  );
}

function InputBar({
  value,
  onChange,
  onSend,
  sending,
  voiceStatus,
  voiceInterim,
  onVoiceStart,
  onVoiceStop,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  sending: boolean;
  voiceStatus: "idle" | "listening" | "unsupported";
  voiceInterim: string;
  onVoiceStart: () => void;
  onVoiceStop: () => void;
}) {
  // Live interim voice is shown appended to the text box in a muted color,
  // so the user can see what they're about to commit.
  const displayValue =
    voiceStatus === "listening" && voiceInterim
      ? `${value}${value ? " " : ""}${voiceInterim}`
      : value;

  return (
    <div
      className="sticky bottom-0 bg-cream/95 backdrop-blur border-t border-gray-200 px-3 pt-3 flex items-end gap-2"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
    >
      <VoiceButton
        size="md"
        status={voiceStatus}
        onStart={onVoiceStart}
        onStop={onVoiceStop}
      />
      <textarea
        value={displayValue}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Describe the template…"
        rows={2}
        className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-transparent focus:border-brand-400 focus:outline-none resize-none"
      />
      <button
        type="button"
        onClick={onSend}
        disabled={sending || !value.trim()}
        className="h-14 px-4 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-semibold disabled:bg-gray-300"
      >
        Send
      </button>
    </div>
  );
}
