import { describe, expect, it } from "vitest";
import type { Catalog, CatalogEntry } from "@game/map/catalog";
import {
  artScripts,
  checkCatalog,
  creditNames,
  displayName,
  scriptEntry,
  upsertEntries,
  type CatalogFacts,
} from "./catalog-tools";
import type { ModelMeasure } from "./measure-model";

const MEASURE: ModelMeasure = {
  bounds: { min: [-1, 0, -2], max: [1, 3, 2] },
  triangles: 1200,
  materials: ["stone", "wood"],
  meshes: 2,
};

const ART = {
  key: "well",
  folder: "buildings",
  category: "building",
  script: "tools/art/buildings/build_well.py",
} as const;

function facts(over: Partial<CatalogFacts> = {}): CatalogFacts {
  return {
    exists: () => true,
    measure: () => MEASURE,
    credits: new Set(["Kithmoor art kit"]),
    ...over,
  };
}

describe("art build and check helpers (spec 220c)", () => {
  it("finds build scripts in the known folders only", () => {
    expect(
      artScripts([
        "tools/art/buildings/build_cottage-tom.py",
        "tools/art/trees/build_tree-oak.py",
        "tools/art/kit.py",
        "tools/art/stuff/build_odd.py",
        "tools/art/buildings/build_Bad.py",
      ]),
    ).toEqual([
      {
        key: "cottage-tom",
        folder: "buildings",
        category: "building",
        script: "tools/art/buildings/build_cottage-tom.py",
      },
      {
        key: "tree-oak",
        folder: "trees",
        category: "tree",
        script: "tools/art/trees/build_tree-oak.py",
      },
    ]);
  });

  it("makes an entry from a build, keeping a person's name and tags", () => {
    const fresh = scriptEntry(ART, MEASURE, undefined);
    expect(fresh).toMatchObject({
      name: "Well",
      file: "building/well.glb",
      triangles: 1200,
      licence: "own work",
      credit: "Kithmoor art kit",
      source: { kind: "script", script: ART.script },
    });
    const kept = scriptEntry(ART, MEASURE, {
      ...fresh,
      name: "The village well",
      tags: ["hero"],
      walkable: true,
    });
    expect(kept).toMatchObject({ name: "The village well", tags: ["hero"], walkable: true });
    expect(displayName("house-farmhouse")).toBe("House Farmhouse");
  });

  it("adds or replaces entries by key, sorted", () => {
    const a = scriptEntry({ ...ART, key: "b-model" }, MEASURE, undefined);
    const b = scriptEntry({ ...ART, key: "a-model" }, MEASURE, undefined);
    const catalog: Catalog = { version: 1, models: [a] };
    const next = upsertEntries(catalog, [b, { ...a, triangles: 5 }]);
    expect(next.models.map((m) => [m.key, m.triangles])).toEqual([
      ["a-model", 1200],
      ["b-model", 5],
    ]);
  });

  it("reads the credit names from the credits tables", () => {
    const names = creditNames(
      "| Pack | Author |\n|---|---|\n| Nature Kit | Kenney |\n| Kithmoor art kit | us |\nnot a row",
    );
    expect([...names]).toEqual(["Pack", "Nature Kit", "Kithmoor art kit"]);
  });

  it("finds missing files, changed models, budgets and credits", () => {
    const entry: CatalogEntry = { ...scriptEntry(ART, MEASURE, undefined), triangles: 900 };
    const catalog: Catalog = { version: 1, models: [entry] };
    expect(
      checkCatalog({ version: 1, models: [scriptEntry(ART, MEASURE, undefined)] }, facts()),
    ).toEqual([]);
    expect(checkCatalog(catalog, facts())).toEqual([
      "well: has 1200 triangles, the catalog says 900",
    ]);
    expect(checkCatalog(catalog, facts({ exists: (p) => !p.endsWith(".glb") }))).toEqual([
      "well: assets/models/building/well.glb is missing",
    ]);
    const big = { ...entry, triangles: 80_000, credit: "Someone" };
    const problems = checkCatalog(
      { version: 1, models: [big] },
      facts({
        measure: () => ({
          ...MEASURE,
          triangles: 80_000,
          bounds: { min: [-1, 0, -2], max: [3, 3, 2] },
        }),
      }),
    );
    expect(problems).toEqual([
      "well: its size changed: rebuild it or update the catalog",
      "well: 80000 triangles is over the building budget of 70000",
      `well: credit "Someone" isn't a row in assets/CREDITS.md`,
    ]);
  });
});
