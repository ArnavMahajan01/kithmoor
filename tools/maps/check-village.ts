// `npm run map:check [file]`: checks a village .glb against the scene conventions and the content (spec 217), and
// prints what it found. Defaults to assets/maps/village.glb. Exits with 1 when anything is wrong.
import { checkLayout } from "@game/map/checks/layout-checks";
import { parseLayout } from "@game/map/layout";
import { catalogIndex, parseCatalog } from "@game/map/catalog";
import { decodeGround } from "@game/map/ground";
import { resolve, dirname } from "node:path";
import { readFileSync } from "node:fs";
import { checkScene, readGlbJson, sceneNodes } from "./scene-nodes";
import { villageContent } from "./village-content";

export const VILLAGE_GLB = "assets/maps/village.glb";

/** Checks the file and prints a summary; returns the problems. */
export function checkVillageFile(path: string): string[] {
  if (path.endsWith(".json")) {
    const parsed = parseLayout(JSON.parse(readFileSync(path, "utf8")));
    const catalog = parseCatalog(JSON.parse(readFileSync("assets/models/catalog.json", "utf8")));
    if (!parsed.ok) return parsed.error;
    if (!catalog.ok) return catalog.error;
    const layout = parsed.value;
    let ground = null;
    if (layout.ground) {
      const g = layout.ground;
      const decoded = decodeGround(
        g,
        Uint8Array.from(readFileSync(resolve(dirname(path), g.heights))).buffer,
        Uint8Array.from(readFileSync(resolve(dirname(path), g.paint))).buffer,
      );
      if (!decoded.ok) return [decoded.error];
      ground = decoded.value;
    }
    const problems = checkLayout(layout, catalogIndex(catalog.value), {
      ground,
      credits: readFileSync("assets/CREDITS.md", "utf8"),
    });
    for (const p of problems) console.log(`  ${p.severity === "error" ? "✗" : "△"} ${p.message}`);
    const errors = problems.filter((p) => p.severity === "error").map((p) => p.message);
    console.log(`${path}: ${errors.length} errors, ${problems.length - errors.length} warnings`);
    return errors;
  }
  const nodes = sceneNodes(readGlbJson(readFileSync(path)));
  const content = villageContent();
  const problems = checkScene(nodes, content);
  const count = (kind: string) => nodes.filter((n) => n.kind === kind).length;
  console.log(
    `${path}: ${nodes.length} nodes; zones ${count("zone")}, anchors ${count("anchor")}, doors ${count("door")}, ` +
      `slots ${count("slot")}, points ${count("point")}, spawns ${count("spawn")}, nav ${count("nav")}, ` +
      `blockers ${count("block")}; ${content.locations.size} locations in content`,
  );
  for (const problem of problems) console.log(`  ✗ ${problem}`);
  if (problems.length === 0)
    console.log("  ✓ every location has its zone, anchors, slots and (indoors) its door");
  return problems;
}

if (process.argv[1]?.endsWith("check-village.ts")) {
  const problems = checkVillageFile(process.argv[2] ?? "assets/maps/village.layout.json");
  process.exitCode = problems.length > 0 ? 1 : 0;
}
