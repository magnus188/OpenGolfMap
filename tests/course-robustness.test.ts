import { describe, expect, it } from "vitest";
import { compile } from "@/lib/compiler";
import { isUsableGeometry } from "@/lib/opencourse/geometry";
import { courseQuality } from "@/lib/opencourse/quality";
import {
  ImportValidationError,
  validateImportParams,
} from "@/lib/opencourse/validation";
import { completeCourse } from "./fixtures/course";

describe("course robustness", () => {
  it("filters malformed geometry before it can break a course render", () => {
    const broken = {
      type: "Polygon",
      coordinates: [
        [
          [Infinity, 59.95],
          [10.62, 59.95],
          [10.62, 59.96],
          [Infinity, 59.95],
        ],
      ],
    } as const;
    expect(isUsableGeometry(broken)).toBe(false);

    const course = structuredClone(completeCourse);
    course.features.features.push({
      type: "Feature",
      properties: { kind: "bunker", hole: 1 },
      geometry: broken as never,
    });

    const model = compile(course);
    expect(model.holes).toHaveLength(1);
    expect(JSON.stringify(model)).not.toContain("Infinity");
  });

  it("reports whether a hole has a reliable green-to-tee direction", () => {
    const quality = courseQuality(completeCourse);
    expect(quality.holes[0]).toMatchObject({
      hasReliableOrientation: true,
      missing: [],
    });
    expect(quality.totals.holesComplete).toBe(1);
  });

  it("rejects unsafe or implausibly broad Overpass import bounds", () => {
    expect(() =>
      validateImportParams({
        name: "Fixture Golf Club",
        lat: 59.95,
        lng: 10.62,
        bbox: [-90, -180, 90, 180],
      })
    ).toThrow(ImportValidationError);
  });
});
