// `npm run map:to-layout`: writes the first layout village (spec 220d) from the old one. Runs build_village.py in
// Blender with `--layout-dir`, which exports each Kenney piece it uses (scaled and recoloured as in 218) and the
// ground, paths and river as `land`; optimises and measures them into assets/models/ and the catalog; then writes
// assets/maps/village.layout.json with every piece as a movable item and every marker unchanged, the three cottages
// swapped for the art kit's homes, and the land as the layout's own ground, paths and river, with the ground's files
// in assets/maps/village.ground/ (tools/maps/village-parts.ts). Needs Blender on the PATH (or BLENDER=<path>).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { CatalogEntry } from "@game/map/catalog";
import { encodeHeights } from "@game/map/ground";
import { checkLayoutModels, parseLayout, serializeLayout } from "@game/map/layout";
import { readCatalog, writeCatalog } from "../art/catalog-file";
import { ART_KIT_CREDIT, displayName, OWN_WORK, upsertEntries } from "../art/catalog-tools";
import { measureModel } from "../art/measure-model";
import { optimiseGlb, run } from "../art/optimise";
import { KITS, LAND_KEY, partsToLayout, pieceCategory, type VillageParts } from "./village-parts";

export const LAYOUT_FILE = "assets/maps/village.layout.json";
const WORK = resolve("assets/models/.build/village-v1");
const HOMES = [
  ["cottage-mara", "cottage-mara"],
  ["cottage-tom", "cottage-tom"],
  ["cottage-elda", "cottage-elda"],
] as const;

run(
  process.env["BLENDER"] ?? "blender",
  [
    "--background",
    "--factory-startup",
    "--python-exit-code",
    "1",
    "--python",
    "tools/maps/build_village.py",
    "--",
    "--layout-dir",
    WORK,
  ],
  true,
);
const parts = JSON.parse(readFileSync(join(WORK, "parts.json"), "utf8")) as VillageParts;

const entries: CatalogEntry[] = [];
mkdirSync("assets/models/kenney", { recursive: true });
for (const [key, piece] of Object.entries(parts.pieces).sort(([a], [b]) => a.localeCompare(b))) {
  const kit = KITS[piece.kit];
  if (!kit) throw new Error(`unknown kit ${piece.kit}`);
  const file = `kenney/${key}.glb`;
  optimiseGlb(piece.file, `assets/models/${file}`);
  const measure = await measureModel(`assets/models/${file}`);
  entries.push({
    key,
    name: `${displayName(key.replace(/^kenney-/, ""))} (Kenney)`,
    file,
    category: pieceCategory(key),
    tags: ["kenney"],
    bounds: measure.bounds,
    triangles: measure.triangles,
    // A bridge's deck is ground to walk on over the water (220l).
    walkable: key.startsWith("kenney-bridge-"),
    source: { kind: "pack", pack: kit.pack, file: `${kit.folder}/${piece.name}.glb` },
    licence: "CC0 1.0",
    credit: kit.credit,
  });
}
mkdirSync("assets/models/land", { recursive: true });
optimiseGlb(parts.land, `assets/models/land/${LAND_KEY}.glb`);
const land = await measureModel(`assets/models/land/${LAND_KEY}.glb`);
entries.push({
  key: LAND_KEY,
  name: "Village v1 ground, paths and river",
  file: `land/${LAND_KEY}.glb`,
  category: "land",
  tags: [],
  bounds: land.bounds,
  triangles: land.triangles,
  // Its own `nav:` meshes are the walkable ground; the river and far bank aren't.
  walkable: false,
  source: { kind: "script", script: "tools/maps/build_village.py" },
  licence: OWN_WORK,
  credit: ART_KIT_CREDIT,
});

const catalog = upsertEntries(readCatalog(), entries);
writeCatalog(catalog);

const byKey = new Map(catalog.models.map((m) => [m.key, m]));
const { layout, ground } = partsToLayout(
  parts,
  HOMES.map(([group, key]) => {
    const model = byKey.get(key);
    if (!model) throw new Error(`${key} isn't in the catalog: run npm run art:build first`);
    return { group, model };
  }),
);
const missing = checkLayoutModels(layout, new Set(byKey.keys()));
if (missing.length > 0) throw new Error(`models missing from the catalog: ${missing.join(", ")}`);
const text = serializeLayout(layout);
const check = parseLayout(JSON.parse(text));
if (!check.ok) throw new Error(check.error.join("\n"));
writeFileSync(LAYOUT_FILE, text);
// The ground's two files beside the layout (220k).
const g = layout.ground!;
mkdirSync(join("assets/maps", g.heights, ".."), { recursive: true });
writeFileSync(join("assets/maps", g.heights), new Uint8Array(encodeHeights(ground.heights)));
writeFileSync(join("assets/maps", g.paint), ground.paint);
console.log(
  `${LAYOUT_FILE}: ${layout.items.length} items in ${layout.groups.length} groups, ${layout.markers.length} markers; ` +
    `${entries.length} models in the catalog`,
);
