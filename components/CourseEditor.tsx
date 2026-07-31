"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FeatureOverride, GolfKind } from "@/lib/opencourse/schema";
import type { RenderModel } from "@/lib/renderer/RenderModel";
import { SvgRenderer } from "@/lib/renderer/SvgRenderer";
import { getTheme } from "@/lib/renderer/themes";

export interface EditorFeature {
  osmId: string;
  kind: GolfKind;
  hole: number | null;
  source: string;
  name?: string;
}

interface Props {
  slug: string;
  lat: number;
  lng: number;
  /** Deep link to this course in the FairwayMapper editor. */
  fairwayMapperUrl: string;
  model: RenderModel;
  features: EditorFeature[];
  overrides: Record<string, FeatureOverride>;
}

const KINDS: GolfKind[] = [
  "green",
  "fairway",
  "bunker",
  "tee",
  "rough",
  "water",
  "wood",
  "path",
  "hole_line",
  "pin",
];

/** OSM element URL from an id like "way/123". */
function osmUrl(osmId: string): string {
  return `https://www.openstreetmap.org/${osmId}`;
}

export function CourseEditor({
  slug,
  lat,
  lng,
  fairwayMapperUrl,
  model,
  features,
  overrides,
}: Props) {
  const router = useRouter();
  const theme = getTheme("normal");
  const holeNumbers = model.holes.map((h) => h.number);
  const [holeSel, setHoleSel] = useState<number | "unassigned">(
    holeNumbers[0] ?? "unassigned"
  );
  const [pending, setPending] = useState<Record<string, FeatureOverride>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const previewHole = model.holes.find((h) => h.number === holeSel);

  const rows = useMemo(() => {
    const effective = (f: EditorFeature) => ({
      kind: pending[f.osmId]?.kind ?? f.kind,
      hole: pending[f.osmId]?.hole !== undefined ? pending[f.osmId].hole : f.hole,
      hidden: pending[f.osmId]?.hidden ?? false,
    });
    return features
      .map((f) => ({ f, eff: effective(f) }))
      .filter(({ eff }) =>
        holeSel === "unassigned" ? eff.hole == null : eff.hole === holeSel
      );
  }, [features, pending, holeSel]);

  function stage(osmId: string, patch: FeatureOverride) {
    setPending((p) => ({ ...p, [osmId]: { ...p[osmId], ...patch } }));
  }

  async function save() {
    if (Object.keys(pending).length === 0) return;
    setBusy("save");
    setMessage(null);
    try {
      const res = await fetch(`/api/courses/${slug}/overrides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overrides: pending }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setPending({});
      setMessage("Saved — corrections will survive re-imports.");
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function reimport() {
    setBusy("reimport");
    setMessage(null);
    try {
      const res = await fetch(`/api/courses/${slug}/reimport`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Re-import failed");
      setMessage(`Refreshed from OSM: ${data.features} features, ${data.holes} holes.`);
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <a
          href={`https://www.openstreetmap.org/edit#map=17/${lat}/${lng}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 hover:bg-neutral-50"
        >
          Edit geometry in OSM iD ↗
        </a>
        <a
          href={fairwayMapperUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 hover:bg-neutral-50"
        >
          Edit in FairwayMapper ↗
        </a>
        <button
          onClick={reimport}
          disabled={busy != null}
          className="rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-sky-800 hover:bg-sky-100 disabled:opacity-50"
        >
          {busy === "reimport" ? "Re-importing…" : "Re-import from OSM"}
        </button>
        <div className="ml-auto flex items-center gap-2">
          {Object.keys(pending).length > 0 && (
            <span className="text-xs text-amber-700">
              {Object.keys(pending).length} unsaved change(s)
            </span>
          )}
          <button
            onClick={save}
            disabled={busy != null || Object.keys(pending).length === 0}
            className="rounded-md bg-green-600 px-4 py-1.5 font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {busy === "save" ? "Saving…" : "Save corrections"}
          </button>
        </div>
      </div>

      {message && <p className="text-sm text-neutral-600">{message}</p>}

      <div className="flex flex-wrap gap-1.5">
        {holeNumbers.map((n) => (
          <button
            key={n}
            onClick={() => setHoleSel(n)}
            className={`h-9 w-9 rounded-md text-sm font-medium ${
              holeSel === n
                ? "bg-green-600 text-white"
                : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
            }`}
          >
            {n}
          </button>
        ))}
        <button
          onClick={() => setHoleSel("unassigned")}
          className={`rounded-md px-3 text-sm font-medium ${
            holeSel === "unassigned"
              ? "bg-amber-500 text-white"
              : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
          }`}
        >
          unassigned
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,300px)_1fr]">
        <div
          className="h-fit overflow-hidden rounded-xl border border-neutral-200"
          style={{ background: theme.background }}
        >
          {previewHole ? (
            <SvgRenderer hole={previewHole} theme={theme} className="w-full" />
          ) : (
            <p className="p-6 text-sm text-neutral-500">
              {holeSel === "unassigned"
                ? "Unassigned features render on no hole."
                : "No preview."}
            </p>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-3 py-2">Feature</th>
                <th className="px-3 py-2">Kind</th>
                <th className="px-3 py-2">Hole</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map(({ f, eff }) => (
                <tr key={f.osmId} className={eff.hidden ? "opacity-40" : ""}>
                  <td className="px-3 py-2">
                    <a
                      href={osmUrl(f.osmId)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-700 hover:underline"
                    >
                      {f.osmId}
                    </a>
                    {f.name && (
                      <span className="ml-2 text-xs text-neutral-400">{f.name}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={eff.kind}
                      onChange={(e) =>
                        stage(f.osmId, { kind: e.target.value as GolfKind })
                      }
                      className="rounded border border-neutral-300 px-1.5 py-1"
                    >
                      {KINDS.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={1}
                      max={36}
                      value={eff.hole ?? ""}
                      placeholder="—"
                      onChange={(e) =>
                        stage(f.osmId, {
                          hole: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="w-16 rounded border border-neutral-300 px-1.5 py-1"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => stage(f.osmId, { hidden: !eff.hidden })}
                      className="text-xs text-neutral-500 hover:text-red-600"
                    >
                      {eff.hidden ? "unhide" : "hide"}
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-neutral-400">
                    No features here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-neutral-400">
        {Object.keys(overrides).length} saved override(s) on this course.
      </p>

      <Link href={`/course/${slug}`} className="text-sm text-green-700 hover:underline">
        ← Back to course
      </Link>
    </div>
  );
}
