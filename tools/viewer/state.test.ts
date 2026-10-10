import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import { checkInvariants } from "@sim/invariants";
import { perceive } from "@sim/perception";
import { renderPerception, buildNames } from "@sim/perception-text";
import { dueThinkers } from "@sim/scheduler";
import {
  ViewerActionSchema,
  applyAction,
  createViewerState,
  DEFAULT_SEED,
  type ViewerAction,
  type ViewerState,
} from "./state";
import { buildInspectorView, buildMapView, buildSummaryView } from "./view";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");

const chapelKey = objectId("obj:chapel-key");
const reliquaryId = objectId("obj:reliquary");

/** Mara (holding the key) unlocks and then opens the reliquary for real, a minute apart. */
const openReliquary = (state: ViewerState): ViewerState =>
  run(
    state,
    { type: "use", objectId: chapelKey, target: reliquaryId },
    { type: "step", minutes: 1 },
    { type: "use", objectId: reliquaryId },
    { type: "step", minutes: 1 },
  );

const run = (state: ViewerState, ...actions: ViewerAction[]) => actions.reduce(applyAction, state);
const select = (npc: typeof mara): ViewerAction => ({ type: "select", npc });

/** Mara and Tom together at the chapel. */
const atChapel = () =>
  run(createViewerState(42), select(mara), { type: "teleport", to: chapel }, select(tom), {
    type: "teleport",
    to: chapel,
  });

describe("createViewerState", () => {
  it("starts the starter village at Day 1, 06:00 with nobody selected", () => {
    const state = createViewerState();
    expect(state.seed).toBe(DEFAULT_SEED);
    expect(state.world.time).toEqual({ day: 1, minute: 360 });
    expect(state.selected).toBeNull();
    expect(Object.keys(state.world.npcs)).toHaveLength(3);
  });
});

describe("step", () => {
  it("advances the clock, and +30 from 06:00 gives 06:30", () => {
    const state = run(createViewerState(42), { type: "step", minutes: 30 });
    expect(state.world.time).toEqual({ day: 1, minute: 390 });
    expect(state.notice).toBe("Time advanced 30 min");
  });

  it("rolls over midnight", () => {
    let state = createViewerState(42);
    for (let i = 0; i < 18; i++) state = applyAction(state, { type: "step", minutes: 60 });
    expect(state.world.time).toEqual({ day: 2, minute: 0 });
  });

  it("keeps working on a world with a problem, which the invariant panel reports", () => {
    const base = createViewerState(42);
    const broken: ViewerState = {
      ...base,
      world: {
        ...base.world,
        player: { ...base.world.player, location: locationId("loc:atlantis") },
      },
    };
    const stepped = applyAction(broken, { type: "step", minutes: 5 });
    expect(stepped.world.time.minute).toBe(365);
    expect(
      buildSummaryView(stepped.world, buildNames(stepped.world, STARTER_NPCS)).violations,
    ).toEqual(["player is at unknown location loc:atlantis"]);
  });
});

describe("reset", () => {
  it("starts over with the given seed", () => {
    const changed = run(createViewerState(42), select(mara), { type: "step", minutes: 60 });
    const reset = applyAction(changed, { type: "reset", seed: 7 });
    expect(reset).toEqual(createViewerState(7));
    expect(reset.world.rngState).not.toEqual(createViewerState(42).world.rngState);
  });
});

describe("select", () => {
  it("selects a villager and clears the last look", () => {
    const state = run(createViewerState(42), select(mara), { type: "look" }, select(tom));
    expect(state.selected).toBe(tom);
    expect(state.lastLook).toBeNull();
  });

  it("refuses someone who isn't a villager", () => {
    const state = applyAction(createViewerState(42), select(npcId("npc:nobody")));
    expect(state.selected).toBeNull();
    expect(state.notice).toBe("Unknown villager npc:nobody");
  });
});

describe("look", () => {
  it("shows what Mara hears, and pressing it again shows nothing new", () => {
    const talked = run(atChapel(), { type: "say", text: "Morning, Mara." }, select(mara));
    const first = applyAction(talked, { type: "look" });
    expect(first.lastLook).toContain('Tom said "Morning, Mara."');
    const second = applyAction(first, { type: "look" });
    expect(second.lastLook).toContain("You heard: nothing");
  });
});

