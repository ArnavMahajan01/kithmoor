import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { MYSTERIES } from "@content/mysteries";
import {
  KEY_ON_MARAS_BELT,
  LANTERN_AT_MIDNIGHT,
  MARA_TOOK_RELIC,
  STOLEN_RELIC,
} from "@content/mysteries/stolen-relic";
import { checkInvariants } from "../invariants";
import { perceive } from "../perception";
import { starterWorld } from "../test-world";
import { applyMysterySeed } from "./apply";
import { checkSolvable } from "./solvable";
import { relicWorld } from "./test-support";
import { MysterySeedSchema } from "./types";

const RELIC = objectId("obj:relic");
const WELL = locationId("loc:well");
const TOM = npcId("npc:tom");

describe("the stolen relic seed (spec 174)", () => {
  it("validates and is listed", () => {
    expect(MysterySeedSchema.safeParse(STOLEN_RELIC).success).toBe(true);
    expect(MYSTERIES["stolen-relic"]).toBe(STOLEN_RELIC);
  });

  it("marks 4 to 6 facts as clues, and names Mara with four required facts", () => {
    const clues = STOLEN_RELIC.facts.filter((fact) => fact.clue);
    expect(clues.length).toBeGreaterThanOrEqual(4);
    expect(clues.length).toBeLessThanOrEqual(6);
    expect(STOLEN_RELIC.solution.culprit).toBe("npc:mara");
    expect(STOLEN_RELIC.solution.requiredFactIds).toHaveLength(4);
  });

  it("applies to the starter village, which then passes every invariant", () => {
    expect(checkInvariants(relicWorld())).toEqual([]);
  });

  it("hides the relic under the well: there, but nobody notices it", () => {
    const world = relicWorld();
    expect(world.placements[RELIC]).toEqual({ at: WELL });
    expect(world.objects[RELIC]?.properties.hidden).toBe(true);
    const atWell = {
      ...world,
      npcs: { ...world.npcs, [TOM]: { ...world.npcs[TOM]!, location: WELL } },
    };
    expect(perceive(atWell, TOM).objectsHere).not.toContain(RELIC);
  });

  it("keeps the chapel key on Mara's belt", () => {
    expect(relicWorld().placements[objectId("obj:chapel-key")]).toEqual({ heldBy: "npc:mara" });
  });

  it("makes Mara's deed a secret she will lie about, and a denial of it a lie", () => {
    const world = relicWorld();
    expect(world.secrets[npcId("npc:mara")]?.[MARA_TOOK_RELIC]).toBe("will_lie");
    expect(world.facts["fact:mara-never-touched" as never]?.contradicts).toEqual([MARA_TOOK_RELIC]);
  });

  it("gives Tom the lantern but not who held it, and everyone the key", () => {
    const world = relicWorld();
    expect(world.knowledge[TOM]?.[LANTERN_AT_MIDNIGHT]).toBeDefined();
    expect(world.knowledge[TOM]?.[MARA_TOOK_RELIC]).toBeUndefined();
    for (const id of [npcId("npc:mara"), TOM, npcId("npc:elda")]) {
      expect(world.knowledge[id]?.[KEY_ON_MARAS_BELT]).toBeDefined();
    }
  });
});

describe("checkSolvable (spec 176)", () => {
  it("passes for the stolen relic", () => {
    expect(checkSolvable(STOLEN_RELIC)).toEqual([]);
  });

  it("fails when Tom's knowledge is taken away: nobody else saw the lantern", () => {
    const withoutTom = {
      ...STOLEN_RELIC,
      initialKnowledge: STOLEN_RELIC.initialKnowledge.filter((entry) => entry.actor !== TOM),
    };
    expect(checkSolvable(withoutTom)).toEqual([expect.stringContaining(LANTERN_AT_MIDNIGHT)]);
    expect(() => applyMysterySeed(starterWorld(), withoutTom)).toThrow(/can't reach the player/);
  });

  it("counts a fact shown by an event, or taught by the timeline, as reachable", () => {
    const seed = {
      ...STOLEN_RELIC,
      initialKnowledge: STOLEN_RELIC.initialKnowledge.filter((entry) => entry.actor !== TOM),
      timeline: [
        ...STOLEN_RELIC.timeline,
        {
          id: "x",
          at: { day: 2, minute: 0 },
          kind: "arrive" as const,
          locationId: WELL,
          text: "A light.",
          teaches: [LANTERN_AT_MIDNIGHT],
        },
      ],
    };
    expect(checkSolvable(seed)).toEqual([]);
  });

  it("doesn't count what the player starts with", () => {
    const seed = {
      ...STOLEN_RELIC,
      initialKnowledge: [
        ...STOLEN_RELIC.initialKnowledge.filter((entry) => entry.actor !== TOM),
        { actor: "player" as const, factId: LANTERN_AT_MIDNIGHT },
      ],
    };
    expect(checkSolvable(seed)).toHaveLength(1);
  });
});
