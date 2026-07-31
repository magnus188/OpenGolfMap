import { compile } from "@/lib/compiler";
import { createHash } from "node:crypto";
import { slugify } from "@/lib/opencourse/create";
import { importCourse } from "@/lib/opencourse/importCourse";
import { courseQuality } from "@/lib/opencourse/quality";
import type { OpenCourse } from "@/lib/opencourse/schema";
import { loadCourse } from "@/lib/opencourse/storage";
import { searchGolfCourses } from "@/lib/photon";
import { renderModelForUnit } from "@/lib/renderer/distance";
import {
  DISTANCE_UNITS,
  type DistanceUnit,
  type RenderHole,
  type RenderModel,
} from "@/lib/renderer/RenderModel";
import {
  renderCourseSvg,
  renderHoleSvg,
  type SvgStringOptions,
} from "@/lib/renderer/svgString";
import { getTheme, themes } from "@/lib/renderer/themes";
import {
  applyThemeColorOverrides,
  HEX_COLOR_PATTERN,
  SVG_THEME_CLASS_MAP,
  THEME_COLOR_KEYS,
  themeColorPalette,
  type ThemeColorOverrides,
} from "@/lib/renderer/themeOverrides";
import { createZipBytes, type ZipFile } from "@/lib/zip";
import { navigationDocument } from "@/lib/graphics/navigation";

export const GRAPHIC_FORMATS = ["svg", "png", "json"] as const;
export const GRAPHIC_SCOPES = ["hole", "course", "bundle"] as const;

export type GraphicFormat = (typeof GRAPHIC_FORMATS)[number];
export type GraphicScope = (typeof GRAPHIC_SCOPES)[number];

export interface GraphicBuildRequest {
  /** Imported course slug or a human-readable course name. */
  course: string;
  /** Theme id. `theme` is accepted as an alias by the HTTP parser. */
  style?: string;
  /** Asset encoding. `format` is accepted as an alias by the HTTP parser. */
  fileType?: GraphicFormat | "zip";
  /** Asset encoding inside a ZIP bundle. */
  assetFormat?: Exclude<GraphicFormat, "json">;
  /** One hole, a course overview, or an archive of reusable assets. */
  scope?: GraphicScope;
  /** Required for a specific hole; defaults to hole 1. */
  hole?: number;
  /** Optional subset for a bundle. Defaults to every renderable hole. */
  holes?: number[];
  /** Pixel width embedded in SVG or used for PNG rasterization. */
  width?: number;
  tee?: string | null;
  /** Display labels and distance markers in rendered assets. */
  includeLabels?: boolean;
  /** Include style-independent geometry in ZIP bundles. Defaults to true. */
  includeRenderModel?: boolean;
  /** Include GPS/navigation geometry in ZIP bundles. Defaults to true. */
  includeNavigation?: boolean;
  distanceUnit?: DistanceUnit;
  /** Semantic flat-colour overrides applied on top of the chosen style. */
  colors?: ThemeColorOverrides;
  transparent?: boolean;
  /** If false, only previously imported courses are considered. */
  autoImport?: boolean;
}

export interface NormalizedGraphicRequest {
  course: string;
  style: string;
  format: GraphicFormat;
  scope: GraphicScope;
  hole?: number;
  holes?: number[];
  width?: number;
  tee?: string | null;
  distanceUnit: DistanceUnit;
  includeLabels: boolean;
  includeRenderModel: boolean;
  includeNavigation: boolean;
  colors: ThemeColorOverrides;
  transparent: boolean;
  autoImport: boolean;
}

export interface GraphicAsset {
  body: string | Uint8Array;
  contentType: string;
  filename: string;
  courseSlug: string;
  courseName: string;
  style: string;
  format: GraphicFormat | "zip";
  scope: GraphicScope;
  distanceUnit: DistanceUnit;
}

export class GraphicsBuilderError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "GraphicsBuilderError";
  }
}

function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new GraphicsBuilderError("Request body must be a JSON object", 400);
  }
  return value as Record<string, unknown>;
}

function optionalString(
  body: Record<string, unknown>,
  key: string
): string | undefined {
  const value = body[key];
  if (value == null) return undefined;
  if (typeof value !== "string") {
    throw new GraphicsBuilderError(`${key} must be a string`, 400);
  }
  return value;
}

