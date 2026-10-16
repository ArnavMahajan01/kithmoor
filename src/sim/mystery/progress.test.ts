import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { KEY_ON_MARAS_BELT, LANTERN_AT_MIDNIGHT } from "@content/mysteries/stolen-relic";
import { PLAYER } from "../actors";
import { learn } from "../knowledge/knowledge";
import { tick } from "../scheduler";
import { starterWorld } from "../test-world";
import { mysteryProgress, recordProgress } from "./progress";
import { at, relicWorld } from "./test-support";

describe("mystery progress (spec 178)", () => {
  it("is the required facts the player holds, out of all of them", () => {
    expect(mysteryProgress(relicWorld())).toEqual({ known: 0, total: 4, fraction: 0 });
    const one = learn(relicWorld(), PLAYER, LANTERN_AT_MIDNIGHT, npcId("npc:tom"));
    expect(mysteryProgress(one)).toEqual({ known: 1, total: 4, fraction: 0.25 });
  });

  it("doesn't count facts the solution doesn't need", () => {
    expect(
      mysteryProgress(
        learn(relicWorld(), PLAYER, "fact:tom-owes-miller" as never, npcId("npc:tom")),
      ).known,
    ).toBe(0);
  });

  it("is zero without a mystery", () => {
    expect(mysteryProgress(starterWorld())).toEqual({ known: 0, total: 0, fraction: 0 });
  });

  it("is recorded once a day by the tick, today's entry kept up to date", () => {
    let world = tick(relicWorld(), 30);
    expect(world.mystery?.progress).toEqual([{ day: 1, known: 0, total: 4 }]);
    world = tick(learn(world, PLAYER, KEY_ON_MARAS_BELT, npcId("npc:elda")), 30);
    expect(world.mystery?.progress).toEqual([{ day: 1, known: 1, total: 4 }]);
    world = tick(at(world, 2, 6 * 60), 1);
    expect(world.mystery?.progress).toEqual([
      { day: 1, known: 1, total: 4 },
      { day: 2, known: 1, total: 4 },
    ]);
  });

  it("leaves a world without a mystery alone", () => {
    const world = starterWorld();
    expect(recordProgress(world)).toBe(world);
  });
});
