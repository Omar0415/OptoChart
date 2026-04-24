"use client";

import { useEffect, useState } from "react";

// Lightweight auto-dismissing toast. Mounted by the home page when it sees
// the "?toast=..." query param, shown for ~2.5s then fades out.

type Props = {
  message: string | null;
  onClose: () => void;
};

export default function Toast({ message, onClose }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) return;
    setVisible(true);
    const hideTimer = setTimeout(() => setVisible(false), 2200);
    const closeTimer = setTimeout(() => onClose(), 2600);
    return () => {
      clearTimeout(hideTimer);
      clearTimeout(closeTimer);
    };
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div
      className={[
        "fixed left-1/2 -translate-x-1/2 bottom-10 z-50",
        "bg-gray-900 text-white text-sm px-4 py-3 rounded-full shadow-lg",
        "transition-opacity duration-300",
        visible ? "opacity-100" : "opacity-0",
      ].join(" ")}
      role="status"
    >
      {message}
    </div>
  );
}