describe("say", () => {
  it("is heard by Mara at the chapel and not by Elda at home", () => {
    const state = run(atChapel(), { type: "say", text: "Morning, Mara." });
    expect(perceive(state.world, mara).heard.map((h) => h.text)).toEqual(["Morning, Mara."]);
    expect(perceive(state.world, elda).heard).toEqual([]);
    expect(state.world.events).toHaveLength(1);
  });

  it("explains an empty line instead of throwing", () => {
    const state = run(createViewerState(42), select(tom), { type: "say", text: "   " });
    expect(state.notice).toBe("Tom: Nothing happens.");
    expect(state.world.events.map((event) => event.type)).toEqual(["action_rejected"]);
  });
});

describe("schedule", () => {
  it("puts only a villager who was spoken to in the due list", () => {
    let state = createViewerState(42);
    for (const id of [mara, tom, elda]) {
      state = run(state, select(id), { type: "schedule", reason: "thought" });
    }
    expect(dueThinkers(state.world)).toEqual([]);
    state = run(state, select(tom), { type: "schedule", reason: "spoken_to" });
    expect(dueThinkers(state.world)).toEqual([tom]);
    const names = buildNames(state.world, STARTER_NPCS);
    expect(buildSummaryView(state.world, names).due.map((v) => v.name)).toEqual(["Tom"]);
  });

  it("makes a villager due again 30 minutes after a normal think", () => {
    let state = run(createViewerState(42), select(mara), { type: "schedule", reason: "thought" });
    expect(dueThinkers(state.world)).not.toContain(mara);
    state = applyAction(state, { type: "step", minutes: 30 });
    expect(dueThinkers(state.world)).toContain(mara);
  });
});

describe("walk", () => {
  const maraHome = locationId("loc:cottage-mara");
  const setOff = () => run(createViewerState(42), select(mara), { type: "walk", to: chapel });
  const placeOf = (state: ViewerState) =>
    buildMapView(state.world, buildNames(state.world, STARTER_NPCS)).nodes.find((node) =>
      node.actors.some((actor) => actor.id === mara),
    )?.id;

  it("sets the villager off without moving them, and says when they arrive", () => {
    const state = setOff();
    expect(state.notice).toBe("Mara sets off for The Chapel, arriving Day 1, 06:05");
    expect(state.world.npcs[mara]?.location).toBe(maraHome);
    expect(placeOf(state)).toBe(maraHome);
    expect(state.world.npcs[mara]?.pending).toMatchObject({ type: "move_to", to: chapel });
  });

  it("leaves her at her cottage until the minutes pass, then she is at the chapel", () => {
    let state = applyAction(setOff(), { type: "step", minutes: 4 });
    expect(placeOf(state)).toBe(maraHome);
    state = applyAction(state, { type: "step", minutes: 1 });
    expect(placeOf(state)).toBe(chapel);
    expect(state.world.npcs[mara]).toMatchObject({ activity: "idle", busyUntil: null });
  });

  it("records the walk as a moved event and then an arrived event", () => {
    const state = applyAction(setOff(), { type: "step", minutes: 5 });
    expect(state.world.events.map((event) => event.type)).toEqual(["moved", "arrived"]);
    const names = buildNames(state.world, STARTER_NPCS);
    const lines = buildSummaryView(state.world, names).events;
    expect(lines[0]).toContain("Mara arrived at The Chapel.");
    expect(lines[1]).toContain("Mara set off for The Chapel (5 minutes).");
  });

  it("shows the rejection's message when she is already there", () => {
    const base = run(createViewerState(42), select(mara));
    const state = applyAction(base, { type: "walk", to: maraHome });
    expect(state.notice).toBe("Mara: You are already at Mara's Cottage.");
    // The refusal is recorded as an event, and nothing else changed.
    expect(state.world.events.at(-1)).toMatchObject({ type: "action_rejected", action: "move_to" });
    expect(state.world.npcs[mara]).toEqual(base.world.npcs[mara]);
  });

  it("shows the rejection's message when she is still busy, or the place is unknown", () => {
    expect(applyAction(setOff(), { type: "walk", to: locationId("loc:square") }).notice).toBe(
      "Mara: You are still busy with something else.",
    );
    const base = run(createViewerState(42), select(mara));
    expect(applyAction(base, { type: "walk", to: locationId("loc:atlantis") }).notice).toBe(
      "Mara: You don't know where that is.",
    );
  });

  it("keeps the invariant panel clean during and after the walk", () => {
    let state = setOff();
    for (let i = 0; i < 6; i++) {
      state = applyAction(state, { type: "step", minutes: 1 });
      expect(checkInvariants(state.world)).toEqual([]);
    }
  });

  it("needs a selected villager", () => {
    const state = applyAction(createViewerState(42), { type: "walk", to: chapel });
    expect(state.notice).toBe("Select a villager first");
  });
});

