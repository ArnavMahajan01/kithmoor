import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  catalogIndex,
  footprint,
  parseCatalog,
  serializeCatalog,
  triangleBudget,
  type CatalogEntry,
} from "./catalog";

const ENTRY: CatalogEntry = {
  key: "cottage-mara",
  name: "Cottage Mara",
  file: "building/cottage-mara.glb",
  category: "building",
  tags: [],
  bounds: { min: [-4.5, -0.3, -4.2], max: [4.5, 6.6, 4.2] },
  triangles: 57482,
  walkable: false,
  source: { kind: "script", script: "tools/art/buildings/build_cottage-mara.py" },
  licence: "own work",
  credit: "Kithmoor art kit",
};

describe("model catalog (spec 220c)", () => {
  it("reads the real catalog", () => {
    const parsed = parseCatalog(JSON.parse(readFileSync("assets/models/catalog.json", "utf8")));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(catalogIndex(parsed.value).get("cottage-tom")?.category).toBe("building");
  });

  it("writes one model per line, sorted, and reads it back the same", () => {
    const text = serializeCatalog({
      version: 1,
      models: [{ ...ENTRY, key: "zz-last" }, ENTRY],
    });
    expect(text.split("\n")[3]).toContain(`"key":"cottage-mara"`);
    const back = parseCatalog(JSON.parse(text));
    expect(back.ok && serializeCatalog(back.value)).toBe(text);
  });

  it("rejects a key used twice and bad fields", () => {
    expect(parseCatalog({ version: 1, models: [ENTRY, ENTRY] })).toMatchObject({
      ok: false,
      error: [`model "cottage-mara" is listed twice`],
    });
    const bad = parseCatalog({ version: 1, models: [{ ...ENTRY, file: "Cottage.GLB" }] });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error[0]).toMatch(/^models\.0\.file/);
  });

  it("has a budget per category, more for hero buildings", () => {
    expect(triangleBudget(ENTRY)).toBe(70_000);
    expect(triangleBudget({ ...ENTRY, tags: ["hero"] })).toBe(120_000);
    expect(triangleBudget({ ...ENTRY, category: "path-piece", tags: ["bridge"] })).toBe(20_000);
    expect(triangleBudget({ ...ENTRY, category: "path-piece", tags: [] })).toBe(4_000);
    expect(triangleBudget({ ...ENTRY, category: "tree" })).toBe(15_000);
  });

  it("gives the footprint on the ground", () => {
    expect(footprint(ENTRY)).toEqual({ width: 9, depth: 8.4 });
  });
});
