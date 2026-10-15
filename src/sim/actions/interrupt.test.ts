import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { dueThinkers, tick } from "../scheduler";
import { starterWorld } from "../test-world";
import { applyInterruptions, interruptVillager, shouldInterrupt } from "./interrupt";
import { execMoveTo } from "./move-to";
import { performAction } from "./executor";
import { setPlan } from "./plan-state";
import { execSay } from "./say";
import { good, holding, placeActor, withNpc } from "./test-support";
import { execWait } from "./wait";
import type { WorldEvent } from "../events";
import type { Action } from "./types";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");
const square = locationId("loc:square");
const key = objectId("obj:chapel-key");
const at = (minute: number) => ({ day: 1, minute });

/** Mara and Tom together at the chapel; Elda at home. */
const together = placeActor(placeActor(starterWorld(), mara, chapel), tom, chapel);
const say = (text: string): Action => ({ type: "say", text });

/** An event of each interesting kind, built by hand so the rules can be tested on their own. */
const base = { id: "evt:1" as WorldEvent["id"], time: at(360) };
const said = (
  actorId: WorldEvent["actorId"],
  locationId: WorldEvent["locationId"],
  toId: WorldEvent["actorId"] | null,
): WorldEvent => ({
  ...base,
  type: "said",
  actorId,
  locationId,
  text: "Hello.",
  toId,
});

describe("shouldInterrupt", () => {
  it("is true when someone speaks to the villager directly, where they are", () => {
    expect(shouldInterrupt(together, tom, [said(mara, chapel, tom)])).toBe(true);
  });

  it("is false for speech to everyone, to someone else, from the villager themselves, or from another place", () => {
    expect(shouldInterrupt(together, tom, [said(mara, chapel, null)])).toBe(false);
    expect(shouldInterrupt(together, tom, [said(mara, chapel, elda)])).toBe(false);
    expect(shouldInterrupt(together, tom, [said(tom, chapel, tom)])).toBe(false);
    expect(shouldInterrupt(together, tom, [said(mara, square, tom)])).toBe(false);
  });

  it("is true when someone hands the villager something, and false for a gift to someone else", () => {
    const gave = (recipientId: WorldEvent["actorId"]): WorldEvent => ({
      ...base,
      type: "gave",
      actorId: mara,
      locationId: chapel,
      objectId: key,
      recipientId,
    });
    expect(shouldInterrupt(together, tom, [gave(tom)])).toBe(true);
    expect(shouldInterrupt(together, tom, [gave(elda)])).toBe(false);
  });

  it("is true when someone on the watch list arrives where the villager is, and only then", () => {
    const watching = withNpc(together, tom, { watchFor: [elda] });
    const arrived = (
      actorId: WorldEvent["actorId"],
      where: WorldEvent["locationId"],
    ): WorldEvent => ({
      ...base,
      type: "arrived",
      actorId,
      locationId: where,
      from: square,
    });
    expect(shouldInterrupt(watching, tom, [arrived(elda, chapel)])).toBe(true);
    expect(shouldInterrupt(watching, tom, [arrived(mara, chapel)])).toBe(false);
    expect(shouldInterrupt(watching, tom, [arrived(elda, square)])).toBe(false);
    expect(shouldInterrupt(together, tom, [arrived(elda, chapel)])).toBe(false);
  });

  it("is false for other kinds of event, and for no events", () => {
    const waited: WorldEvent = {
      ...base,
      type: "waited",
      actorId: mara,
      locationId: chapel,
      minutes: 5,
      activity: "x",
    };
    expect(shouldInterrupt(together, tom, [waited])).toBe(false);
    expect(shouldInterrupt(together, tom, [])).toBe(false);
  });

  it("is true if any one of several events qualifies", () => {
    expect(
      shouldInterrupt(together, tom, [said(mara, chapel, null), said(mara, chapel, tom)]),
    ).toBe(true);
  });

  it("throws for an unknown villager", () => {
    expect(() => shouldInterrupt(together, npcId("npc:nobody"), [])).toThrow(RangeError);
  });
});

describe("interruptVillager", () => {
  const plan = [say("one"), say("two")];

  it("clears the plan and makes the villager due to think straight away", () => {
    const planned = setPlan(together, tom, plan);
    const after = interruptVillager(planned, tom);
    expect(after.npcs[tom]?.plan).toEqual([]);
    expect(after.npcs[tom]?.nextThinkAt).toEqual(at(360));
    expect(dueThinkers(after)).toContain(tom);
  });

  it("cuts a wait short so the villager can think now", () => {
    const waiting = good(execWait(together, tom, 120, "fishing")).world;
    expect(dueThinkers(waiting)).not.toContain(tom);
    const after = interruptVillager(waiting, tom);
    expect(after.npcs[tom]).toMatchObject({ busyUntil: null, activity: "idle" });
    expect(dueThinkers(after)).toContain(tom);
  });

  it("does not stop a walk: they keep walking and think when they arrive", () => {
    const walking = good(execMoveTo(together, tom, square)).world;
    const after = interruptVillager(setPlan(walking, tom, plan), tom);
    expect(after.npcs[tom]?.pending).toMatchObject({ type: "move_to" });
    expect(after.npcs[tom]?.plan).toEqual([]);
    expect(dueThinkers(after)).not.toContain(tom);
    expect(dueThinkers(tick(after, 20))).toContain(tom);
  });
});

