"use client";

// Home screen. Big "New Chart" button. Small Templates link top right.
// Shows the current default template name so she knows what Claude will use.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Toast from "@/components/Toast";
import { getDefaultTemplate } from "@/lib/storage";

function HomeInner() {
  const router = useRouter();
  const search = useSearchParams();
  const [defaultName, setDefaultName] = useState<string>("…");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setDefaultName(getDefaultTemplate().name);
  }, []);

  // Check for a "chart complete" toast coming back from the review screen.
  useEffect(() => {
    if (search.get("toast") === "complete") {
      setToast("Chart complete");
      // Drop the query param so it doesn't re-fire on refresh.
      router.replace("/");
    }
  }, [search, router]);

  return (
    <main className="min-h-screen px-6 pt-8 pb-12 flex flex-col">
      <div className="flex items-start justify-between">
        <h1 className="text-3xl font-semibold text-brand-700 tracking-tight">
          OptoChart
        </h1>
        <Link
          href="/templates"
          className="text-sm text-brand-600 font-medium underline-offset-2 hover:underline"
        >
          Templates
        </Link>
      </div>

      <div className="mt-2 text-sm text-gray-500">
        Using template:{" "}
        <span className="font-medium text-gray-800">{defaultName}</span>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <Link
          href="/new"
          className="w-full max-w-sm text-center bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white text-xl font-semibold py-8 rounded-3xl shadow-md transition-colors"
        >
          New Chart
        </Link>
      </div>

      <p className="text-center text-xs text-gray-400 pb-2">
        Voice or typed notes → clean chart
      </p>

      <Toast message={toast} onClose={() => setToast(null)} />
    </main>
  );
}

export default function HomePage() {
  // useSearchParams requires a Suspense boundary in app-router.
  return (
    <Suspense fallback={<main className="p-6">Loading…</main>}>
      <HomeInner />
    </Suspense>
  );
}