function optionalBoolean(
  body: Record<string, unknown>,
  key: string
): boolean | undefined {
  const value = body[key];
  if (value == null) return undefined;
  if (typeof value !== "boolean") {
    throw new GraphicsBuilderError(`${key} must be a boolean`, 400);
  }
  return value;
}

function optionalInteger(
  body: Record<string, unknown>,
  key: string
): number | undefined {
  const value = body[key];
  if (value == null) return undefined;
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new GraphicsBuilderError(`${key} must be an integer`, 400);
  }
  return value;
}

function parseHoleList(body: Record<string, unknown>): number[] | undefined {
  const value = body.holes;
  if (value == null) return undefined;
  if (
    !Array.isArray(value) ||
    value.some((hole) => !Number.isInteger(hole) || hole < 1 || hole > 99)
  ) {
    throw new GraphicsBuilderError(
      "holes must be an array of hole numbers between 1 and 99",
      400
    );
  }
  return [...new Set(value as number[])].sort((a, b) => a - b);
}

function parseColorOverrides(
  body: Record<string, unknown>
): ThemeColorOverrides {
  const value = body.colors ?? body.colorOverrides;
  if (value == null) return {};
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new GraphicsBuilderError("colors must be an object", 400);
  }

  const colors: ThemeColorOverrides = {};
  for (const [key, color] of Object.entries(value)) {
    if (!(THEME_COLOR_KEYS as readonly string[]).includes(key)) {
      throw new GraphicsBuilderError(
        `Unknown color key "${key}". Available: ${THEME_COLOR_KEYS.join(", ")}`,
        400
      );
    }
    if (typeof color !== "string" || !HEX_COLOR_PATTERN.test(color)) {
      throw new GraphicsBuilderError(
        `colors.${key} must be a hex colour such as #4a8f3c`,
        400
      );
    }
    colors[key as keyof ThemeColorOverrides] = color;
  }
  return colors;
}

/**
 * Validate the public JSON request and support ergonomic aliases:
 * `theme` → `style`, `format` → `fileType`, and `fileType:"zip"` +
 * `assetFormat` for a bundle.
 */
export function parseGraphicBuildRequest(
  value: unknown
): NormalizedGraphicRequest {
  const body = objectBody(value);
  const course = optionalString(body, "course")?.trim() ?? "";
  if (course.length < 2 || course.length > 160) {
    throw new GraphicsBuilderError(
      "course must be between 2 and 160 characters",
      400
    );
  }

  const style =
    (optionalString(body, "style") ?? optionalString(body, "theme") ?? "normal")
      .trim()
      .toLowerCase();
  if (!themes[style]) {
    throw new GraphicsBuilderError(
      `Unknown style "${style}". Available: ${Object.keys(themes).join(", ")}`,
      400
    );
  }

  const requestedFileType = (
    optionalString(body, "fileType") ??
    optionalString(body, "format") ??
    "svg"
  ).toLowerCase();
  const requestedScope = optionalString(body, "scope")?.toLowerCase();
  const hole = optionalInteger(body, "hole");
  const holes = parseHoleList(body);
  const width = optionalInteger(body, "width");
  const tee = optionalString(body, "tee")?.trim() || undefined;
  const distanceUnit = (
    optionalString(body, "distanceUnit") ??
    optionalString(body, "unit") ??
    "yards"
  ).toLowerCase();
  if (!(DISTANCE_UNITS as readonly string[]).includes(distanceUnit)) {
    throw new GraphicsBuilderError(
      `distanceUnit must be one of: ${DISTANCE_UNITS.join(", ")}`,
      400
    );
  }
  const colors = parseColorOverrides(body);
  const includeLabels = optionalBoolean(body, "includeLabels") ?? true;
  const includeRenderModel =
    optionalBoolean(body, "includeRenderModel") ?? true;
  const includeNavigation =
    optionalBoolean(body, "includeNavigation") ?? true;
  const transparent = optionalBoolean(body, "transparent") ?? false;
  const autoImport = optionalBoolean(body, "autoImport") ?? true;

  let scope: GraphicScope;
  if (requestedScope) {
    if (!(GRAPHIC_SCOPES as readonly string[]).includes(requestedScope)) {
      throw new GraphicsBuilderError(
        `scope must be one of: ${GRAPHIC_SCOPES.join(", ")}`,
        400
      );
    }
    scope = requestedScope as GraphicScope;
  } else {
    scope = requestedFileType === "zip" ? "bundle" : hole ? "hole" : "course";
  }

  let format: GraphicFormat;
  if (requestedFileType === "zip") {
    const assetFormat = (
      optionalString(body, "assetFormat") ?? "svg"
    ).toLowerCase();
    if (assetFormat !== "svg" && assetFormat !== "png") {
      throw new GraphicsBuilderError(
        "assetFormat must be svg or png when fileType is zip",
        400
      );
    }
    format = assetFormat;
    scope = "bundle";
  } else {
    if (
      !(GRAPHIC_FORMATS as readonly string[]).includes(requestedFileType)
    ) {
      throw new GraphicsBuilderError(
        "fileType must be svg, png, json, or zip",
        400
      );
    }
    format = requestedFileType as GraphicFormat;
  }

  if (width !== undefined && (width < 16 || width > 8192)) {
    throw new GraphicsBuilderError("width must be between 16 and 8192", 400);
  }
  if (hole !== undefined && (hole < 1 || hole > 99)) {
    throw new GraphicsBuilderError("hole must be between 1 and 99", 400);
  }
  if (format === "json" && scope === "bundle") {
    throw new GraphicsBuilderError(
      "JSON is available for hole or course scope, not bundle scope",
      400
    );
  }

  return {
    course,
    style,
    format,
    scope,
    hole: scope === "hole" ? (hole ?? 1) : undefined,
    holes: scope === "bundle" ? holes : undefined,
    width,
    tee,
    distanceUnit: distanceUnit as DistanceUnit,
    includeLabels,
    includeRenderModel,
    includeNavigation,
    colors,
    transparent,
    autoImport,
  };
}