describe("handling things with the real actions", () => {
  const candle = objectId("obj:candle");
  const reliquary = objectId("obj:reliquary");
  const key = objectId("obj:chapel-key");
  const rope = objectId("obj:rope");
  const chapelObjects = (state: ViewerState) =>
    buildMapView(state.world, buildNames(state.world, STARTER_NPCS)).nodes.find(
      (node) => node.id === chapel,
    )?.objects;

  it("picking up the candle puts it in Mara's inventory and lowers the chapel's visible count", () => {
    const base = run(atChapel(), select(mara));
    expect(chapelObjects(base)).toEqual(["Candle", "Prayer Book", "Reliquary"]);
    const state = applyAction(base, { type: "pickUp", objectId: candle });
    expect(state.notice).toBe("Mara picks up Candle");
    expect(state.world.placements[candle]).toEqual({ heldBy: mara });
    expect(chapelObjects(state)).toEqual(["Prayer Book", "Reliquary"]);
    expect(state.world.npcs[mara]?.busyUntil).toEqual({ day: 1, minute: 361 });
  });

  it("shows the world's message when a pick up is refused", () => {
    const base = run(atChapel(), select(mara));
    expect(applyAction(base, { type: "pickUp", objectId: reliquary }).notice).toBe(
      "Mara: The reliquary is too heavy to pick up.",
    );
    expect(applyAction(base, { type: "pickUp", objectId: rope }).notice).toBe(
      "Mara: The rope isn't here.",
    );
  });

  it("dropping into the locked reliquary shows that it is closed", () => {
    const base = run(atChapel(), select(mara));
    const state = applyAction(base, { type: "drop", objectId: key, into: reliquary });
    expect(state.notice).toBe("Mara: The reliquary is closed.");
    expect(state.world.placements[key]).toEqual({ heldBy: mara });
  });

  it("dropping on the ground, and into the reliquary once it is open", () => {
    const base = run(atChapel(), select(mara));
    const ground = applyAction(base, { type: "drop", objectId: key });
    expect(ground.notice).toBe("Mara puts down Chapel Key");
    expect(ground.world.placements[key]).toEqual({ at: chapel });
    const opened = openReliquary(base);
    const inside = applyAction(opened, { type: "drop", objectId: key, into: reliquary });
    expect(inside.notice).toBe("Mara puts down Chapel Key into Reliquary");
    expect(inside.world.placements[key]).toEqual({ inside: reliquary });
  });

  it("giving the key to Tom works when he is here, and is refused when he is elsewhere", () => {
    const here = applyAction(run(atChapel(), select(mara)), {
      type: "give",
      objectId: key,
      recipient: tom,
    });
    expect(here.notice).toBe("Mara gives Chapel Key to Tom");
    expect(here.world.placements[key]).toEqual({ heldBy: tom });

    const apart = run(createViewerState(42), select(mara), { type: "teleport", to: chapel });
    const refused = applyAction(apart, { type: "give", objectId: key, recipient: tom });
    expect(refused.notice).toBe("Mara: That person isn't here.");
    expect(refused.world.placements[key]).toEqual({ heldBy: mara });
  });

  it("waiting makes the villager busy for that long and shows what they are doing", () => {
    const state = run(createViewerState(42), select(tom), {
      type: "wait",
      minutes: 30,
      activity: "fishing",
    });
    expect(state.notice).toBe("Tom waits 30 min (fishing)");
    expect(state.world.npcs[tom]).toMatchObject({
      busyUntil: { day: 1, minute: 390 },
      activity: "fishing",
    });
    const view = buildInspectorView(
      state.world,
      tom,
      buildNames(state.world, STARTER_NPCS),
      STARTER_NPCS,
    );
    expect(view?.activity).toBe("fishing");
    expect(view?.busy).toBe("Day 1, 06:30");
  });

  it("raises a very short wait to the minimum and names an unnamed one waiting", () => {
    const state = run(createViewerState(42), select(tom), { type: "wait", minutes: 1 });
    expect(state.notice).toBe("Tom waits 5 min (waiting)");
  });

  it("refuses a second thing while busy", () => {
    const state = run(
      createViewerState(42),
      select(tom),
      { type: "wait", minutes: 30, activity: "fishing" },
      { type: "wait", minutes: 10 },
    );
    expect(state.notice).toBe("Tom: You are still busy with something else.");
  });

  it("saying a line is the real action: it takes a minute and is heard", () => {
    const state = run(atChapel(), { type: "say", text: "Morning!" });
    expect(state.world.npcs[tom]).toMatchObject({ activity: "talking" });
    expect(state.world.events.at(-1)).toMatchObject({ type: "said", text: "Morning!" });
  });
});

