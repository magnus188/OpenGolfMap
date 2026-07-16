"use client";

import { useState } from "react";
import Link from "next/link";
import type { RenderModel } from "@/lib/renderer/RenderModel";
import { SvgRenderer } from "@/lib/renderer/SvgRenderer";
import { DEFAULT_THEME_ID, getTheme, themeList } from "@/lib/renderer/themes";

interface Props {
  model: RenderModel;
}

export function CourseViewer({ model }: Props) {
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);
  const [holeIndex, setHoleIndex] = useState(0);
  const [teeLabel, setTeeLabel] = useState<string | null>(null);

  const theme = getTheme(themeId);
  const hole = model.holes[holeIndex];
  // Keep the chosen tee across holes when the label exists there (e.g. "yellow"
  // on every hole); otherwise fall back to the back tee.
  const tees = hole?.tees ?? [];
  const activeTee =
    tees.find((t) => t.label === teeLabel) ?? tees[0] ?? null;

  if (model.holes.length === 0) {
    return (
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-6 text-amber-800">
        <p className="font-medium">No renderable holes found.</p>
        <p className="mt-1 text-sm">
          OSM had {model.unassignedCount} golf features but no{" "}
          <code>golf=hole</code> play-lines to attach them to. Try a
          better-mapped course.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1">
          {themeList.map((t) => (
            <button
              key={t.id}
              onClick={() => setThemeId(t.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                t.id === themeId
                  ? "bg-green-600 text-white"
                  : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <span>
            Hole {hole.number}
            {hole.par ? ` · Par ${hole.par}` : ""}
            {activeTee?.yards != null
              ? ` · ${activeTee.yards} yds (${activeTee.label})`
              : ""}
          </span>
        </div>
      </div>

      {tees.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs uppercase tracking-wide text-neutral-400">
            Tees
          </span>
          {tees.map((t) => (
            <button
              key={t.label}
              onClick={() => setTeeLabel(t.label)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition ${
                t.label === activeTee?.label
                  ? "bg-amber-500 text-white"
                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
              }`}
            >
              {t.label}
              {t.yards != null ? ` · ${t.yards}y` : ""}
            </button>
          ))}
        </div>
      )}

      <div
        className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-neutral-200 shadow-sm"
        style={{ background: theme.background }}
      >
        <SvgRenderer
          hole={hole}
          theme={theme}
          selectedTee={activeTee?.label ?? null}
          className="h-full w-full"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {model.holes.map((h, i) => (
          <button
            key={h.number}
            onClick={() => setHoleIndex(i)}
            className={`h-9 w-9 rounded-md text-sm font-medium transition ${
              i === holeIndex
                ? "bg-green-600 text-white"
                : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
            }`}
          >
            {h.number}
          </button>
        ))}
      </div>

      {model.unassignedCount > 0 && (
        <p className="text-xs text-neutral-400">
          {model.unassignedCount} feature(s) could not be assigned to a hole.
        </p>
      )}

      <Link href="/" className="text-sm text-green-700 hover:underline">
        ← Back to search
      </Link>
    </div>
  );
}
