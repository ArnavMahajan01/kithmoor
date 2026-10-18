import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { catalogIndex, parseCatalog } from "../catalog";
import { parseLayout } from "../layout";
import { checkLayout } from "./layout-checks";
const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const parsed = parseLayout(read("assets/maps/village.layout.json"));
const cat = parseCatalog(read("assets/models/catalog.json"));
if (!parsed.ok || !cat.ok) throw new Error("invalid fixture");
const layout = parsed.value,
  catalog = catalogIndex(cat.value);
const checks = () => checkLayout(layout, catalog);
describe("shared layout checks", () => {
  it("accepts village conventions and content", () =>
    expect(checks().filter((p) => p.severity === "error")).toEqual([]));
  it("detects missing zones, anchors and unknown ids", () => {
    const broken = {
      ...layout,
      markers: layout.markers.filter((m) => !("location" in m && m.location === "well")),
    };
    const result = checkLayout(broken, catalog);
    expect(result.some((p) => p.message.includes("zone:well is missing"))).toBe(true);
    expect(result.some((p) => p.fix === "anchor" && p.location === "well")).toBe(true);
    const zone = layout.markers.find((m) => m.kind === "zone")!;
    expect(
      checkLayout(
        {
          ...layout,
          markers: [
            ...layout.markers,
            { ...zone, id: "bad-zone", ...("location" in zone ? { location: "missing" } : {}) },
          ],
        },
        catalog,
      ).some((p) => p.message.includes("no location")),
    ).toBe(true);
  });
  it("rejects unknown models and missing credits", () => {
    const item = layout.items[0]!;
    expect(
      checkLayout({ ...layout, items: [{ ...item, model: "missing" }] }, catalog).some(
        (p) => p.rule === "model",
      ),
    ).toBe(true);
    expect(checkLayout(layout, catalog, { credits: "" }).some((p) => p.rule === "credit")).toBe(
      true,
    );
  });
  it("detects invalid path edges and zero-length paths", () => {
    expect(
      checkLayout(
        {
          ...layout,
          paths: [
            {
              id: "bad-path",
              style: "dirt",
              width: 2,
              from: "well",
              to: "chapel",
              points: [
                [0, 0],
                [1, 1],
              ],
            },
          ],
        },
        catalog,
      ).some((p) => p.rule === "path-edge"),
    ).toBe(true);
    expect(
      checkLayout(
        {
          ...layout,
          paths: [
            {
              id: "bad-path",
              style: "dirt",
              width: 2,
              from: "square",
              to: "well",
              points: [
                [0, 0],
                [0, 0],
              ],
            },
          ],
        },
        catalog,
      ).some((p) => p.rule === "path-length"),
    ).toBe(true);
  });
  it("warns for model budgets and overlapping whole buildings", () => {
    const item = layout.items.find((i) => catalog.get(i.model)?.category === "building")!;
    const entry = catalog.get(item.model)!;
    const over = new Map(catalog);
    over.set(entry.key, { ...entry, triangles: 1000000 });
    expect(checkLayout(layout, over).some((p) => p.rule === "model-budget")).toBe(true);
    expect(
      checkLayout({ ...layout, items: [item, { ...item, id: "duplicate-house" }] }, catalog).some(
        (p) => p.rule === "building-overlap",
      ),
    ).toBe(true);
  });
});
