import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { catalogIndex, parseCatalog } from "@game/map/catalog";
import { parseLayout } from "@game/map/layout";
import { adoptArtBatches } from "./adopt-art-batches";
const cat = parseCatalog(JSON.parse(readFileSync("assets/models/catalog.json", "utf8")));
if (!cat.ok) throw new Error("catalog");
const catalog = catalogIndex(cat.value);
describe("adopting art batches into an existing map", () => {
  it("preserves markers and user-added models, replaces known placeholders, and is repeatable", () => {
    const parsed = parseLayout({
      version: 1,
      name: "edited",
      items: [
        { id: "well-1", model: "kenney-fountain-round", position: [3, 0, 4], group: "well" },
        { id: "my-house", model: "cottage-tom", position: [31, 2, 7] },
      ],
      groups: [{ id: "well", name: "Well", together: true }],
      markers: [
        { id: "well-block", kind: "block", name: "well", position: [3, 0, 4], size: [4, 3, 4] },
      ],
    });
    if (!parsed.ok) throw new Error("fixture");
    const next = adoptArtBatches(parsed.value, catalog);
    expect(next.markers).toBe(parsed.value.markers);
    expect(next.items.find((i) => i.id === "my-house")).toBe(parsed.value.items[1]);
    expect(next.items.find((i) => i.id === "well-home")?.model).toBe("well");
    expect(parseLayout(next).ok).toBe(true);
    expect(adoptArtBatches(next, catalog)).toEqual(next);
  });
  it("deduplicates model keys in scatter without losing copies or changing positions", () => {
    const parsed = parseLayout({
      version: 1,
      name: "meadow",
      scatter: [
        {
          id: "trees",
          name: "Trees",
          models: ["kenney-tree-pine-default-a", "kenney-tree-pine-ground-a"],
          instances: [0, 1, 0, 2, 0, 1, 1, 3, 0, 4, 90, 1],
        },
      ],
    });
    if (!parsed.ok) throw new Error("fixture");
    const layer = adoptArtBatches(parsed.value, catalog).scatter[0]!;
    expect(layer.models).toEqual(["tree-pine-1"]);
    expect(layer.instances).toHaveLength(12);
    expect(layer.instances[0]).toBe(0);
    expect(layer.instances[6]).toBe(0);
    expect(layer.instances.slice(1, 4)).toEqual([1, 0, 2]);
    expect(layer.instances.slice(7, 10)).toEqual([3, 0, 4]);
  });
});