describe("being spoken to interrupts a long wait", () => {
  it("through performAction: Mara speaks to Tom, who was waiting two hours", () => {
    const waiting = good(execWait(together, tom, 120, "fishing")).world;
    expect(waiting.npcs[tom]?.busyUntil).toEqual(at(480));
    const spoken = performAction(waiting, mara, { type: "say", text: "Tom, wake up.", to: tom });
    expect(spoken.rejection).toBeNull();
    expect(spoken.world.npcs[tom]).toMatchObject({ busyUntil: null, activity: "idle" });
    // Being spoken to while free starts a conversation (spec 156): its turns speak for Tom, so he doesn't think.
    expect(spoken.world.npcs[tom]?.inConversation).not.toBeNull();
    expect(dueThinkers(spoken.world)).not.toContain(tom);
  });

  it("with no conversation (the pair talked recently), Tom is due to think straight away", () => {
    const waiting = good(execWait(together, tom, 120, "fishing")).world;
    const recent = { ...waiting, conversationCooldowns: { "npc:mara|npc:tom": waiting.time } };
    const spoken = performAction(recent, mara, { type: "say", text: "Tom, wake up.", to: tom });
    expect(spoken.world.npcs[tom]).toMatchObject({ busyUntil: null, inConversation: null });
    expect(dueThinkers(spoken.world)).toContain(tom);
  });

  it("leaves a villager alone who is merely in the room when it's said to everyone", () => {
    const waiting = good(execWait(together, tom, 120, "fishing")).world;
    const spoken = performAction(waiting, mara, { type: "say", text: "Good morning, all." });
    expect(spoken.world.npcs[tom]?.busyUntil).toEqual(at(480));
  });

  it("also clears the plan of the villager spoken to", () => {
    const planned = setPlan(together, tom, [say("never said")]);
    const spoken = performAction(planned, mara, { type: "say", text: "Tom?", to: tom });
    expect(spoken.world.npcs[tom]?.plan).toEqual([]);
  });

  it("does not interrupt anyone for a plain execSay, which is not the executor", () => {
    const waiting = good(execWait(together, tom, 120, "fishing")).world;
    const spoken = good(execSay(waiting, mara, "Tom?", tom)).world;
    expect(spoken.npcs[tom]?.busyUntil).toEqual(at(480));
  });
});

describe("being handed something interrupts", () => {
  it("clears the plan and cuts a wait short", () => {
    const world = good(execWait(holding(together, mara, key), tom, 120, "fishing")).world;
    const gift = performAction(setPlan(world, tom, [say("x")]), mara, {
      type: "give",
      objectId: key,
      to: tom,
    });
    expect(gift.world.npcs[tom]).toMatchObject({ plan: [], busyUntil: null });
  });
});

describe("a watched arrival, through the tick", () => {
  // Tom waits at the square with a plan queued, watching for Mara. Mara walks there from the chapel (8 minutes).
  const setUp = (watchFor: (typeof mara)[]) => {
    const atSquare = withNpc(placeActor(together, tom, square), tom, { watchFor });
    const waiting = good(execWait(atSquare, tom, 120, "fishing")).world;
    const planned = setPlan(waiting, tom, [say("never said")]);
    return good(execMoveTo(planned, mara, square)).world;
  };

  it("interrupts the watcher the moment the watched person arrives where they are", () => {
    const walking = setUp([mara]);
    const before = tick(walking, 7);
    expect(before.npcs[tom]).toMatchObject({ activity: "fishing" });
    expect(before.npcs[tom]?.plan).toHaveLength(1);

    const after = tick(before, 1);
    expect(after.events.at(-1)).toMatchObject({
      type: "arrived",
      actorId: mara,
      locationId: square,
    });
    expect(after.npcs[tom]).toMatchObject({ plan: [], busyUntil: null, activity: "idle" });
    expect(dueThinkers(after)).toContain(tom);
  });

  it("does not interrupt a villager who isn't watching for that person", () => {
    const after = tick(setUp([]), 8);
    expect(after.npcs[tom]).toMatchObject({ activity: "fishing" });
    expect(after.npcs[tom]?.plan).toHaveLength(1);
  });
});

describe("applyInterruptions", () => {
  it("does nothing, and returns the same world, when there are no events", () => {
    expect(applyInterruptions(together, [])).toBe(together);
  });

  it("interrupts only the villagers the events call for", () => {
    const waiting = good(
      execWait(good(execWait(together, tom, 120, "fishing")).world, elda, 120, "baking"),
    ).world;
    const after = applyInterruptions(waiting, [said(mara, chapel, tom)]);
    expect(after.npcs[tom]?.busyUntil).toBeNull();
    expect(after.npcs[elda]?.busyUntil).not.toBeNull();
  });
});
