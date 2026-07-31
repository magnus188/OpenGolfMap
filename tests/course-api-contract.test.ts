import { beforeEach, describe, expect, it, vi } from "vitest";

const candidate = {
  id: "way/12345",
  name: "Fixture Golf Club",
  displayName: "Fixture Golf Club, Oslo, Norway",
  lat: 59.95,
  lng: 10.62,
  bbox: [59.948, 10.618, 59.952, 10.622] as [
    number,
    number,
    number,
    number,
  ],
  osmType: "way" as const,
  osmId: 12345,
  country: "Norway",
};

vi.mock("@/lib/photon", () => ({
  searchGolfCourses: vi.fn(),
}));
vi.mock("@/lib/nominatim", () => ({
  searchGolfCoursesNominatim: vi.fn(),
}));
vi.mock("@/lib/opencourse/importCourse", () => ({
  importCourse: vi.fn(),
}));
vi.mock("@/lib/opencourse/storage", () => ({
  listCourses: vi.fn().mockResolvedValue([]),
  loadCourse: vi.fn().mockResolvedValue(null),
  saveCourse: vi.fn(),
}));

import { searchGolfCourses } from "@/lib/photon";
import { importCourse } from "@/lib/opencourse/importCourse";
import { GET as search } from "@/app/api/v1/courses/search/route";
import { POST as importSelection } from "@/app/api/v1/courses/route";

const mockedSearch = vi.mocked(searchGolfCourses);
const mockedImport = vi.mocked(importCourse);

describe("course selection contract", () => {
  beforeEach(() => {
    mockedSearch.mockReset();
    mockedImport.mockReset();
    mockedSearch.mockResolvedValue([candidate]);
    mockedImport.mockResolvedValue({
      slug: "fixture-golf-club",
      name: candidate.name,
      holes: 18,
      features: 42,
      created: true,
    });
  });

  it("searches without importing and supports cache validation", async () => {
    const request = new Request(
      "https://maps.example/api/v1/courses/search?q=fixture"
    );
    const response = await search(request);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      query: "fixture",
      results: [candidate],
    });
    expect(mockedImport).not.toHaveBeenCalled();

    const cached = await search(
      new Request(request.url, {
        headers: { "If-None-Match": response.headers.get("etag")! },
      })
    );
    expect(cached.status).toBe(304);
  });

  it("imports the exact selected OSM identity", async () => {
    const response = await importSelection(
      new Request("https://maps.example/api/v1/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidate }),
      })
    );
    expect(response.status).toBe(200);
    expect(mockedSearch).not.toHaveBeenCalled();
    expect(mockedImport).toHaveBeenCalledWith(
      expect.objectContaining({
        osmType: "way",
        osmId: 12345,
        bbox: candidate.bbox,
      })
    );
  });

  it("rejects a modified candidate identity", async () => {
    const response = await importSelection(
      new Request("https://maps.example/api/v1/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate: { ...candidate, id: "relation/999" },
        }),
      })
    );
    expect(response.status).toBe(400);
    expect(mockedImport).not.toHaveBeenCalled();
  });

  it("retains query-based import for legacy clients", async () => {
    const response = await importSelection(
      new Request("https://maps.example/api/v1/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "fixture" }),
      })
    );
    expect(response.status).toBe(200);
    expect(mockedSearch).toHaveBeenCalledWith("fixture");
    expect(mockedImport).toHaveBeenCalled();
  });
});
