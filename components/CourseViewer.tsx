"use client";

import { useMemo, useState } from "react";
import type {
  DistanceUnit,
  RenderModel,
} from "@/lib/renderer/RenderModel";
import { SvgRenderer } from "@/lib/renderer/SvgRenderer";
import { DEFAULT_THEME_ID, getTheme, themeList } from "@/lib/renderer/themes";
import {
  applyThemeColorOverrides,
  HEX_COLOR_PATTERN,
  themeColorPalette,
  type ThemeColorKey,
  type ThemeColorOverrides,
} from "@/lib/renderer/themeOverrides";

interface Props {
  model: RenderModel;
}

type ExportFormat = "svg" | "png";
type ExportCanvas = "map" | "transparent";
type ExportLabels = "labels" | "clean";

const COLOR_CONTROLS: Array<{ key: ThemeColorKey; label: string }> = [
  { key: "background", label: "Background" },
  { key: "rough", label: "Rough" },
  { key: "fairway", label: "Fairway" },
  { key: "green", label: "Green" },
  { key: "bunker", label: "Bunker" },
  { key: "water", label: "Water" },
  { key: "trees", label: "Trees" },
  { key: "path", label: "Path" },
  { key: "pin", label: "Pin" },
  { key: "text", label: "Text" },
  { key: "distanceArc", label: "Distance" },
  { key: "highlight", label: "Selected tee" },
];

