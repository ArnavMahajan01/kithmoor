import { describe, expect, it } from "vitest";
import { createRng } from "@shared/rng";
import { emptyLayout, serializeLayout, type LayoutItem, type MapLayout } from "@game/map/layout";
import {
  arrayChanges,
  copySelection,
  deleteChanges,
  expandTogether,
  freshId,
  groupChanges,
  parseClipboard,
  pasteChanges,
  ungroupChanges,
} from "./clipboard";
import { applyPatch, changeCommand } from "./commands";
import { EditorStore } from "./store";

const item = (id: string, x: number, group?: string): LayoutItem => ({
  id,
  model: "fence",
  position: [x, 0, 0],
  yaw: 0,
  pitch: 0,
  roll: 0,
  scale: [1, 1, 1],
  ...(group ? { group } : {}),
  hidden: false,
  locked: false,
  castShadow: true,
  followGround: true,
});

function village(): MapLayout {
  const l = emptyLayout("t");
  l.groups.push(
    { id: "house", name: "House", together: true },
    { id: "trees", name: "Trees", together: false },
  );
  l.items.push(
    item("wall-1", 0, "house"),
    item("wall-2", 1, "house"),
    item("oak-1", 5, "trees"),
    item("rock-1", 9),
  );
  l.markers.push({
    id: "anchor-well-1",
    kind: "anchor",
    location: "well",
    index: 1,
    position: [3, 0, 3],
  });
  return l;
}

const apply = (layout: MapLayout, label: string, changes: Parameters<typeof changeCommand>[2]) =>
  applyPatch(layout, changeCommand(layout, label, changes).after);

describe("copy, paste, groups and arrays (spec 220h)", () => {
  it("makes fresh ids", () => {
    const taken = new Set(["oak-1", "oak-2"]);
    expect(freshId("oak-1", taken)).toBe("oak-3");
    expect(freshId("barrel", taken)).toBe("barrel-1");
    expect(taken.has("oak-3")).toBe(true);
  });

  it("copies a whole group with it, and a partly copied group without it", () => {
    const whole = copySelection(village(), ["wall-1", "wall-2"]);
    expect(whole.groups.map((g) => g.id)).toEqual(["house"]);
    const part = copySelection(village(), ["wall-1", "rock-1", "anchor-well-1"]);
    expect(part.groups).toEqual([]);
    expect(part.items.map((i) => i.group)).toEqual([undefined, undefined]);
    expect(part.markers).toHaveLength(1);
  });

  it("pastes with fresh ids, moved, keeping copied groups together", () => {
    const layout = village();
    const payload = parseClipboard(JSON.stringify(copySelection(layout, ["wall-1", "wall-2"])))!;
    const { changes, ids } = pasteChanges(layout, payload, [10, -2]);
    expect(ids).toEqual(["wall-3", "wall-4"]);
    expect(changes.groups?.map((g) => [g.id, g.together])).toEqual([["house-1", true]]);
    expect(changes.items?.map((i) => [i.group, i.position])).toEqual([
      ["house-1", [10, 0, -2]],
      ["house-1", [11, 0, -2]],
    ]);
    expect(parseClipboard("not json")).toBeNull();
    expect(parseClipboard('{"tag":"something else"}')).toBeNull();
  });

  it("deletes, removing groups left empty", () => {
    const changes = deleteChanges(village(), ["wall-1", "wall-2"]);
    expect(changes.remove).toEqual(["wall-1", "wall-2", "house"]);
    expect(deleteChanges(village(), ["wall-1"]).remove).toEqual(["wall-1"]);
  });

  it("groups items into one that moves as one, and ungroups them", () => {
    const layout = village();
    const { changes, group } = groupChanges(layout, ["rock-1", "oak-1"], "Rock garden");
    expect(group).toBe("rock-garden-1");
    const grouped = apply(layout, "Group", changes);
    expect(grouped.groups.find((g) => g.id === group)).toMatchObject({ together: true });
    expect(grouped.items.filter((i) => i.group === group).map((i) => i.id)).toEqual([
      "oak-1",
      "rock-1",
    ]);
    const ungrouped = apply(grouped, "Ungroup", ungroupChanges(grouped, ["rock-1", "oak-1"]));
    expect(ungrouped.groups.some((g) => g.id === group)).toBe(false);
    expect(ungrouped.items.find((i) => i.id === "rock-1")?.group).toBeUndefined();
  });

  it("repeats along a line with distinct ids", () => {
    const { changes, ids } = arrayChanges(village(), ["rock-1"], 3, [2, 0]);
    expect(ids).toEqual(["rock-2", "rock-3", "rock-4"]);
    expect(changes.items?.map((i) => i.position[0])).toEqual([11, 13, 15]);
  });

  it("takes a whole moving-as-one group on a click, unless it was entered", () => {
    expect(expandTogether(village(), ["wall-1"], new Set()).sort()).toEqual(["wall-1", "wall-2"]);
    expect(expandTogether(village(), ["wall-1"], new Set(["house"]))).toEqual(["wall-1"]);
    expect(expandTogether(village(), ["oak-1"], new Set())).toEqual(["oak-1"]);
  });
});

describe("history over many commands (spec 220h)", () => {
  it("undoing 200 random commands returns the starting layout exactly", () => {
    const start = village();
    const store = new EditorStore(start);
    const rng = createRng(220);
    for (let n = 0; n < 200; n += 1) {
      const layout = store.layout;
      const ids = layout.items.map((i) => i.id);
      const pick = () => rng.pick(ids);
      switch (rng.int(0, 5)) {
        case 0: {
          const target = layout.items.find((i) => i.id === pick())!;
          store.run(
            changeCommand(layout, "Move", {
              items: [{ ...target, position: [rng.int(-50, 50), 0, rng.int(-50, 50)] }],
            }),
          );
          break;
        }
        case 1: {
          const { changes } = pasteChanges(layout, copySelection(layout, [pick()]), [1, 1]);
          store.run(changeCommand(layout, "Paste", changes));
          break;
        }
        case 2:
          if (ids.length > 3)
            store.run(changeCommand(layout, "Delete", deleteChanges(layout, [pick()])));
          break;
        case 3:
          store.run(
            changeCommand(layout, "Group", groupChanges(layout, [pick(), pick()], "G").changes),
          );
          break;
        case 4:
          store.run(changeCommand(layout, "Ungroup", ungroupChanges(layout, [pick()])));
          break;
        default:
          store.run(
            changeCommand(
              layout,
              "Repeat",
              arrayChanges(layout, [pick()], rng.int(1, 3), [2, 0]).changes,
            ),
            {
              merge: rng.next() < 0.3,
            },
          );
      }
    }
    expect(store.history.done.length).toBeGreaterThan(100);
    store.undoTo(0);
    expect(serializeLayout(store.layout)).toBe(serializeLayout(start));
    expect(store.dirty).toBe(false);
  });
});
