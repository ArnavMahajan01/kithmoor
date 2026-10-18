import { describe, expect, it } from "vitest";
import { emptyLayout, parseLayout, serializeLayout } from "./layout";
import { parsePrefab, placePrefab, resolvePrefabs, selectionPrefab, unlinkPrefab } from "./prefabs";
const parsed = parseLayout({
  version: 1,
  name: "yard",
  items: [{ id: "tree", model: "oak", position: [2, 0, 0] }],
  scatter: [{ id: "flowers", name: "Flowers", models: ["flower"], instances: [0, 3, 0, 1, 30, 1] }],
});
if (!parsed.ok) throw new Error("fixture");
const prefab = selectionPrefab(parsed.value, ["tree", "flowers"], "yard", "Yard", [0, 0, 0]);
const transform = {
  position: [10, 0, 20] as [number, number, number],
  yaw: 90,
  scale: [2, 2, 2] as [number, number, number],
};
describe("linked prefabs", () => {
  it("validates definitions and refuses nested links", () => {
    expect(parsePrefab(prefab).ok).toBe(true);
    expect(parsePrefab({ ...prefab, layout: placePrefab(prefab, "copy", transform) }).ok).toBe(
      false,
    );
  });
  it("places models and scatter relative to a pivot and namespaces ids", () => {
    const placed = placePrefab(prefab, "copy", transform);
    expect(placed.items[0]!.position[0]).toBeCloseTo(10);
    expect(placed.items[0]!.position[2]).toBeCloseTo(16);
    expect(placed.items[0]!.yaw).toBe(90);
    expect(placed.scatter[0]!.instances[1]).toBeCloseTo(12);
    expect(parseLayout(JSON.parse(serializeLayout(placed))).ok).toBe(true);
  });
  it("updates linked copies after serialization, preserves placement and leaves an unlinked copy alone", () => {
    const a = placePrefab(prefab, "a", transform),
      b = placePrefab(prefab, "b", { ...transform, position: [30, 0, 0] });
    const both = {
      ...emptyLayout("test"),
      items: [...a.items, ...b.items],
      groups: [...a.groups, ...b.groups],
      scatter: [...a.scatter, ...b.scatter],
    };
    const changed = {
      ...prefab,
      layout: {
        ...prefab.layout,
        items: prefab.layout.items.map((i) => ({
          ...i,
          model: "pine",
          position: [4, 0, 0] as [number, number, number],
        })),
      },
    };
    const parsed = parseLayout(JSON.parse(serializeLayout(unlinkPrefab(both, "b"))));
    if (!parsed.ok) throw new Error("parse");
    const resolved = resolvePrefabs(parsed.value, new Map([["yard", changed]]));
    expect(resolved.items.find((i) => i.id === "a--tree")?.model).toBe("pine");
    expect(resolved.items.find((i) => i.id === "a--tree")?.position[2]).toBeCloseTo(12);
    expect(resolved.items.find((i) => i.id === "b--tree")?.model).toBe("oak");
  });
  it("retains moved placement and removes members deleted from the definition", () => {
    const placed = placePrefab(prefab, "a", transform);
    const moved = {
      ...placed,
      items: placed.items.map((i) => ({
        ...i,
        position: [i.position[0] + 5, i.position[1], i.position[2]] as [number, number, number],
      })),
    };
    const resolved = resolvePrefabs(
      moved,
      new Map([["yard", { ...prefab, layout: { ...prefab.layout, scatter: [] } }]]),
    );
    expect(resolved.items[0]!.position[0]).toBeCloseTo(15);
    expect(resolved.scatter).toEqual([]);
  });
});