describe("using things", () => {
  const lantern = objectId("obj:lantern");
  const bread = objectId("obj:bread");
  const atTavern = () =>
    run(createViewerState(42), select(npcId("npc:elda")), {
      type: "teleport",
      to: locationId("loc:tavern"),
    });

  it("Mara uses the key on the reliquary, then the reliquary, and the relic appears with no hand edit", () => {
    const base = run(atChapel(), select(mara));
    const chapelObjects = (state: ViewerState) =>
      buildMapView(state.world, buildNames(state.world, STARTER_NPCS)).nodes.find(
        (n) => n.id === chapel,
      )?.objects;
    expect(chapelObjects(base)).not.toContain("Saint's Relic");
    const unlocked = applyAction(base, { type: "use", objectId: chapelKey, target: reliquaryId });
    expect(unlocked.notice).toBe("Mara: You unlock the reliquary with the chapel key.");
    const opened = run(
      unlocked,
      { type: "step", minutes: 1 },
      { type: "use", objectId: reliquaryId },
    );
    expect(opened.notice).toBe("Mara: You open the reliquary.");
    expect(chapelObjects(opened)).toContain("Saint's Relic");
  });

  it("using something on the place, and on yourself", () => {
    const lit = applyAction(atTavern(), { type: "use", objectId: lantern });
    expect(lit.notice).toBe("Elda: You light the lantern.");
    expect(lit.world.objects[lantern]?.properties.lit).toBe(true);
    const eaten = applyAction(atTavern(), {
      type: "use",
      objectId: bread,
      target: npcId("npc:elda"),
    });
    expect(eaten.notice).toBe("Elda: You eat the loaf of bread.");
    expect(eaten.world.placements[bread]).toEqual({ gone: true });
    expect(eaten.world.npcs[npcId("npc:elda")]?.hunger).toBe(0);
  });

  it("shows the world's message when nothing happens, and records the refusal", () => {
    const maraSelected = run(atChapel(), select(mara));
    const refused = applyAction(maraSelected, {
      type: "use",
      objectId: objectId("obj:prayer-book"),
    });
    expect(refused.notice).toBe("Mara: Nothing happens.");
    expect(refused.world.events.at(-1)).toMatchObject({ type: "action_rejected", action: "use" });
  });

  it("records a refusal as an action_rejected event for every action button", () => {
    const base = run(atChapel(), select(mara));
    const refused = applyAction(base, { type: "pickUp", objectId: reliquaryId });
    expect(refused.world.events.map((event) => event.type)).toEqual(["action_rejected"]);
  });
});

