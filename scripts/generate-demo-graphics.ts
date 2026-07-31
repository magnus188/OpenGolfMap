import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { compile } from "../lib/compiler";
import { renderCourseSvg } from "../lib/renderer/svgString";
import { getTheme } from "../lib/renderer/themes";
import { completeCourse } from "../tests/fixtures/course";

async function main() {
  const model = compile(completeCourse);
  if (model.holes.length === 0) throw new Error("Fixture course did not compile a hole");

  const outputDir = path.join(process.cwd(), "website", "assets");
  const theme = getTheme("normal");
  await mkdir(outputDir, { recursive: true });

  await writeFile(
    path.join(outputDir, "generated-course.svg"),
    renderCourseSvg(model.holes, theme, {
      width: 960,
      distanceUnit: "yards",
      attribution: completeCourse.metadata.attribution,
    })
  );
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
