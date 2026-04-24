"use client";

// /new — tabbed Voice / Type input. Both paths POST to /api/generate-chart
// with the current default template, then stash the result in sessionStorage
// and navigate to /review.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import VoiceButton from "@/components/VoiceButton";
import { useSpeech } from "@/lib/speech";
import { getDefaultTemplate } from "@/lib/storage";
import type { ChartResult, Template } from "@/lib/types";

type Tab = "voice" | "type";

// Keys used to pass state through sessionStorage between /new and /review.
const SS_TRANSCRIPT = "optochart:pending:transcript";
const SS_RESULT = "optochart:pending:result";
const SS_TEMPLATE = "optochart:pending:template";

export default function NewChartPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("voice");
  const [template, setTemplate] = useState<Template | null>(null);

  // Final (committed) transcript. Separate from interim so we never lose
  // committed words when Safari restarts the session.
  const [finalText, setFinalText] = useState("");
  const [typed, setTyped] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { status, interim, error: speechError, start, stop } = useSpeech({
    onFinal: (t) =>
      setFinalText((prev) => (prev ? prev + " " + t.trim() : t.trim())),
  });

  // Load default template + restore a preserved transcript if we came back
  // from /review via the "Back" button.
  useEffect(() => {
    setTemplate(getDefaultTemplate());
    const saved = sessionStorage.getItem(SS_TRANSCRIPT);
    if (saved) {
      setFinalText(saved);
      setTyped(saved);
    }
  }, []);

  const voiceText = (finalText + (interim ? " " + interim : "")).trim();
  const textForSubmit = tab === "voice" ? finalText.trim() : typed.trim();
  const canSubmit = !!textForSubmit && !!template && !loading;

  async function handleGenerate() {
    if (!canSubmit || !template) return;

    // Make sure voice is stopped before we send.
    if (status === "listening") stop();

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/generate-chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: textForSubmit, template }),
      });
      const data = (await res.json()) as ChartResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      if (!data.sections) {
        throw new Error("Malformed response from server.");
      }
      sessionStorage.setItem(SS_TRANSCRIPT, textForSubmit);
      sessionStorage.setItem(SS_RESULT, JSON.stringify(data));
      sessionStorage.setItem(SS_TEMPLATE, JSON.stringify(template));
      router.push("/review");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      setError(msg);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen px-5 pt-6 pb-10 flex flex-col">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="text-brand-600 text-sm font-medium"
          aria-label="Back to home"
        >
          ← Home
        </Link>
        <div className="ml-auto text-xs text-gray-500">
          {template ? template.name : ""}
        </div>
      </div>

      <h1 className="text-2xl font-semibold mt-3 text-gray-900">New Chart</h1>

      <div className="mt-5 grid grid-cols-2 bg-white rounded-2xl p-1 shadow-sm">
        <TabButton active={tab === "voice"} onClick={() => setTab("voice")}>
          Voice
        </TabButton>
        <TabButton active={tab === "type"} onClick={() => setTab("type")}>
          Type
        </TabButton>
      </div>

      {tab === "voice" ? (
        <VoicePanel
          status={status}
          onStart={start}
          onStop={stop}
          finalText={finalText}
          interim={interim}
          combined={voiceText}
          onClear={() => setFinalText("")}
          speechError={speechError}
        />
      ) : (
        <TypePanel value={typed} onChange={setTyped} />
      )}

      {error && <ErrorBlock message={error} onRetry={handleGenerate} />}

      <div className="mt-6">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!canSubmit}
          className={[
            "w-full text-lg font-semibold py-4 rounded-2xl shadow-sm transition-colors",
            canSubmit
              ? "bg-brand-500 hover:bg-brand-600 text-white"
              : "bg-gray-200 text-gray-400",
          ].join(" ")}
        >
          {loading
            ? "Generating chart…"
            : tab === "voice" && status === "listening"
            ? "Generate Chart"
            : "Generate Chart"}
        </button>
      </div>
    </main>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "py-3 text-center rounded-xl font-medium transition-colors",
        active ? "bg-brand-500 text-white" : "text-gray-600",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function VoicePanel({
  status,
  onStart,
  onStop,
  finalText,
  interim,
  combined,
  onClear,
  speechError,
}: {
  status: "idle" | "listening" | "unsupported";
  onStart: () => void;
  onStop: () => void;
  finalText: string;
  interim: string;
  combined: string;
  onClear: () => void;
  speechError: string | null;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // Keep the live transcript scrolled to the bottom as words come in.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [combined]);

  return (
    <div className="mt-6 flex flex-col items-center">
      <VoiceButton status={status} onStart={onStart} onStop={onStop} />

      <div className="mt-3 text-sm text-gray-500 h-5">
        {status === "unsupported"
          ? "Voice input isn't supported in this browser."
          : status === "listening"
          ? "Listening…"
          : finalText
          ? "Ready — tap record to add more"
          : "Ready"}
      </div>

      {speechError && (
        <div className="mt-2 text-xs text-red-600">
          Voice error: {speechError}
        </div>
      )}

      <div
        ref={scrollRef}
        className="mt-4 w-full min-h-[180px] max-h-[45vh] overflow-y-auto bg-white rounded-2xl p-4 shadow-sm text-gray-900 leading-relaxed"
      >
        {combined ? (
          <>
            <span>{finalText}</span>
            {interim && (
              <span className="text-gray-400"> {interim}</span>
            )}
          </>
        ) : (
          <span className="text-gray-400">
            Tap the red button and start describing the exam. Your words will
            appear here.
          </span>
        )}
      </div>

      {finalText && (
        <button
          type="button"
          onClick={onClear}
          className="mt-3 text-xs text-gray-500 underline"
        >
          Clear transcript
        </button>
      )}
    </div>
  );
}

function TypePanel({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="mt-6">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Describe the exam here — as informal or as detailed as you like."
        className="w-full min-h-[280px] bg-white rounded-2xl p-4 shadow-sm border border-transparent focus:border-brand-400 focus:outline-none leading-relaxed"
      />
    </div>
  );
}

function ErrorBlock({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
      <div>{message}</div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 text-red-700 font-medium underline"
      >
        Try again
      </button>
    </div>
  );
}