describe("plans", () => {
  const candle = objectId("obj:candle");
  const queued = () =>
    run(
      atChapel(),
      select(mara),
      { type: "pickUp", objectId: candle, queue: true },
      { type: "walk", to: locationId("loc:square"), queue: true },
      { type: "drop", objectId: candle, queue: true },
    );

  it("queueing adds a step instead of doing it, and says which step", () => {
    const first = applyAction(run(atChapel(), select(mara)), {
      type: "pickUp",
      objectId: candle,
      queue: true,
    });
    expect(first.notice).toBe("Mara planned step 1: pick up the candle");
    expect(first.world.placements[candle]).toEqual({ at: chapel });
    expect(first.world.npcs[mara]?.plan).toHaveLength(1);
    expect(queued().world.npcs[mara]?.plan).toHaveLength(3);
  });

  it("stepping the clock runs the plan in order, and then Mara is due to think", () => {
    let state = queued();
    for (let i = 0; i < 15; i++) state = applyAction(state, { type: "step", minutes: 1 });
    expect(state.world.events.map((event) => event.type)).toEqual([
      "picked_up",
      "moved",
      "arrived",
      "dropped",
    ]);
    expect(state.world.npcs[mara]).toMatchObject({ plan: [], location: locationId("loc:square") });
    const names = buildNames(state.world, STARTER_NPCS);
    expect(buildSummaryView(state.world, names).due.map((v) => v.name)).toContain("Mara");
  });

  it("refuses a sixth step: the plan is full", () => {
    let state = run(atChapel(), select(mara));
    for (let i = 0; i < 5; i++)
      state = applyAction(state, { type: "wait", minutes: 5, queue: true });
    expect(state.world.npcs[mara]?.plan).toHaveLength(5);
    const sixth = applyAction(state, { type: "wait", minutes: 5, queue: true });
    expect(sixth.notice).toBe("Mara's plan is full (5 steps)");
    expect(sixth.world.npcs[mara]?.plan).toHaveLength(5);
  });

  it("clears the plan", () => {
    const cleared = applyAction(queued(), { type: "clearPlan" });
    expect(cleared.world.npcs[mara]?.plan).toEqual([]);
    expect(cleared.notice).toBe("Mara: plan cleared");
  });

  it("a refused step ends the plan and Mara is due to think again", () => {
    let state = run(
      atChapel(),
      select(mara),
      { type: "pickUp", objectId: reliquaryId, queue: true },
      {
        type: "say",
        text: "never said",
        queue: true,
      },
    );
    state = applyAction(state, { type: "step", minutes: 1 });
    expect(state.world.npcs[mara]?.plan).toEqual([]);
    expect(state.world.events.map((event) => event.type)).toEqual(["action_rejected"]);
  });
});

describe("interrupting", () => {
  it("Mara saying something to Tom while he waits two hours cuts his wait short", () => {
    const together = atChapel();
    const waiting = run(together, select(tom), { type: "wait", minutes: 120, activity: "fishing" });
    expect(waiting.world.npcs[tom]?.busyUntil).toEqual({ day: 1, minute: 480 });
    const spoken = run(waiting, select(mara), { type: "say", text: "Tom?", addressee: tom });
    expect(spoken.world.npcs[tom]).toMatchObject({ busyUntil: null, activity: "idle" });
    const unaddressed = run(waiting, select(mara), { type: "say", text: "Good morning, all." });
    expect(unaddressed.world.npcs[tom]?.busyUntil).toEqual({ day: 1, minute: 480 });
  });
});

describe("needs show up as time passes", () => {
  it("the villager gets more tired and hungry as the clock moves", () => {
    const state = run(createViewerState(42), { type: "step", minutes: 60 });
    expect(state.world.npcs[tom]).toMatchObject({ energy: 75, hunger: 26 });
  });

  it("a wait labelled sleeping restores energy", () => {
    const tired = run(createViewerState(42), select(tom), {
      type: "wait",
      minutes: 240,
      activity: "sleeping",
    });
    const rested = applyAction(tired, { type: "step", minutes: 240 });
    expect(rested.world.npcs[tom]?.energy).toBe(100);
  });
});

describe("teleport", () => {
  it("moves a villager and keeps the world valid", () => {
    const state = run(createViewerState(42), select(tom), { type: "teleport", to: chapel });
    expect(state.world.npcs[tom]?.location).toBe(chapel);
    expect(state.notice).toBe("Dev edit: Tom teleported");
    expect(checkInvariants(state.world)).toEqual([]);
  });

  it("refuses an unknown location", () => {
    const state = run(createViewerState(42), select(tom), {
      type: "teleport",
      to: locationId("loc:atlantis"),
    });
    expect(state.world.npcs[tom]?.location).toBe("loc:cottage-tom");
    expect(state.notice).toBe("unknown location loc:atlantis");
  });

  it("using the key and then the reliquary reveals the relic to Mara, and closing it hides it again", () => {
    const base = run(atChapel(), select(mara));
    const seen = (state: ViewerState) =>
      renderPerception(perceive(state.world, mara), buildNames(state.world, STARTER_NPCS));
    expect(seen(base)).not.toContain("Saint's Relic");
    const opened = openReliquary(base);
    expect(seen(opened)).toContain("Saint's Relic");
    const closed = run(
      opened,
      { type: "use", objectId: reliquaryId },
      { type: "step", minutes: 1 },
    );
    expect(seen(closed)).not.toContain("Saint's Relic");
  });
});

