import { describe, expect, it } from "vitest";
import { FARM } from "@content/locations";
import { BREAD, RELIC, RELIQUARY, ROPE } from "@content/objects";
import { eventId } from "@shared/ids";
import { PLAYER, type ActorId } from "../actors";
import type { WorldEvent } from "../events";
import { starterWorld } from "../test-world";
import { eventSubjects, heuristicImportance, IMPORTANCE_HEURISTIC } from "./importance";
import { elda, mara, tom } from "./test-support";

const world = starterWorld();
const base = { id: eventId("evt:1"), time: world.time, locationId: FARM };
const score = (event: WorldEvent, witness = tom) => heuristicImportance(event, witness, world);

const pickUp = (actorId: ActorId, objectId = ROPE): WorldEvent => ({
  ...base,
  type: "picked_up",
  actorId,
  objectId,
  from: { at: FARM },
});

describe("heuristicImportance", () => {
  it("is 2 for an ordinary event", () => {
    expect(IMPORTANCE_HEURISTIC.base).toBe(2);
    expect(score(pickUp(mara))).toBe(2);
  });

  it("adds 3 when the player is involved, as actor or as the one spoken to or given to", () => {
    expect(score(pickUp(PLAYER))).toBe(5);
    expect(score({ ...base, type: "said", actorId: mara, text: "Hello", toId: PLAYER })).toBe(5);
  });

  it("adds 3 when a mystery object is involved, held or as a container", () => {
    expect(score(pickUp(mara, RELIC))).toBe(5);
    expect(
      score({
        ...base,
        type: "picked_up",
        actorId: mara,
        objectId: ROPE,
        from: { inside: RELIQUARY },
      }),
    ).toBe(5);
  });

  it("adds 2 when spoken to directly, not when speech is for everyone or someone else", () => {
    const said = { ...base, type: "said" as const, actorId: mara, text: "Morning" };
    expect(score({ ...said, toId: tom })).toBe(4);
    expect(score({ ...said, toId: null })).toBe(2);
    expect(score({ ...said, toId: elda })).toBe(2);
  });

  it("adds 2 for a gift the witness gave or got, not for one between others", () => {
    const gave = { ...base, type: "gave" as const, objectId: BREAD };
    expect(score({ ...gave, actorId: mara, recipientId: tom })).toBe(4);
    expect(score({ ...gave, actorId: tom, recipientId: mara })).toBe(4);
    expect(score({ ...gave, actorId: mara, recipientId: elda })).toBe(2);
  });

  it("adds 1 for a refusal", () => {
    expect(
      score({
        ...base,
        type: "action_rejected",
        actorId: tom,
        action: "use",
        reason: "Nothing happens.",
      }),
    ).toBe(3);
  });

  it("adds the rules together and stays within 1–10", () => {
    // Player gives the witness the relic while speaking: 2 + 3 (player) + 3 (mystery) + 2 (gift) = 10.
    expect(
      score({ ...base, type: "gave", actorId: PLAYER, objectId: RELIC, recipientId: tom }),
    ).toBe(10);
  });
});

describe("eventSubjects", () => {
  it("lists the actor and every actor or object the event names, sorted, once each", () => {
    expect(
      eventSubjects({ ...base, type: "gave", actorId: tom, objectId: BREAD, recipientId: mara }),
    ).toEqual(["npc:mara", "npc:tom", "obj:bread"]);
    expect(
      eventSubjects({
        ...base,
        type: "used",
        actorId: tom,
        objectId: ROPE,
        targetId: tom,
        result: "ok",
      }),
    ).toEqual(["npc:tom", "obj:rope"]);
    expect(
      eventSubjects({ ...base, type: "waited", actorId: tom, minutes: 5, activity: "fishing" }),
    ).toEqual(["npc:tom"]);
  });
});