export function CourseViewer({ model }: Props) {
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>("yards");
  const [colors, setColors] = useState<ThemeColorOverrides>({});
  const [colorMessage, setColorMessage] = useState<string | null>(null);
  const [holeIndex, setHoleIndex] = useState(0);
  const [teeLabel, setTeeLabel] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("svg");
  const [exportCanvas, setExportCanvas] = useState<ExportCanvas>("map");
  const [exportLabels, setExportLabels] = useState<ExportLabels>("labels");
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);

  const baseTheme = getTheme(themeId);
  const palette = themeColorPalette(baseTheme);
  const theme = useMemo(
    () => applyThemeColorOverrides(getTheme(themeId), colors),
    [themeId, colors]
  );
  const hasColorOverrides = Object.keys(colors).length > 0;
  const hole = model.holes[holeIndex];
  // Keep the chosen tee across holes when the label exists there (e.g. "yellow"
  // on every hole); otherwise fall back to the back tee.
  const tees = hole?.tees ?? [];
  const activeTee =
    tees.find((t) => t.label === teeLabel) ?? tees[0] ?? null;
  const activeDistance =
    distanceUnit === "yards" ? activeTee?.yards : activeTee?.meters;
  const distanceSuffix = distanceUnit === "yards" ? "yds" : "m";

  async function copyThemeConfig() {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          {
            style: themeId,
            distanceUnit,
            colors,
          },
          null,
          2
        )
      );
      setColorMessage("API theme JSON copied.");
    } catch {
      setColorMessage("Could not access the clipboard.");
    }
  }

  async function downloadGraphic(
    id: string,
    input:
      | { scope: "hole"; fileType: ExportFormat; hole: number; width?: number }
      | { scope: "course"; fileType: ExportFormat; width?: number }
      | { scope: "bundle"; fileType: "zip"; assetFormat: ExportFormat; width?: number }
  ) {
    setDownloading(id);
    setDownloadError(null);
    setDownloadMessage(null);
    try {
      const response = await fetch("/api/v1/graphics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course: model.course.slug,
          style: themeId,
          distanceUnit,
          colors,
          tee: activeTee?.label ?? undefined,
          transparent: exportCanvas === "transparent",
          includeLabels: exportLabels === "labels",
          autoImport: false,
          ...input,
        }),
      });
      if (!response.ok) {
        const problem = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(problem?.error ?? `Download failed (${response.status})`);
      }

      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filename =
        disposition.match(/filename="([^"]+)"/)?.[1] ??
        `${model.course.slug}-graphic`;
      const href = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(href);
      setDownloadMessage("Your download is ready.");
    } catch (error) {
      setDownloadError((error as Error).message);
    } finally {
      setDownloading(null);
    }
  }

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
        <div className="flex flex-wrap items-center gap-2">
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

          <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1">
            {(["yards", "meters"] as const).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => setDistanceUnit(unit)}
                aria-pressed={unit === distanceUnit}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  unit === distanceUnit
                    ? "bg-neutral-800 text-white"
                    : "text-neutral-500 hover:bg-neutral-100"
                }`}
              >
                {unit === "yards" ? "Yards" : "Meters"}
              </button>
            ))}
          </div>

          <details className="relative">
            <summary className="cursor-pointer list-none rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
              Colors{hasColorOverrides ? " · Custom" : ""}
            </summary>
            <div className="absolute left-0 z-30 mt-2 w-80 rounded-xl border border-neutral-200 bg-white p-4 shadow-xl shadow-neutral-900/10">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    Custom theme
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-neutral-500">
                    Overrides are applied to the preview and every download.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setColors({});
                    setColorMessage("Preset colors restored.");
                  }}
                  disabled={!hasColorOverrides}
                  className="text-xs font-medium text-green-700 disabled:text-neutral-300"
                >
                  Reset
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-neutral-100 py-3">
                {COLOR_CONTROLS.map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 text-xs text-neutral-600"
                  >
                    {label}
                    <span className="flex items-center gap-1">
                      <input
                        type="color"
                        value={colors[key] ?? palette[key]}
                        onChange={(event) => {
                          setColors((current) => ({
                            ...current,
                            [key]: event.target.value,
                          }));
                          setColorMessage(null);
                        }}
                        className="h-7 w-8 cursor-pointer rounded border border-neutral-200 bg-transparent p-0.5"
                        aria-label={`${label} colour`}
                      />
                      <input
                        key={`${themeId}-${key}-${colors[key] ?? "preset"}`}
                        type="text"
                        defaultValue={colors[key] ?? palette[key]}
                        aria-label={`${label} hex`}
                        spellCheck={false}
                        onBlur={(event) => {
                          const value = event.target.value.trim();
                          if (!HEX_COLOR_PATTERN.test(value)) {
                            setColorMessage(
                              `${label} needs a hex color such as #4a8f3c.`
                            );
                            return;
                          }
                          setColors((current) => {
                            const next = { ...current };
                            if (
                              value.toLowerCase() === palette[key].toLowerCase()
                            ) {
                              delete next[key];
                            } else {
                              next[key] = value;
                            }
                            return next;
                          });
                          setColorMessage(null);
                        }}
                        className="w-[4.4rem] rounded border border-neutral-200 px-1.5 py-1 font-mono text-[10px] uppercase text-neutral-600 outline-none focus:border-green-500"
                      />
                    </span>
                  </label>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-neutral-500" aria-live="polite">
                  {colorMessage ?? "Copy these values into a Pi API request."}
                </p>
                <button
                  type="button"
                  onClick={() => void copyThemeConfig()}
                  className="shrink-0 rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-700"
                >
                  Copy JSON
                </button>
              </div>
            </div>
          </details>
        </div>

        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <span>
            Hole {hole.number}
            {hole.par ? ` · Par ${hole.par}` : ""}
            {activeDistance != null
              ? ` · ${activeDistance} ${distanceSuffix} (${activeTee?.label})`
              : ""}
          </span>
          <details className="relative">
            <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3v12m0 0 4-4m-4 4-4-4m-3 7.5h14"
                />
              </svg>
              Download
            </summary>

            <div className="absolute right-0 z-20 mt-2 w-80 rounded-xl border border-neutral-200 bg-white p-3 shadow-xl shadow-neutral-900/10">
              <div className="mb-3">
                <p className="text-sm font-semibold text-neutral-900">Export maps</p>
                <p className="mt-0.5 text-xs leading-5 text-neutral-500">
                  Pick the format and canvas, then choose the map set.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-neutral-100 py-3">
                <fieldset disabled={downloading !== null}>
                  <legend className="mb-1.5 text-xs font-medium text-neutral-500">
                    File type
                  </legend>
                  <div className="inline-flex rounded-md bg-neutral-100 p-0.5">
                    {(["svg", "png"] as const).map((format) => (
                      <button
                        key={format}
                        type="button"
                        onClick={() => setExportFormat(format)}
                        className={`rounded px-2 py-1 text-xs font-semibold uppercase transition ${
                          exportFormat === format
                            ? "bg-white text-neutral-900 shadow-sm"
                            : "text-neutral-500 hover:text-neutral-700"
                        }`}
                        aria-pressed={exportFormat === format}
                      >
                        {format}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset disabled={downloading !== null}>
                  <legend className="mb-1.5 text-xs font-medium text-neutral-500">
                    Canvas
                  </legend>
                  <div className="inline-flex rounded-md bg-neutral-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setExportCanvas("map")}
                      className={`rounded px-2 py-1 text-xs font-semibold transition ${
                        exportCanvas === "map"
                          ? "bg-white text-neutral-900 shadow-sm"
                          : "text-neutral-500 hover:text-neutral-700"
                      }`}
                      aria-pressed={exportCanvas === "map"}
                    >
                      Map
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportCanvas("transparent")}
                      className={`rounded px-2 py-1 text-xs font-semibold transition ${
                        exportCanvas === "transparent"
                          ? "bg-white text-neutral-900 shadow-sm"
                          : "text-neutral-500 hover:text-neutral-700"
                      }`}
                      aria-pressed={exportCanvas === "transparent"}
                    >
                      Transparent
                    </button>
                  </div>
                </fieldset>

                <fieldset
                  className="col-span-2"
                  disabled={downloading !== null}
                >
                  <legend className="mb-1.5 text-xs font-medium text-neutral-500">
                    Labels
                  </legend>
                  <div className="inline-flex rounded-md bg-neutral-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setExportLabels("labels")}
                      className={`rounded px-2 py-1 text-xs font-semibold transition ${
                        exportLabels === "labels"
                          ? "bg-white text-neutral-900 shadow-sm"
                          : "text-neutral-500 hover:text-neutral-700"
                      }`}
                      aria-pressed={exportLabels === "labels"}
                    >
                      With labels
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportLabels("clean")}
                      className={`rounded px-2 py-1 text-xs font-semibold transition ${
                        exportLabels === "clean"
                          ? "bg-white text-neutral-900 shadow-sm"
                          : "text-neutral-500 hover:text-neutral-700"
                      }`}
                      aria-pressed={exportLabels === "clean"}
                    >
                      Clean image
                    </button>
                  </div>
                </fieldset>
              </div>

              <div className="mt-2 space-y-1">
                <p className="px-2 pb-1 pt-1 text-xs font-medium text-neutral-500">
                  Export
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void downloadGraphic("hole", {
                      scope: "hole",
                      fileType: exportFormat,
                      hole: hole.number,
                      ...(exportFormat === "png" ? { width: 1600 } : {}),
                    })
                  }
                  disabled={downloading !== null}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left transition hover:bg-green-50 disabled:cursor-wait disabled:opacity-60"
                >
                  <span>
                    <span className="block text-sm font-medium text-neutral-900">
                      Current hole
                    </span>
                    <span className="block text-xs text-neutral-500">
                      Hole {hole.number} as one image
                    </span>
                  </span>
                  <span className="text-xs font-medium uppercase text-neutral-400">
                    {downloading === "hole" ? "Preparing" : exportFormat}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void downloadGraphic("course", {
                      scope: "course",
                      fileType: exportFormat,
                      ...(exportFormat === "png" ? { width: 3600 } : {}),
                    })
                  }
                  disabled={downloading !== null}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left transition hover:bg-green-50 disabled:cursor-wait disabled:opacity-60"
                >
                  <span>
                    <span className="block text-sm font-medium text-neutral-900">
                      Course overview
                    </span>
                    <span className="block text-xs text-neutral-500">
                      All holes on one image
                    </span>
                  </span>
                  <span className="text-xs font-medium uppercase text-neutral-400">
                    {downloading === "course" ? "Preparing" : exportFormat}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void downloadGraphic("bundle", {
                      scope: "bundle",
                      fileType: "zip",
                      assetFormat: exportFormat,
                      ...(exportFormat === "png" ? { width: 2000 } : {}),
                    })
                  }
                  disabled={downloading !== null}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left transition hover:bg-green-50 disabled:cursor-wait disabled:opacity-60"
                >
                  <span>
                    <span className="block text-sm font-medium text-neutral-900">
                      Course pack
                    </span>
                    <span className="block text-xs text-neutral-500">
                      Overview plus {model.holes.length} individual files
                    </span>
                  </span>
                  <span className="text-xs font-medium uppercase text-neutral-400">
                    {downloading === "bundle" ? "Preparing" : "ZIP"}
                  </span>
                </button>
              </div>

              <p
                className={`mt-2 border-t border-neutral-100 px-2 pt-2 text-xs leading-5 ${
                  downloadError ? "text-red-700" : "text-neutral-500"
                }`}
                role={downloadError ? "alert" : undefined}
                aria-live="polite"
              >
                {downloadError ??
                  downloadMessage ??
                  <>
                    {exportCanvas === "transparent"
                      ? "Transparent removes the background and leaves only the course graphics."
                      : "Map includes the selected theme background."}
                    {exportLabels === "clean" &&
                      " Labels and par are hidden from the download."}
                  </>}
              </p>
            </div>
          </details>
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
              {(distanceUnit === "yards" ? t.yards : t.meters) != null
                ? ` · ${
                    distanceUnit === "yards" ? t.yards : t.meters
                  }${distanceUnit === "yards" ? "y" : "m"}`
                : ""}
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
          distanceUnit={distanceUnit}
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
          {model.unassignedCount} source golf feature(s) left off hole maps,
          usually practice, duplicate, or course-edge data from OSM.
        </p>
      )}
    </div>
  );
}