async function resolveCourse(
  query: string,
  autoImport: boolean
): Promise<OpenCourse> {
  const stored = await loadCourse(slugify(query));
  if (stored) return stored;

  if (!autoImport) {
    throw new GraphicsBuilderError(
      `Course "${query}" has not been imported`,
      404
    );
  }

  let results: Awaited<ReturnType<typeof searchGolfCourses>>;
  try {
    results = await searchGolfCourses(query);
  } catch (error) {
    throw new GraphicsBuilderError(
      `Course search failed: ${(error as Error).message}`,
      502
    );
  }
  if (results.length === 0) {
    throw new GraphicsBuilderError(
      `No golf course found for "${query}"`,
      404
    );
  }

  const match = results[0];
  let imported: Awaited<ReturnType<typeof importCourse>>;
  try {
    imported = await importCourse({
      name: match.name,
      lat: match.lat,
      lng: match.lng,
      bbox: match.bbox,
      country: match.country,
      osmType: match.osmType,
      osmId: match.osmId,
    });
  } catch (error) {
    throw new GraphicsBuilderError(
      `Course import failed: ${(error as Error).message}`,
      502
    );
  }

  const course = await loadCourse(imported.slug);
  if (!course) {
    throw new GraphicsBuilderError(
      "Course import completed but the course could not be loaded",
      500
    );
  }
  return course;
}

function findHole(model: RenderModel, number: number): RenderHole {
  const hole = model.holes.find((item) => item.number === number);
  if (!hole) {
    throw new GraphicsBuilderError(
      `Hole ${number} not found. Available holes: ${
        model.holes.map((item) => item.number).join(", ") || "none"
      }`,
      404
    );
  }
  return hole;
}

function svgOptions(
  request: NormalizedGraphicRequest,
  attribution: string,
  pngDefaultWidth: number
): SvgStringOptions {
  return {
    width:
      request.width ??
      (request.format === "png" ? pngDefaultWidth : undefined),
    selectedTee: request.tee,
    distanceUnit: request.distanceUnit,
    includeLabels: request.includeLabels,
    transparentBackground: request.transparent,
    attribution,
  };
}

async function rasterize(svg: string): Promise<Uint8Array> {
  const { default: sharp } = await import("sharp");
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Uint8Array(png);
}

function jsonAsset(
  course: OpenCourse,
  model: RenderModel,
  request: NormalizedGraphicRequest
): GraphicAsset {
  const hole =
    request.scope === "hole" ? findHole(model, request.hole ?? 1) : undefined;
  const body = JSON.stringify(
    {
      schemaVersion: "1",
      course: model.course,
      scope: request.scope,
      distanceUnit: request.distanceUnit,
      styling: {
        mode: "none",
        note: "Geometry is style-independent. Apply a preset or semantic colors locally.",
        colorKeys: THEME_COLOR_KEYS,
      },
      ...(hole ? { hole } : { model }),
      attribution: course.metadata.attribution,
    },
    null,
    2
  );
  const suffix = hole ? `hole-${hole.number}` : "render-model";
  return {
    body,
    contentType: "application/json; charset=utf-8",
    filename: `${course.slug}-${suffix}.json`,
    courseSlug: course.slug,
    courseName: course.name,
    style: request.style,
    format: "json",
    scope: request.scope,
    distanceUnit: request.distanceUnit,
  };
}

