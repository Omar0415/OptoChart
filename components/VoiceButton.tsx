"use client";

// A round mic button that toggles speech recognition listening on/off.
// Red when listening (with a soft pulse), blue-outlined when idle.

type Props = {
  status: "idle" | "listening" | "unsupported";
  onStart: () => void;
  onStop: () => void;
  size?: "lg" | "md";
};

export default function VoiceButton({ status, onStart, onStop, size = "lg" }: Props) {
  const listening = status === "listening";
  const unsupported = status === "unsupported";

  const dims =
    size === "lg" ? "w-28 h-28 text-base" : "w-14 h-14 text-xs";

  return (
    <button
      type="button"
      disabled={unsupported}
      onClick={listening ? onStop : onStart}
      aria-label={listening ? "Stop listening" : "Start listening"}
      className={[
        "rounded-full flex flex-col items-center justify-center shadow-md transition-all",
        "active:scale-95",
        dims,
        unsupported
          ? "bg-gray-200 text-gray-500"
          : listening
          ? "bg-red-500 text-white animate-pulse"
          : "bg-white text-brand-600 border-2 border-brand-500",
      ].join(" ")}
    >
      <MicIcon className={size === "lg" ? "w-10 h-10" : "w-6 h-6"} />
      {size === "lg" && (
        <span className="mt-1 font-medium">
          {unsupported ? "Not supported" : listening ? "Stop" : "Record"}
        </span>
      )}
    </button>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}
