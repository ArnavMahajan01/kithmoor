import { describe, expect, it } from "vitest";
import { FARM, RIVER, SQUARE } from "@content/locations";
import { RELIC, ROPE } from "@content/objects";
import { PLAYER } from "../actors";
import { execPickUp } from "../actions/pick-up";
import { execSay } from "../actions/say";
import { execWait } from "../actions/wait";
import { good, holding, placeActor } from "../actions/test-support";
import { appendEvent } from "../event-log";
import { checkInvariants } from "../invariants";
import { tick } from "../scheduler";
import { startThinking } from "../thinking";
import type { WorldState } from "../world";
import { MEMORY_CONFIG } from "./config";
import { recordObservations, rememberObservation, witnessesOf } from "./observe";
import { memoriesOf } from "./store";
import { elda, farmScene, mara, namesOf, newMemory, tom } from "./test-support";

const observe = (world: WorldState) => recordObservations(world, namesOf(world));

describe("recordObservations", () => {
  it("Tom witnessing Mara pick up the rope creates one observation for Tom", () => {
    const world = observe(good(execPickUp(farmScene(), mara, ROPE)).world);
    const toms = memoriesOf(world, tom);
    expect(toms).toHaveLength(1);
    expect(toms[0]).toMatchObject({
      npcId: tom,
      kind: "observation",
      text: "Mara picked up the rope.",
      importance: 2,
      subjects: ["npc:mara", "obj:rope"],
      sourceEventIds: ["evt:1"],
      time: world.time,
    });
    expect(checkInvariants(world)).toEqual([]);
  });

  it("words it from each witness's point of view, and leaves out anyone elsewhere", () => {
    const world = observe(good(execPickUp(farmScene(), mara, ROPE)).world);
    expect(memoriesOf(world, mara).map((m) => m.text)).toEqual(["You picked up the rope."]);
    expect(memoriesOf(world, elda)).toEqual([]);
  });

  it("processes each event once: a second call with nothing new changes nothing", () => {
    const once = observe(good(execPickUp(farmScene(), mara, ROPE)).world);
    expect(once.observedUpTo).toBe(1);
    expect(observe(once)).toBe(once);
  });

  it("skips thinking bookkeeping and private thoughts", () => {
    let world = startThinking(farmScene(), mara);
    world = appendEvent(world, {
      type: "thought",
      time: world.time,
      actorId: mara,
      locationId: FARM,
      text: "I wonder who took it.",
    });
    world = observe(world);
    expect(memoriesOf(world, mara)).toEqual([]);
    expect(memoriesOf(world, tom)).toEqual([]);
    expect(world.observedUpTo).toBe(2);
  });

  it("remembers your own refusal as a rejection and someone else's as an observation", () => {
    const world = observe(
      appendEvent(farmScene(), {
        type: "action_rejected",
        time: farmScene().time,
        actorId: mara,
        locationId: FARM,
        action: "pick_up",
        reason: "The bell isn't here.",
        memorable: true,
      }),
    );
    expect(memoriesOf(world, mara)[0]).toMatchObject({
      kind: "rejection",
      text: "You could not pick something up: The bell isn't here.",
      importance: 3,
    });
    expect(memoriesOf(world, tom)[0]).toMatchObject({
      kind: "observation",
      text: "Mara could not pick something up.",
    });
  });

  it("counts the one who acted as a witness even after they have left", () => {
    let world = good(execPickUp(farmScene(), mara, ROPE)).world;
    world = placeActor(world, mara, SQUARE);
    const event = world.events.at(-1);
    if (!event) throw new Error("no event");
    expect(witnessesOf(world, event)).toEqual([mara, tom]);
  });

  it("scores speech to the villager and anything about a mystery object higher", () => {
    let world = good(execSay(farmScene(), mara, "Good morning, Tom.", tom)).world;
    world = observe(world);
    expect(memoriesOf(world, tom)[0]?.importance).toBe(4);

    let relic = holding(farmScene(), tom, RELIC);
    relic = observe(
      appendEvent(relic, {
        type: "dropped",
        time: relic.time,
        actorId: tom,
        locationId: FARM,
        objectId: RELIC,
        to: { at: FARM },
      }),
    );
    expect(memoriesOf(relic, mara)[0]?.importance).toBe(5);
  });
});

describe("observation dedupe", () => {
  /** Tom fishes in 20-minute waits at the river from 06:00, with Mara watching, for `rounds` rounds. */
  function fishingSession(rounds: number): WorldState {
    let world = placeActor(placeActor(farmScene(), tom, RIVER), mara, RIVER);
    for (let round = 0; round < rounds; round += 1) {
      world = good(execWait(world, tom, 20, "fishing")).world;
      world = tick(world, 20);
      world = observe(world);
    }
    return world;
  }

  it("a long fishing session creates one memory", () => {
    const world = fishingSession(12);
    expect(memoriesOf(world, tom).map((m) => [m.text, m.count])).toEqual([
      ["You waited 20 minutes, fishing.", 12],
    ]);
    expect(memoriesOf(world, mara).map((m) => [m.text, m.count])).toEqual([
      ["Tom waited 20 minutes, fishing.", 12],
    ]);
    const merged = memoriesOf(world, tom)[0];
    expect(merged?.time).toEqual({ day: 1, minute: 6 * 60 + 11 * 20 });
    expect(merged?.sourceEventIds).toHaveLength(MEMORY_CONFIG.maxSourceEvents);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("does not merge the same observation more than 60 minutes after the last one", () => {
    const first = rememberObservation(farmScene(), newMemory(tom, { day: 1, minute: 360 }));
    const near = rememberObservation(first, newMemory(tom, { day: 1, minute: 420 }));
    expect(memoriesOf(near, tom)).toHaveLength(1);
    const far = rememberObservation(first, newMemory(tom, { day: 1, minute: 421 }));
    expect(memoriesOf(far, tom)).toHaveLength(2);
  });

  it("does not merge different text, other kinds, or anything about the player or a mystery object", () => {
    const time = { day: 1, minute: 360 };
    const twice = (overrides: Parameters<typeof newMemory>[2]) => {
      const once = rememberObservation(farmScene(), newMemory(tom, time, overrides));
      return memoriesOf(rememberObservation(once, newMemory(tom, time, overrides)), tom).length;
    };
    expect(twice({})).toBe(1);
    expect(twice({ subjects: [PLAYER] })).toBe(2);
    expect(twice({ subjects: [RELIC] })).toBe(2);
    expect(twice({ kind: "rejection" })).toBe(2);
    const once = rememberObservation(farmScene(), newMemory(tom, time, { text: "A." }));
    expect(
      memoriesOf(rememberObservation(once, newMemory(tom, time, { text: "B." })), tom),
    ).toHaveLength(2);
  });

  it("keeps the higher importance when merging", () => {
    const time = { day: 1, minute: 360 };
    let world = rememberObservation(farmScene(), newMemory(tom, time, { importance: 2 }));
    world = rememberObservation(world, newMemory(tom, time, { importance: 4 }));
    expect(memoriesOf(world, tom)[0]).toMatchObject({ importance: 4, count: 2 });
  });
});