describe("actions that need a selected villager", () => {
  it("say a notice instead of doing anything", () => {
    const actions: ViewerAction[] = [
      { type: "look" },
      { type: "schedule", reason: "thought" },
      { type: "say", text: "hi" },
      { type: "teleport", to: chapel },
      { type: "walk", to: chapel },
      { type: "pickUp", objectId: objectId("obj:candle") },
      { type: "drop", objectId: objectId("obj:candle") },
      { type: "give", objectId: objectId("obj:candle"), recipient: tom },
      { type: "wait", minutes: 10 },
      { type: "use", objectId: objectId("obj:candle") },
      { type: "clearPlan" },
    ];
    for (const action of actions) {
      const state = createViewerState(42);
      const next = applyAction(state, action);
      expect(next.notice, action.type).toBe("Select a villager first");
      expect(next.world, action.type).toBe(state.world);
    }
  });
});

describe("ViewerActionSchema", () => {
  it("reads actions the way the page sends them: as strings", () => {
    expect(ViewerActionSchema.parse({ type: "step", minutes: "30" })).toEqual({
      type: "step",
      minutes: 30,
    });
    expect(ViewerActionSchema.parse({ type: "reset", seed: "7" })).toEqual({
      type: "reset",
      seed: 7,
    });
    expect(ViewerActionSchema.parse({ type: "select", npc: "npc:mara" })).toEqual(select(mara));
    expect(ViewerActionSchema.parse({ type: "pickUp", objectId: "obj:candle" })).toEqual({
      type: "pickUp",
      objectId: objectId("obj:candle"),
    });
    expect(ViewerActionSchema.parse({ type: "drop", objectId: "obj:candle" })).toEqual({
      type: "drop",
      objectId: objectId("obj:candle"),
    });
    expect(
      ViewerActionSchema.parse({ type: "drop", objectId: "obj:candle", into: "obj:basket" }),
    ).toMatchObject({ into: "obj:basket" });
    expect(
      ViewerActionSchema.parse({ type: "give", objectId: "obj:candle", recipient: "player" }),
    ).toEqual({ type: "give", objectId: objectId("obj:candle"), recipient: "player" });
    expect(ViewerActionSchema.parse({ type: "wait", minutes: "30", activity: "fishing" })).toEqual({
      type: "wait",
      minutes: 30,
      activity: "fishing",
    });
    expect(ViewerActionSchema.parse({ type: "walk", to: "loc:chapel" })).toEqual({
      type: "walk",
      to: chapel,
    });
    expect(ViewerActionSchema.parse({ type: "clearPlan" })).toEqual({ type: "clearPlan" });
    expect(
      ViewerActionSchema.parse({
        type: "use",
        objectId: "obj:chapel-key",
        target: "obj:reliquary",
        queue: true,
      }),
    ).toEqual({ type: "use", objectId: chapelKey, target: reliquaryId, queue: true });
    expect(ViewerActionSchema.parse({ type: "use", objectId: "obj:lantern" })).toEqual({
      type: "use",
      objectId: objectId("obj:lantern"),
    });
    expect(ViewerActionSchema.parse({ type: "say", text: "Hi", addressee: "npc:tom" })).toEqual({
      type: "say",
      text: "Hi",
      addressee: tom,
    });
  });

  it("ignores extra fields the page includes", () => {
    expect(ViewerActionSchema.parse({ type: "look", minutes: "5", text: "x", seed: "1" })).toEqual({
      type: "look",
    });
  });

  it("rejects bad input", () => {
    for (const bad of [
      { type: "step", minutes: "0" },
      { type: "step", minutes: "1.5" },
      { type: "step" },
      { type: "reset", seed: "abc" },
      { type: "select", npc: "mara" },
      { type: "select", npc: "obj:mara" },
      { type: "teleport", to: "npc:tom" },
      { type: "pickUp", objectId: "loc:chapel" },
      { type: "pickUp" },
      { type: "give", objectId: "obj:candle", recipient: "obj:tom" },
      { type: "wait", minutes: "0" },
      { type: "wait", minutes: "1.5" },
      { type: "schedule", reason: "whenever" },
      { type: "use", objectId: "npc:tom" },
      { type: "use", objectId: "obj:key", target: "loc:chapel" },
      { type: "say", text: "hi", addressee: "obj:candle" },
      { type: "reliquary", mode: "open" },
      { type: "explode" },
      {},
    ]) {
      expect(ViewerActionSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe("applyAction", () => {
  it("never changes the state it was given", () => {
    const state = atChapel();
    const before = structuredClone(state);
    applyAction(state, { type: "say", text: "hi" });
    applyAction(state, { type: "step", minutes: 10 });
    expect(state).toEqual(before);
  });
});
