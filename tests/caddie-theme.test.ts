import { describe, expect, it } from "vitest";
import { compile } from "@/lib/compiler";
import { renderHoleSvg } from "@/lib/renderer/svgString";
import { getTheme, themeList } from "@/lib/renderer/themes";
import { completeCourse } from "./fixtures/course";

describe("caddie theme", () => {
  it("is discoverable and renders navigation waypoints without distance arcs", () => {
    expect(themeList.map((theme) => theme.id)).toContain("caddie");

    const hole = compile(completeCourse).holes[0];
    const svg = renderHoleSvg(hole, getTheme("caddie"), {
      distanceUnit: "meters",
    });

    expect(svg).toContain("oc-caddie-h1-nightMow");
    expect(svg).toContain('class="ogm-distance-waypoint"');
    expect(svg).toContain(">100 m</text>");
    expect(svg).not.toContain('class="ogm-distance-arc"');
  });
});
