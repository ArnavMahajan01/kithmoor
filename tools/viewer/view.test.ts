import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import { buildNames } from "@sim/perception-text";
import { createStarterWorld } from "../shared/starter-world";
import { execPickUp } from "@sim/actions/pick-up";
import { setPlan } from "@sim/actions/plan-state";
import { execSay } from "@sim/actions/say";
import { execUse } from "@sim/actions/use";
import type { WorldState } from "@sim/world";
import { withProperties } from "@sim/actions/test-support";
import { moveVillager } from "./dev-actions";
import { buildInspectorView, buildMapView, buildSummaryView, describeAction } from "./view";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const chapel = locationId("loc:chapel");
const square = locationId("loc:square");

/** Has the villager say a line with the real `say` action and returns the new world. */
const speak = (w: WorldState, id: typeof tom, text: string): WorldState => {
  const result = execSay(w, id, text);
  if (!result.ok) throw new Error(result.error.message);
  return result.value.world;
};

const unwrap = <T>(result: { ok: true; value: T } | { ok: false; error: string }): T => {
  if (!result.ok) throw new Error(result.error);
  return result.value;
};

const world = createStarterWorld(42);
const names = buildNames(world, STARTER_NPCS);

describe("buildMapView", () => {
  const view = buildMapView(world, names);

  it("has a node for each of the 10 places and each path once", () => {
    expect(view.nodes).toHaveLength(10);
    expect(view.edges).toHaveLength(11);
    const keys = view.edges.map((edge) => `${edge.from}|${edge.to}`);
    expect(new Set(keys).size).toBe(11);
    for (const edge of view.edges) expect(edge.from < edge.to).toBe(true);
  });

  it("gives each path its travel minutes and the positions of its two ends", () => {
    const squareChapel = view.edges.find((e) => e.from === chapel && e.to === square);
    expect(squareChapel?.minutes).toBe(8);
    const chapelNode = view.nodes.find((n) => n.id === chapel);
    const squareNode = view.nodes.find((n) => n.id === square);
    expect(squareChapel?.a).toEqual({ x: chapelNode?.x, y: chapelNode?.y });
    expect(squareChapel?.b).toEqual({ x: squareNode?.x, y: squareNode?.y });
  });

  it("puts the three villagers at home and the player at the square, with initials", () => {
    const at = (id: string) => view.nodes.find((n) => n.id === id)?.actors;
    expect(at("loc:cottage-mara")).toEqual([{ id: mara, label: "M", color: 1 }]);
    expect(at("loc:cottage-tom")).toEqual([{ id: tom, label: "T", color: 2 }]);
    expect(at("loc:cottage-elda")?.map((a) => a.label)).toEqual(["E"]);
    expect(at("loc:square")).toEqual([{ id: "player", label: "T", color: null }]);
  });

  it("lists only visible objects: the relic is hidden while the reliquary is locked", () => {
    const chapelNode = view.nodes.find((n) => n.id === chapel);
    expect(chapelNode?.objects).toEqual(["Candle", "Prayer Book", "Reliquary"]);
    const open = withProperties(world, objectId("obj:reliquary"), { locked: false, open: true });
    const after = buildMapView(open, names).nodes.find((n) => n.id === chapel);
    expect(after?.objects).toContain("Saint's Relic");
  });

  it("follows villagers when they move", () => {
    const moved = unwrap(moveVillager(world, tom, chapel));
    const node = buildMapView(moved, names).nodes.find((n) => n.id === chapel);
    expect(node?.actors.map((a) => a.id)).toEqual([tom]);
  });
});

