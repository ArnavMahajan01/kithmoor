import { expect, it } from "vitest";
import { emptyLayout, parseLayout, serializeLayout } from "@game/map/layout";
import { placePrefab, selectionPrefab } from "@game/map/prefabs";
import { linkedTransformChanges } from "./prefabs";
import { changeCommand } from "./commands";
import { EditorStore } from "./store";
it("moves linked scatter with its model group and undoes exactly", () => {
  const parsed = parseLayout({
    ...emptyLayout("yard"),
    items: [{ id: "tree", model: "oak", position: [0, 0, 0] }],
    scatter: [
      { id: "flowers", name: "Flowers", models: ["flower"], instances: [0, 2, 0, 3, 0, 1] },
    ],
  });
  if (!parsed.ok) throw new Error("fixture");
  const p = selectionPrefab(parsed.value, ["tree", "flowers"], "yard", "Yard", [0, 0, 0]);
  const layout = placePrefab(p, "a", { position: [0, 0, 0], yaw: 0, scale: [1, 1, 1] });
  const store = new EditorStore(layout),
    original = serializeLayout(layout);
  const item = layout.items[0]!;
  const changes = linkedTransformChanges(
    layout,
    { items: [{ ...item, position: [10, 0, 0] }] },
    new Map([[p.key, p]]),
  );
  store.run(changeCommand(layout, "Move prefab", changes));
  expect(store.layout.scatter[0]!.instances[1]).toBe(12);
  store.undo();
  expect(serializeLayout(store.layout)).toBe(original);
});

it("copies a linked prefab with independent ids and removes its scatter on delete", async () => {
  const { copySelection, pasteChanges, parseClipboard, deleteChanges } =
    await import("./clipboard");
  const parsed = parseLayout({
    ...emptyLayout("yard"),
    items: [{ id: "tree", model: "oak", position: [0, 0, 0] }],
    scatter: [
      { id: "flowers", name: "Flowers", models: ["flower"], instances: [0, 2, 0, 3, 0, 1] },
    ],
  });
  if (!parsed.ok) throw new Error("fixture");
  const p = selectionPrefab(parsed.value, ["tree", "flowers"], "yard", "Yard", [0, 0, 0]);
  const layout = placePrefab(p, "a", { position: [0, 0, 0], yaw: 0, scale: [1, 1, 1] });
  const payload = parseClipboard(
    JSON.stringify(
      copySelection(
        layout,
        layout.items.map((i) => i.id),
      ),
    ),
  );
  expect(payload?.scatter).toHaveLength(1);
  const copy = pasteChanges(layout, payload!, [10, 0]);
  expect(copy.changes.groups?.[0]?.prefab?.instance).not.toBe("a");
  expect(copy.changes.items?.[0]?.prefab?.instance).toBe(copy.changes.groups?.[0]?.id);
  expect(copy.changes.scatter?.[0]?.instances[1]).toBe(12);
  const removed = deleteChanges(
    layout,
    layout.items.map((i) => i.id),
  );
  expect(removed.remove).toContain(layout.scatter[0]!.id);
});
