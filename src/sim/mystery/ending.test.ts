import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import {
  KEY_ON_MARAS_BELT,
  LANTERN_AT_MIDNIGHT,
  MARA_ARGUED_AGENT,
  MARA_NEVER_TOUCHED,
  MARA_TOOK_RELIC,
  RELIC_UNDER_WELL,
} from "@content/mysteries/stolen-relic";
import { PLAYER } from "../actors";
import { placeActor } from "../actions/test-support";
import { applyClaims } from "../knowledge/claims";
import { learn } from "../knowledge/knowledge";
import { speak } from "../knowledge/test-support";
import { buildNames } from "../perception-text";
import { applyPlayerCommand } from "../player/commands";
import { dueThinkers } from "../scheduler";
import { starterWorld } from "../test-world";
import { abandonMystery, endingSummary } from "./ending";
import { relicWorld } from "./test-support";

const MARA = npcId("npc:mara");
const CHAPEL = locationId("loc:chapel");
const names = buildNames(starterWorld(), STARTER_NPCS);

/** Mara lies to the player at the chapel; the player then learns everything, so the lie comes out; then solves it. */
function solvedRun() {
  let world = placeActor(placeActor(relicWorld(), MARA, CHAPEL), PLAYER, CHAPEL);
  const denial = speak(world, MARA, "I never touched the relic.");
  world = applyClaims(denial.world, denial.said, [
    { factId: MARA_NEVER_TOUCHED, statement: "Mara never touched the relic." },
  ]);
  for (const fact of [
    LANTERN_AT_MIDNIGHT,
    MARA_ARGUED_AGENT,
    KEY_ON_MARAS_BELT,
    RELIC_UNDER_WELL,
    MARA_TOOK_RELIC,
  ]) {
    world = learn(world, PLAYER, fact, "witnessed");
  }
  return applyPlayerCommand(world, { type: "accuse", npc: MARA, factIds: [RELIC_UNDER_WELL] })
    .world;
}

describe("the ending (spec 183)", () => {
  it("summarises a solved run from the world", () => {
    expect(endingSummary(solvedRun(), names)).toMatchSnapshot();
  });

  it("summarises an abandoned run", () => {
    const world = abandonMystery(learn(relicWorld(), PLAYER, KEY_ON_MARAS_BELT, npcId("npc:elda")));
    expect(world.outcome).toBe("abandoned");
    expect(endingSummary(world, names)).toMatchSnapshot();
  });

  it("doesn't abandon a run that is over, or one with no mystery", () => {
    expect(abandonMystery(solvedRun()).outcome).toBe("solved");
    expect(abandonMystery(starterWorld()).outcome).toBeNull();
    expect(endingSummary(starterWorld(), names)).toBe("");
  });

  it("stops anyone thinking once there is an outcome", () => {
    expect(dueThinkers(relicWorld()).length).toBeGreaterThan(0);
    expect(dueThinkers(solvedRun())).toEqual([]);
    expect(dueThinkers(abandonMystery(relicWorld()))).toEqual([]);
  });
});
