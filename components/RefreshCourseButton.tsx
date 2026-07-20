"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Re-download a course from OpenStreetMap — e.g. after mapping it in
 * FairwayMapper or iD. Saved overrides are re-applied server-side.
 */
export function RefreshCourseButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${slug}/reimport`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Refresh failed");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={refresh}
        disabled={busy}
        title="Re-download the latest OSM data for this course"
        className="rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-sm text-sky-800 hover:bg-sky-100 disabled:opacity-50"
      >
        {busy ? "Refreshing…" : "Refresh from OSM"}
      </button>
      {error && <p className="max-w-56 text-right text-xs text-red-600">{error}</p>}
    </div>
  );
}
