import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { checkInvariants } from "./invariants";
import {
  GOAL_MAX_CHARS,
  mergeGoals,
  OPINION_MAX_CHARS,
  pinGoals,
  setGoals,
  setOpinionOfPlayer,
} from "./goals";
import { GOALS_MAX } from "./npc-profile";
import { starterWorld } from "./test-world";

const mara = npcId("npc:mara");
const goalsOf = (world: ReturnType<typeof starterWorld>) => world.npcs[mara]?.goals;

describe("mergeGoals", () => {
  it("puts pinned goals first, drops blanks and repeats, cuts long ones, and keeps at most five", () => {
    expect(
      mergeGoals(
        ["Keep the relic safe"],
        ["  keep the relic SAFE ", "", "Bake", "Sweep", "Pray", "Rest", "Sing"],
      ),
    ).toEqual(["Keep the relic safe", "Bake", "Sweep", "Pray", "Rest"]);
    expect(mergeGoals([], ["x".repeat(200)])[0]).toHaveLength(GOAL_MAX_CHARS);
  });
});

describe("setGoals and pinGoals", () => {
  it("replaces the goals", () => {
    const world = setGoals(starterWorld(), mara, ["Find out who is asking about the keys"]);
    expect(goalsOf(world)).toEqual(["Find out who is asking about the keys"]);
  });

  it("pinned goals survive when reflection replaces the goals", () => {
    let world = pinGoals(starterWorld(), mara, [
      "Keep the relic safe until you decide what's right",
    ]);
    expect(goalsOf(world)?.[0]).toBe("Keep the relic safe until you decide what's right");
    world = setGoals(world, mara, ["Sweep the chapel", "Avoid Elda"]);
    expect(goalsOf(world)).toEqual([
      "Keep the relic safe until you decide what's right",
      "Sweep the chapel",
      "Avoid Elda",
    ]);
    world = setGoals(world, mara, []);
    expect(goalsOf(world)).toEqual(["Keep the relic safe until you decide what's right"]);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("refuses more pins than goals fit, and unknown villagers", () => {
    expect(() =>
      pinGoals(
        starterWorld(),
        mara,
        Array.from({ length: GOALS_MAX + 1 }, (_, i) => `g${i}`),
      ),
    ).toThrow(RangeError);
    expect(() => setGoals(starterWorld(), npcId("npc:nobody"), [])).toThrow(/Unknown villager/);
  });

  it("the checker catches a pinned goal missing from the goals", () => {
    const world = pinGoals(starterWorld(), mara, ["Keep the relic safe"]);
    const npc = world.npcs[mara];
    if (!npc) throw new Error("setup");
    const broken = { ...world, npcs: { ...world.npcs, [mara]: { ...npc, goals: [] } } };
    expect(checkInvariants(broken).join("\n")).toMatch(/pinned goal "Keep the relic safe" missing/);
  });
});

describe("setOpinionOfPlayer", () => {
  it("sets a trimmed, cut line and ignores a blank one", () => {
    let world = setOpinionOfPlayer(starterWorld(), mara, "  Polite, but asks too much.  ");
    expect(world.npcs[mara]?.opinionOfPlayer).toBe("Polite, but asks too much.");
    world = setOpinionOfPlayer(world, mara, "   ");
    expect(world.npcs[mara]?.opinionOfPlayer).toBe("Polite, but asks too much.");
    expect(
      setOpinionOfPlayer(world, mara, "y".repeat(500)).npcs[mara]?.opinionOfPlayer,
    ).toHaveLength(OPINION_MAX_CHARS);
  });
});
