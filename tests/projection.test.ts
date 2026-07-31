import { describe, expect, it } from "vitest";
import {
  EARTH_RADIUS_M,
  projectWgs84ToLocal,
  unprojectLocalToWgs84,
} from "@/lib/compiler/project";

describe("local projection contract", () => {
  it("round-trips WGS84 through the rotated hole grid", () => {
    const projection = {
      type: "local-equirectangular" as const,
      origin: { lng: 10.6201, lat: 59.95 },
      earthRadiusMeters: EARTH_RADIUS_M,
      rotationRadians: -0.713,
    };
    const source: [number, number] = [10.6212345, 59.9512345];
    const local = projectWgs84ToLocal(source[0], source[1], projection);
    const roundTrip = unprojectLocalToWgs84(local[0], local[1], projection);
    expect(roundTrip[0]).toBeCloseTo(source[0], 10);
    expect(roundTrip[1]).toBeCloseTo(source[1], 10);
  });
});
