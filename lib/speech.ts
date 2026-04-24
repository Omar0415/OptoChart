"use client";

// Thin React hook over the Web Speech API (webkitSpeechRecognition).
// Safari/iOS quirks we handle:
//   1. Must be started from a user gesture (we rely on the caller wiring to onClick).
//   2. Safari stops the session unpredictably — we auto-restart while the user
//      has asked us to keep listening, unless the stop came from our own stop().
//   3. Interim results are shown in a lighter style by the caller; we expose
//      them separately from the committed "final" transcript.

import { useCallback, useEffect, useRef, useState } from "react";

// The DOM lib does not ship types for webkitSpeechRecognition, so we declare
// the small surface we actually use.
type SpeechRecognitionResult = {
  0: { transcript: string };
  isFinal: boolean;
};
type SpeechRecognitionEvent = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
};
type SpeechRecognitionErrorEvent = { error: string };
type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    webkitSpeechRecognition?: SpeechRecognitionCtor;
    SpeechRecognition?: SpeechRecognitionCtor;
  }
}

export type SpeechStatus = "idle" | "listening" | "unsupported";

export type UseSpeechOptions = {
  // Called with the final (stable) transcript each time Safari commits one.
  onFinal?: (text: string) => void;
};

export function useSpeech(options: UseSpeechOptions = {}) {
  const { onFinal } = options;
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const wantListeningRef = useRef(false);
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Keep a stable ref to onFinal so re-renders don't re-wire the listener.
  const onFinalRef = useRef(onFinal);
  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  // Create the recognition object lazily once on mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) {
      setStatus("unsupported");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (e: SpeechRecognitionEvent) => {
      let interimChunk = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0].transcript;
        if (res.isFinal) {
          onFinalRef.current?.(text);
        } else {
          interimChunk += text;
        }
      }
      setInterim(interimChunk);
    };

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      // "no-speech" and "aborted" are noisy and recoverable, ignore them in UI.
      if (e.error !== "no-speech" && e.error !== "aborted") {
        setError(e.error);
      }
    };

    rec.onend = () => {
      // Safari ends the session on its own; if the user still wants to listen
      // we restart it. Otherwise we move to idle.
      if (wantListeningRef.current) {
        try {
          rec.start();
        } catch {
          // Safari throws if start() is called too quickly after stop().
          setStatus("idle");
          wantListeningRef.current = false;
        }
      } else {
        setStatus("idle");
      }
    };

    recRef.current = rec;
    return () => {
      wantListeningRef.current = false;
      try {
        rec.stop();
      } catch {
        // ignore — cleanup only
      }
    };
  }, []);

  const start = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return;
    setError(null);
    setInterim("");
    wantListeningRef.current = true;
    try {
      rec.start();
      setStatus("listening");
    } catch {
      // start() throws if already started — treat as success.
      setStatus("listening");
    }
  }, []);

  const stop = useCallback(() => {
    const rec = recRef.current;
    wantListeningRef.current = false;
    if (!rec) return;
    try {
      rec.stop();
    } catch {
      // ignore
    }
    setInterim("");
    setStatus("idle");
  }, []);

  return { status, interim, error, start, stop };
}