describe("buildInspectorView", () => {
  it("describes a villager", () => {
    const view = buildInspectorView(world, mara, names, STARTER_NPCS);
    expect(view).toMatchObject({
      name: "Mara",
      role: "Chapel keeper",
      place: "Mara's Cottage",
      activity: "idle",
      busy: null,
      energy: 80,
      hunger: 20,
      mood: "calm",
      nextThink: "Day 1, 06:00",
      due: true,
      carrying: ["Chapel Key"],
    });
    expect(view?.perception).toContain("Place: Mara's Cottage");
  });

  it("lists what the pickers need: what is here, what is carried, containers, and people", () => {
    const together = unwrap(moveVillager(unwrap(moveVillager(world, mara, chapel)), tom, chapel));
    const view = buildInspectorView(
      together,
      mara,
      buildNames(together, STARTER_NPCS),
      STARTER_NPCS,
    );
    expect(view?.visibleObjects.map((c) => c.label)).toEqual([
      "Candle",
      "Prayer Book",
      "Reliquary",
    ]);
    expect(view?.carried).toEqual([{ id: "obj:chapel-key", label: "Chapel Key" }]);
    expect(view?.containers).toEqual([{ id: "obj:reliquary", label: "Reliquary (closed)" }]);
    expect(view?.peopleHere).toEqual([{ id: tom, label: "Tom" }]);
  });

  it("shows an open container without the closed marker", () => {
    const opened = withProperties(world, objectId("obj:reliquary"), { locked: false, open: true });
    const atChapel = unwrap(moveVillager(opened, mara, chapel));
    const view = buildInspectorView(
      atChapel,
      mara,
      buildNames(atChapel, STARTER_NPCS),
      STARTER_NPCS,
    );
    expect(view?.containers.map((c) => c.label)).toEqual(["Reliquary"]);
    expect(view?.visibleObjects.map((c) => c.label)).toContain("Saint's Relic");
  });

  it("has empty pickers when there is nothing to choose", () => {
    const view = buildInspectorView(world, tom, names, STARTER_NPCS);
    expect(view?.carried).toEqual([]);
    expect(view?.peopleHere).toEqual([]);
    expect(view?.containers).toEqual([]);
  });

  it("returns null for someone who isn't a villager", () => {
    expect(buildInspectorView(world, npcId("npc:nobody"), names, STARTER_NPCS)).toBeNull();
  });

  it("shows what would be heard without marking it as heard", () => {
    let w = unwrap(moveVillager(unwrap(moveVillager(world, mara, chapel)), tom, chapel));
    w = speak(w, tom, "Morning, Mara.");
    const first = buildInspectorView(w, mara, buildNames(w, STARTER_NPCS), STARTER_NPCS);
    const second = buildInspectorView(w, mara, buildNames(w, STARTER_NPCS), STARTER_NPCS);
    expect(first?.perception).toContain('Tom said "Morning, Mara."');
    expect(second?.perception).toEqual(first?.perception);
  });
});

describe("buildSummaryView", () => {
  it("reports the time, who is due, and a healthy world", () => {
    const summary = buildSummaryView(world, names);
    expect(summary.time).toBe("Day 1, 06:00");
    expect(summary.timeOfDay).toBe("dawn");
    expect(summary.due.map((v) => v.name)).toEqual(["Elda", "Mara", "Tom"]);
    expect(summary.events).toEqual([]);
    expect(summary.violations).toEqual([]);
  });

  it("lists events newest first and keeps only the last 20", () => {
    let w = world;
    for (let i = 1; i <= 25; i++) w = speak(w, tom, `line ${i}`);
    const summary = buildSummaryView(w, buildNames(w, STARTER_NPCS));
    expect(summary.events).toHaveLength(20);
    expect(summary.events[0]).toContain("line 25");
    expect(summary.events[19]).toContain("line 6");
  });

  it("shows a violation for a world that has one", () => {
    const broken = {
      ...world,
      player: { ...world.player, location: locationId("loc:atlantis") },
    };
    expect(buildSummaryView(broken, names).violations).toEqual([
      "player is at unknown location loc:atlantis",
    ]);
  });
});

