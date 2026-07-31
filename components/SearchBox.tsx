"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { GolfSearchResult } from "@/lib/photon";

export function SearchBox() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GolfSearchResult[]>([]);
  const [places, setPlaces] = useState<GolfSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([]);
        setPlaces([]);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        setPlaces(data.places ?? []);
      } catch {
        setError("Search failed");
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query]);

  async function select(r: GolfSearchResult) {
    setImporting(r.displayName);
    setError(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: r.name,
          lat: r.lat,
          lng: r.lng,
          bbox: r.bbox,
          country: r.country,
          osmType: r.osmType,
          osmId: r.osmId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");
      router.push(`/course/${data.slug}`);
    } catch (err) {
      setError((err as Error).message);
      setImporting(null);
    }
  }

  /** Course isn't in OSM — create it at a chosen place. */
  async function createAt(place: GolfSearchResult) {
    setImporting(`new course "${query}"`);
    setError(null);
    try {
      const res = await fetch("/api/v1/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: query.trim(),
          lat: place.lat,
          lng: place.lng,
          country: place.country,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Create failed");
      router.push(`/course/${data.slug}`);
    } catch (err) {
      setError((err as Error).message);
      setImporting(null);
    }
  }

  return (
    <div className="w-full max-w-xl">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a golf course…"
        aria-label="Search by course or place"
        className="w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-neutral-900 shadow-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/30"
      />

      {loading && (
        <p className="mt-2 text-sm text-neutral-500">Searching…</p>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {results.length > 0 && (
        <ul className="mt-2 divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
          {results.map((r) => (
            <li key={`${r.osmType}/${r.osmId}`}>
              <button
                onClick={() => select(r)}
                disabled={importing != null}
                className="flex w-full flex-col items-start px-4 py-3 text-left hover:bg-green-50 disabled:opacity-50"
              >
                <span className="font-medium text-neutral-900">{r.name}</span>
                <span className="text-xs text-neutral-500">
                  {r.displayName}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!loading &&
        !importing &&
        query.trim().length >= 3 &&
        results.length === 0 &&
        places.length > 0 && (
          <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-medium text-amber-900">
              No golf course named “{query}” found in OpenStreetMap.
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Create it — pick where it is, then map its holes in OSM and
              re-import:
            </p>
            <ul className="mt-2 space-y-1">
              {places.map((p) => (
                <li key={`${p.osmType}/${p.osmId}`}>
                  <button
                    onClick={() => createAt(p)}
                    className="w-full rounded-md bg-white px-3 py-2 text-left text-sm shadow-sm hover:bg-amber-100"
                  >
                    <span className="font-medium">Create near</span>{" "}
                    {p.displayName}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

      {importing && (
        <p className="mt-3 text-sm text-green-700">
          Importing OSM data for <strong>{importing}</strong>… this can take a
          moment.
        </p>
      )}
    </div>
  );
}
