import { describe, expect, it } from "vitest";
import { factId, locationId, npcId, objectId } from "@shared/ids";
import { checkInvariants } from "../invariants";
import { knownFact } from "../knowledge/knowledge";
import { starterWorld } from "../test-world";
import { applyMysterySeed } from "./apply";
import { tinySeed } from "./test-support";

const TOM = npcId("npc:tom");
const MARA = npcId("npc:mara");
const CLUE = factId("fact:tiny-clue");

describe("applyMysterySeed (spec 173)", () => {
  const seeded = applyMysterySeed(
    starterWorld(),
    tinySeed({
      secrets: [{ npc: TOM, factId: CLUE, secrecy: "guarded" }],
      properties: [{ objectId: objectId("obj:rope"), property: "hidden", value: true }],
      pinnedGoals: { [MARA]: ["Keep a secret"] },
      personaNotes: { [MARA]: "Something weighs on you." },
    }),
  );

  it("adds the facts, secrets and starting knowledge (source seed, believed)", () => {
    expect(seeded.facts[CLUE]?.statement).toBe("Tom saw something.");
    expect(seeded.secrets[TOM]?.[CLUE]).toBe("guarded");
    expect(knownFact(seeded, TOM, CLUE)).toMatchObject({ source: "seed", believed: true });
  });

  it("moves objects, sets their properties, and pins goals", () => {
    expect(seeded.placements[objectId("obj:rope")]).toEqual({ at: locationId("loc:well") });
    expect(seeded.objects[objectId("obj:rope")]?.properties.hidden).toBe(true);
    expect(seeded.npcs[MARA]?.pinnedGoals).toEqual(["Keep a secret"]);
    expect(seeded.npcs[MARA]?.goals[0]).toBe("Keep a secret");
  });

  it("starts the mystery with nothing happened yet", () => {
    expect(seeded.mystery).toMatchObject({
      seedId: "tiny",
      timelineDone: [],
      nudgeLog: [],
      directorPins: [],
      progress: [],
      personaNotes: { [MARA]: "Something weighs on you." },
    });
    expect(seeded.outcome).toBeNull();
  });

  it("passes the invariant checker", () => {
    expect(checkInvariants(seeded)).toEqual([]);
  });

  it("emits no events: this is how the world starts", () => {
    expect(seeded.events).toEqual([]);
  });

  it("refuses a second mystery, an invalid seed, and one naming things the world doesn't have", () => {
    expect(() => applyMysterySeed(seeded, tinySeed())).toThrow(/already applied/);
    expect(() => applyMysterySeed(starterWorld(), { ...tinySeed(), title: "" })).toThrow();
    expect(() =>
      applyMysterySeed(starterWorld(), tinySeed({ pinnedGoals: { [npcId("npc:nobody")]: ["x"] } })),
    ).toThrow(/unknown villager npc:nobody/);
    expect(() =>
      applyMysterySeed(
        starterWorld(),
        tinySeed({ placements: { [objectId("obj:ghost")]: { at: locationId("loc:well") } } }),
      ),
    ).toThrow(/unknown object obj:ghost/);
  });

  it("does not change the world it was given", () => {
    const world = starterWorld();
    const copy = structuredClone(world);
    applyMysterySeed(world, tinySeed());
    expect(world).toEqual(copy);
  });
});