async function singleGraphicAsset(
  course: OpenCourse,
  model: RenderModel,
  request: NormalizedGraphicRequest
): Promise<GraphicAsset> {
  const theme = applyThemeColorOverrides(
    getTheme(request.style),
    request.colors
  );
  const isHole = request.scope === "hole";
  const hole = isHole ? findHole(model, request.hole ?? 1) : undefined;
  const svg = hole
    ? renderHoleSvg(
        hole,
        theme,
        svgOptions(
          request,
          `${course.name} hole ${hole.number} — ${course.metadata.attribution}`,
          480
        )
      )
    : renderCourseSvg(
        model.holes,
        theme,
        svgOptions(
          request,
          `${course.name} — ${course.metadata.attribution}`,
          1600
        )
      );
  const suffix = hole ? `hole-${hole.number}` : "course";
  const filename = `${course.slug}-${suffix}-${theme.id}.${request.format}`;

  return {
    body: request.format === "png" ? await rasterize(svg) : svg,
    contentType:
      request.format === "png"
        ? "image/png"
        : "image/svg+xml; charset=utf-8",
    filename,
    courseSlug: course.slug,
    courseName: course.name,
    style: theme.id,
    format: request.format,
    scope: request.scope,
    distanceUnit: request.distanceUnit,
  };
}

async function bundleAsset(
  course: OpenCourse,
  model: RenderModel,
  request: NormalizedGraphicRequest
): Promise<GraphicAsset> {
  const theme = applyThemeColorOverrides(
    getTheme(request.style),
    request.colors
  );
  const selectedHoles = request.holes
    ? request.holes.map((number) => findHole(model, number))
    : model.holes;
  if (selectedHoles.length === 0) {
    throw new GraphicsBuilderError(
      "This course has no renderable holes to bundle",
      422
    );
  }

  const extension = request.format;
  const overviewSvg = renderCourseSvg(
    selectedHoles,
    theme,
    svgOptions(
      request,
      `${course.name} — ${course.metadata.attribution}`,
      1600
    )
  );
  const courseContent =
    request.format === "png" ? await rasterize(overviewSvg) : overviewSvg;
  const files: ZipFile[] = [
    { name: `course.${extension}`, content: courseContent },
  ];
  const manifestAssets: Array<{
    kind: "course" | "hole" | "render-model" | "navigation";
    hole?: number;
    file: string;
    width: number | null;
    mediaType: string;
    byteSize: number;
    sha256: string;
  }> = [
    {
      kind: "course",
      file: `course.${extension}`,
      width:
        request.width ??
        (request.format === "png" ? 1600 : null),
      mediaType:
        request.format === "png" ? "image/png" : "image/svg+xml",
      byteSize: byteLength(courseContent),
      sha256: sha256(courseContent),
    },
  ];

  for (const hole of selectedHoles) {
    const filename = `holes/${hole.number}.${extension}`;
    const svg = renderHoleSvg(
      hole,
      theme,
      svgOptions(
        request,
        `${course.name} hole ${hole.number} — ${course.metadata.attribution}`,
        480
      )
    );
    const content =
      request.format === "png" ? await rasterize(svg) : svg;
    files.push({ name: filename, content });
    manifestAssets.push({
      kind: "hole",
      hole: hole.number,
      file: filename,
      width:
        request.width ??
        (request.format === "png" ? 480 : null),
      mediaType:
        request.format === "png" ? "image/png" : "image/svg+xml",
      byteSize: byteLength(content),
      sha256: sha256(content),
    });
  }

  if (request.includeRenderModel) {
    const filename = "render-model.json";
    const content = JSON.stringify(
      {
        schemaVersion: "2",
        course: {
          ...model.course,
          location: course.location,
          version: course.version,
          updatedAt: course.metadata.updatedAt,
        },
        scope: "course",
        distanceUnit: request.distanceUnit,
        model,
        attribution: course.metadata.attribution,
      },
      null,
      2
    );
    files.push({ name: filename, content });
    manifestAssets.push({
      kind: "render-model",
      file: filename,
      width: null,
      mediaType: "application/json",
      byteSize: byteLength(content),
      sha256: sha256(content),
    });
  }

  if (request.includeNavigation) {
    const filename = "navigation.json";
    const content = JSON.stringify(navigationDocument(course, model), null, 2);
    files.push({ name: filename, content });
    manifestAssets.push({
      kind: "navigation",
      file: filename,
      width: null,
      mediaType: "application/json",
      byteSize: byteLength(content),
      sha256: sha256(content),
    });
  }

  const quality = courseQuality(course);
  files.unshift({
    name: "manifest.json",
    content: JSON.stringify(
      {
        schemaVersion: "2",
        course: {
          name: course.name,
          slug: course.slug,
          location: course.location,
          formatVersion: course.version,
          version: course.metadata.updatedAt,
          updatedAt: course.metadata.updatedAt,
        },
        style: theme.id,
        assetFormat: request.format,
        transparent: request.transparent,
        includeLabels: request.includeLabels,
        requestedWidth: request.width ?? null,
        tee: request.tee ?? null,
        distanceUnit: request.distanceUnit,
        colors: request.colors,
        included: {
          renderModel: request.includeRenderModel,
          navigation: request.includeNavigation,
        },
        quality: {
          score: quality.score,
          totals: quality.totals,
          holes: quality.holes.map((hole) => ({
            hole: hole.hole,
            missing: hole.missing,
          })),
        },
        licensing: {
          dataLicense: "ODbL-1.0",
          attribution: course.metadata.attribution,
          source: "OpenStreetMap",
        },
        // Retained for schema-v1 clients.
        attribution: course.metadata.attribution,
        assets: manifestAssets,
      },
      null,
      2
    ),
  });

  return {
    body: createZipBytes(files),
    contentType: "application/zip",
    filename: `${course.slug}-${theme.id}-${request.format}-graphics.zip`,
    courseSlug: course.slug,
    courseName: course.name,
    style: theme.id,
    format: "zip",
    scope: "bundle",
    distanceUnit: request.distanceUnit,
  };
}

