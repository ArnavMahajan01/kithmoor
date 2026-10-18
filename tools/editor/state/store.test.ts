import { describe, expect, it } from "vitest";
import { emptyLayout, type LayoutItem, type MapLayout } from "@game/map/layout";
import { applyPatch, changeCommand, isEmptyCommand, mergeCommands, touchedIds } from "./commands";
import { EditorStore, layoutIds } from "./store";

const item = (id: string, x = 0, model = "oak"): LayoutItem => ({
  id,
  model,
  position: [x, 0, 0],
  yaw: 0,
  pitch: 0,
  roll: 0,
  scale: [1, 1, 1],
  hidden: false,
  locked: false,
  castShadow: true,
  followGround: true,
});

function village(): MapLayout {
  const layout = emptyLayout("test");
  layout.items.push(item("a", 1), item("b", 2), item("c", 3));
  layout.markers.push({ id: "spawn", kind: "spawn", name: "player-start", position: [0, 0, 0] });
  return layout;
}

describe("editor commands (specs 220e and 220h)", () => {
  it("adds, replaces in place and removes entries, and undoes exactly", () => {
    const layout = village();
    const command = changeCommand(layout, "Edit", {
      items: [item("b", 20), item("d", 4)],
      remove: ["a", "spawn"],
    });
    const after = applyPatch(layout, command.after);
    expect(after.items.map((i) => [i.id, i.position[0]])).toEqual([
      ["b", 20],
      ["c", 3],
      ["d", 4],
    ]);
    expect(after.markers).toEqual([]);
    expect(after.groups).toBe(layout.groups);
    const back = applyPatch(after, command.before);
    expect(back.items.map((i) => i.id).sort()).toEqual(["a", "b", "c"]);
    expect(back.items.find((i) => i.id === "b")!.position[0]).toBe(2);
    expect(back.markers.map((m) => m.id)).toEqual(["spawn"]);
    expect([...touchedIds(command)].sort()).toEqual(["a", "b", "d", "spawn"]);
  });

  it("merges two steps into one that undoes to the start", () => {
    const layout = village();
    const first = changeCommand(layout, "Move", { items: [item("a", 5)] });
    const mid = applyPatch(layout, first.after);
    const second = changeCommand(mid, "Move", { items: [item("a", 9), item("b", 7)] });
    const merged = mergeCommands(first, second);
    const end = applyPatch(layout, merged.after);
    expect(end.items.map((i) => i.position[0])).toEqual([9, 7, 3]);
    expect(applyPatch(end, merged.before).items.map((i) => i.position[0])).toEqual([1, 2, 3]);
    expect(isEmptyCommand(changeCommand(layout, "Nothing", {}))).toBe(true);
  });
});

describe("editor store (specs 220e and 220h)", () => {
  it("runs, undoes and redoes, and knows when it is saved", () => {
    const store = new EditorStore(village());
    const kinds: string[] = [];
    store.subscribe((c) => kinds.push(c.kind));
    expect(store.dirty).toBe(false);
    store.run(changeCommand(store.layout, "Move a", { items: [item("a", 10)] }));
    expect(store.dirty).toBe(true);
    store.markSaved();
    expect(store.dirty).toBe(false);
    store.run(changeCommand(store.layout, "Remove b", { remove: ["b"] }));
    store.undo();
    expect(store.dirty).toBe(false);
    expect(store.layout.items.map((i) => i.id)).toContain("b");
    store.redo();
    expect(store.layout.items.map((i) => i.id)).not.toContain("b");
    expect(store.history).toEqual({ done: ["Move a", "Remove b"], undone: [] });
    expect(kinds).toEqual(["run", "saved", "run", "undo", "redo"]);
  });

  it("can't get back to a saved point that a new edit replaced", () => {
    const store = new EditorStore(village());
    store.run(changeCommand(store.layout, "One", { items: [item("a", 10)] }));
    store.markSaved();
    store.undo();
    store.run(changeCommand(store.layout, "Two", { items: [item("a", 20)] }));
    store.undo();
    expect(store.dirty).toBe(true);
    // Merging into the command that was just saved also leaves the saved point behind.
    const merged = new EditorStore(village());
    merged.run(changeCommand(merged.layout, "Drag", { items: [item("a", 1.5)] }));
    merged.markSaved();
    merged.run(changeCommand(merged.layout, "Drag", { items: [item("a", 2)] }), { merge: true });
    expect(merged.dirty).toBe(true);
    expect(merged.history.done).toEqual(["Drag"]);
  });

  it("keeps the selection to ids that exist", () => {
    const store = new EditorStore(village());
    store.setSelection(["a", "ghost", "c", "a"]);
    expect(store.selection).toEqual(["a", "c"]);
    store.run(changeCommand(store.layout, "Remove", { remove: ["a"] }));
    expect(store.selection).toEqual(["c"]);
    expect(layoutIds(store.layout).has("spawn")).toBe(true);
  });

  it("loads a draft as unsaved", () => {
    const store = new EditorStore(emptyLayout("x"));
    store.load(village(), { unsaved: true });
    expect(store.dirty).toBe(true);
    store.load(village());
    expect(store.dirty).toBe(false);
  });
});