describe("the events panel reads as sentences", () => {
  it("shows the time and a sentence in the narrator's voice, newest first", () => {
    let w = world;
    w = speak(w, tom, "Hello there");
    const lines = buildSummaryView(w, buildNames(w, STARTER_NPCS)).events;
    expect(lines[0]).toBe('Day 1, 06:00 · Tom said: "Hello there"');
  });

  it("describes walks and handling in plain words", () => {
    let w = unwrap(moveVillager(world, mara, chapel));
    const pick = execPickUp(w, mara, objectId("obj:candle"));
    if (!pick.ok) throw new Error(pick.error.message);
    w = pick.value.world;
    const lines = buildSummaryView(w, buildNames(w, STARTER_NPCS)).events;
    expect(lines).toEqual(["Day 1, 06:00 · Mara picked up the candle."]);
  });

  it("never shows a raw id", () => {
    let w = unwrap(moveVillager(world, mara, chapel));
    const used = execUse(w, mara, objectId("obj:chapel-key"), objectId("obj:reliquary"));
    if (!used.ok) throw new Error(used.error.message);
    w = used.value.world;
    for (const line of buildSummaryView(w, buildNames(w, STARTER_NPCS)).events) {
      expect(line).not.toMatch(/\b(npc|obj|loc|evt):/);
    }
  });
});

describe("describeAction", () => {
  const names = buildNames(world, STARTER_NPCS);
  const candle = objectId("obj:candle");

  it("writes each kind of step as a short phrase", () => {
    expect(describeAction({ type: "move_to", to: chapel }, names)).toBe("walk to The Chapel");
    expect(describeAction({ type: "pick_up", objectId: candle }, names)).toBe("pick up the candle");
    expect(describeAction({ type: "drop", objectId: candle }, names)).toBe("drop the candle");
    expect(
      describeAction({ type: "drop", objectId: candle, into: objectId("obj:basket") }, names),
    ).toBe("drop the candle into the basket");
    expect(describeAction({ type: "give", objectId: candle, to: tom }, names)).toBe(
      "give the candle to Tom",
    );
    expect(describeAction({ type: "say", text: "Hi" }, names)).toBe('say "Hi"');
    expect(describeAction({ type: "say", text: "Hi", to: tom }, names)).toBe('say "Hi" to Tom');
    expect(describeAction({ type: "use", objectId: candle }, names)).toBe("use the candle");
    expect(
      describeAction(
        { type: "use", objectId: objectId("obj:chapel-key"), targetId: objectId("obj:reliquary") },
        names,
      ),
    ).toBe("use the chapel key on the reliquary");
    expect(describeAction({ type: "use", objectId: candle, targetId: tom }, names)).toBe(
      "use the candle on Tom",
    );
    expect(describeAction({ type: "wait", minutes: 30 }, names)).toBe("wait 30 min");
    expect(describeAction({ type: "wait", minutes: 30, activity: "fishing" }, names)).toBe(
      "wait 30 min (fishing)",
    );
  });

  it("never shows a raw id, even for things it doesn't know", () => {
    const blank = { locations: {}, objects: {}, actors: {} };
    expect(describeAction({ type: "give", objectId: candle, to: tom }, blank)).toBe(
      "give something to someone",
    );
    expect(describeAction({ type: "move_to", to: chapel }, blank)).toBe("walk to somewhere");
  });
});

describe("the inspector's use and plan lists", () => {
  it("lists what can be used and what it can be used on, including yourself", () => {
    const together = unwrap(moveVillager(unwrap(moveVillager(world, mara, chapel)), tom, chapel));
    const view = buildInspectorView(
      together,
      mara,
      buildNames(together, STARTER_NPCS),
      STARTER_NPCS,
    );
    expect(view?.usable.map((c) => c.label)).toEqual([
      "Candle",
      "Chapel Key",
      "Prayer Book",
      "Reliquary",
    ]);
    expect(view?.useTargets.map((c) => c.label)).toEqual([
      "Candle",
      "Chapel Key",
      "Prayer Book",
      "Reliquary",
      "Tom",
      "yourself",
    ]);
    expect(view?.useTargets.at(-1)?.id).toBe(mara);
  });

  it("shows the plan as one line per step", () => {
    const planned = setPlan(world, mara, [
      { type: "move_to", to: chapel },
      { type: "pick_up", objectId: objectId("obj:candle") },
    ]);
    const view = buildInspectorView(planned, mara, buildNames(planned, STARTER_NPCS), STARTER_NPCS);
    expect(view?.plan).toEqual(["walk to The Chapel", "pick up the candle"]);
    expect(buildInspectorView(world, mara, names, STARTER_NPCS)?.plan).toEqual([]);
  });
});