function bytesOf(content: string | Uint8Array): Uint8Array {
  return typeof content === "string"
    ? new TextEncoder().encode(content)
    : content;
}

function byteLength(content: string | Uint8Array): number {
  return bytesOf(content).byteLength;
}

function sha256(content: string | Uint8Array): string {
  return createHash("sha256").update(bytesOf(content)).digest("hex");
}

export async function buildGraphic(
  request: NormalizedGraphicRequest
): Promise<GraphicAsset> {
  const course = await resolveCourse(request.course, request.autoImport);
  const model = renderModelForUnit(compile(course), request.distanceUnit);
  if (request.format === "json") {
    return jsonAsset(course, model, request);
  }
  if (request.scope === "bundle") {
    return bundleAsset(course, model, request);
  }
  return singleGraphicAsset(course, model, request);
}

export function graphicsCapabilities() {
  return {
    service: "OpenGolfMap Graphics Builder",
    version: "v1",
    styles: Object.values(themes).map((theme) => ({
      id: theme.id,
      name: theme.name,
      colors: themeColorPalette(theme),
    })),
    distanceUnits: DISTANCE_UNITS,
    colorOverrides: {
      format: "Hex colours: #RGB, #RGBA, #RRGGBB, or #RRGGBBAA",
      keys: THEME_COLOR_KEYS,
      svgClassMap: SVG_THEME_CLASS_MAP,
    },
    fileTypes: [...GRAPHIC_FORMATS, "zip"],
    assetFormatsForZip: ["svg", "png"],
    scopes: GRAPHIC_SCOPES,
    defaults: {
      style: "normal",
      fileType: "svg",
      scope: "course",
      transparent: false,
      includeLabels: true,
      includeRenderModel: true,
      includeNavigation: true,
      distanceUnit: "yards",
      autoImport: true,
      pngHoleWidth: 480,
      pngCourseWidth: 1600,
    },
    requestExample: {
      course: "Augusta National Golf Club",
      style: "normal",
      fileType: "png",
      scope: "hole",
      hole: 1,
      width: 480,
      distanceUnit: "meters",
      colors: {
        fairway: "#54a84f",
        green: "#91d66f",
        water: "#3b9ed8",
      },
    },
  };
}
