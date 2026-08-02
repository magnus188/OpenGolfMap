import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { completeCourse, malformedCourse } from "./fixtures/course";
import { unzipStored } from "./zip";

vi.mock("@/lib/opencourse/storage", () => ({
  loadCourse: vi.fn(),
}));
vi.mock("@/lib/photon", () => ({
  searchGolfCourses: vi.fn(),
}));
vi.mock("@/lib/opencourse/importCourse", () => ({
  importCourse: vi.fn(),
}));

import { loadCourse } from "@/lib/opencourse/storage";
import {
  buildGraphic,
  GraphicsBuilderError,
  parseGraphicBuildRequest,
} from "@/lib/graphics/builder";

const mockedLoad = vi.mocked(loadCourse);

function jsonFile(files: Map<string, Uint8Array>, name: string) {
  const bytes = files.get(name);
  expect(bytes, `${name} missing`).toBeDefined();
  return JSON.parse(new TextDecoder().decode(bytes!));
}

describe("OpenGolfMap bundle schema v2", () => {
  beforeEach(() => mockedLoad.mockResolvedValue(completeCourse));

  it("uses the normal style by name", () => {
    const request = parseGraphicBuildRequest({
      course: "Fixture Golf Club",
      theme: "normal",
      format: "svg",
      hole: 1,
      unit: "meters",
    });
    expect(request.scope).toBe("hole");
    expect(request.style).toBe("normal");
    expect(request.distanceUnit).toBe("meters");
    expect(request.includeNavigation).toBe(true);
    expect(request.includeRenderModel).toBe(true);
  });

  it("accepts the caddie navigation style", () => {
    const request = parseGraphicBuildRequest({
      course: "Fixture Golf Club",
      style: "caddie",
      fileType: "svg",
      hole: 1,
      distanceUnit: "meters",
    });
    expect(request.style).toBe("caddie");
  });

  it("includes verified semantic and navigation assets", async () => {
    const request = parseGraphicBuildRequest({
      course: completeCourse.slug,
      fileType: "zip",
      assetFormat: "svg",
      distanceUnit: "meters",
    });
    const asset = await buildGraphic(request);
    expect(asset.format).toBe("zip");
    const files = unzipStored(asset.body as Uint8Array);
    const manifest = jsonFile(files, "manifest.json");
    const renderModel = jsonFile(files, "render-model.json");
    const navigation = jsonFile(files, "navigation.json");

    expect(manifest.schemaVersion).toBe("2");
    expect(manifest.course.updatedAt).toBe(
      completeCourse.metadata.updatedAt
    );
    expect(manifest.quality.score).toBe(100);
    expect(manifest.licensing.dataLicense).toBe("ODbL-1.0");
    expect(renderModel.distanceUnit).toBe("meters");
    expect(navigation.coordinateReferenceSystem).toBe("WGS84");
    expect(navigation.holes[0].playLine).toHaveLength(3);
    expect(navigation.holes[0].green.centre).toHaveLength(2);
    expect(navigation.holes[0].projection.origin).toEqual(
      expect.objectContaining({ lng: expect.any(Number), lat: expect.any(Number) })
    );

    for (const entry of manifest.assets) {
      const bytes = files.get(entry.file);
      expect(bytes, entry.file).toBeDefined();
      expect(entry.byteSize).toBe(bytes!.byteLength);
      expect(entry.sha256).toBe(
        createHash("sha256").update(bytes!).digest("hex")
      );
    }
  });

  it("supports imperial data and optional semantic assets", async () => {
    const asset = await buildGraphic(
      parseGraphicBuildRequest({
        course: completeCourse.slug,
        fileType: "zip",
        distanceUnit: "yards",
        includeNavigation: false,
        includeRenderModel: false,
      })
    );
    const files = unzipStored(asset.body as Uint8Array);
    const manifest = jsonFile(files, "manifest.json");
    expect(manifest.distanceUnit).toBe("yards");
    expect(files.has("navigation.json")).toBe(false);
    expect(files.has("render-model.json")).toBe(false);
  });

  it("rejects malformed courses without renderable holes", async () => {
    mockedLoad.mockResolvedValue(malformedCourse);
    await expect(
      buildGraphic(
        parseGraphicBuildRequest({
          course: malformedCourse.slug,
          fileType: "zip",
        })
      )
    ).rejects.toMatchObject({ status: 422 } satisfies Partial<GraphicsBuilderError>);
  });
});
