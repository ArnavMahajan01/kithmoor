import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import {
  KEY_ON_MARAS_BELT,
  LANTERN_AT_MIDNIGHT,
  MARA_ARGUED_AGENT,
  RELIC_UNDER_WELL,
} from "@content/mysteries/stolen-relic";
import { PLAYER } from "../actors";
import { placeActor } from "../actions/test-support";
import { pickGossip } from "../conversation/gossip";
import { learn } from "../knowledge/knowledge";
import { recordObservations } from "../memory/observe";
import { memoriesOf } from "../memory/store";
import { buildNames } from "../perception-text";
import { applyPlayerCommand } from "../player/commands";
import { relationshipOf } from "../relationships";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { judgeAccusation, missingEvidence } from "./accusation";
import { relicWorld } from "./test-support";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const SQUARE = locationId("loc:square");
const names = buildNames(starterWorld(), STARTER_NPCS);
const REQUIRED = [LANTERN_AT_MIDNIGHT, MARA_ARGUED_AGENT, KEY_ON_MARAS_BELT, RELIC_UNDER_WELL];

/** The relic world with the player holding these facts, everyone on the square. */
function knowing(facts = REQUIRED): WorldState {
  let world = relicWorld();
  for (const id of [MARA, TOM, ELDA]) world = placeActor(world, id, SQUARE);
  for (const fact of facts) world = learn(world, PLAYER, fact, "witnessed");
  return world;
}
const accuse = (world: WorldState, npc = MARA) =>
  applyPlayerCommand(world, { type: "accuse", npc, factIds: [RELIC_UNDER_WELL] });

describe("the accusation (spec 181)", () => {
  it("is solved with the right person and every required fact held, and the run ends", () => {
    expect(judgeAccusation(knowing(), MARA)).toBe("solved");
    const { world, events, rejection } = accuse(knowing());
    expect(rejection).toBeNull();
    expect(events[0]).toMatchObject({
      type: "accused",
      npcId: MARA,
      result: "solved",
      factIds: [RELIC_UNDER_WELL],
    });
    expect(world.outcome).toBe("solved");
  });

  it("is suspected with the right person but missing evidence, and the game goes on", () => {
    const partial = knowing([LANTERN_AT_MIDNIGHT]);
    expect(judgeAccusation(partial, MARA)).toBe("suspected");
    expect(missingEvidence(partial)).toEqual([
      MARA_ARGUED_AGENT,
      KEY_ON_MARAS_BELT,
      RELIC_UNDER_WELL,
    ]);
    const { world } = accuse(partial);
    expect(world.outcome).toBeNull();
    expect(accuse(world).rejection).toBeNull();
  });

  it("is wrong with anyone else, however much the player knows, and the run ends", () => {
    const { world, events } = accuse(knowing(), TOM);
    expect(events[0]).toMatchObject({ result: "wrong" });
    expect(world.outcome).toBe("wrong");
  });

  it("can't be made again once the run is over", () => {
    const { world } = accuse(knowing(), TOM);
    const again = accuse(world, MARA);
    expect(again.rejection?.code).toBe("settled");
    expect(again.world.outcome).toBe("wrong");
  });

  it("is only recorded when there is no mystery", () => {
    const { world, events } = applyPlayerCommand(starterWorld(), {
      type: "accuse",
      npc: MARA,
      factIds: [],
    });
    expect(events[0]).not.toHaveProperty("result");
    expect(world.outcome).toBeNull();
  });
});

describe("the village hears about it (spec 182)", () => {
  it("everyone there remembers it at importance 9", () => {
    const world = recordObservations(accuse(knowing([LANTERN_AT_MIDNIGHT]), TOM).world, names);
    for (const id of [MARA, TOM, ELDA]) {
      const memory = memoriesOf(world, id).find((m) => m.text.includes("accused"));
      expect(memory?.importance, id).toBe(9);
    }
  });

  it("nobody elsewhere does", () => {
    const away = placeActor(knowing(), ELDA, locationId("loc:tavern"));
    const world = recordObservations(accuse(away).world, names);
    expect(memoriesOf(world, ELDA).some((m) => m.text.includes("accused"))).toBe(false);
  });

  it("becomes something to talk about", () => {
    const world = recordObservations(accuse(knowing([LANTERN_AT_MIDNIGHT])).world, names);
    expect(pickGossip(world, ELDA, [TOM])[0]).toBe("The newcomer accused Mara.");
  });

  it("a wrong accusation costs the player 4 of the accused's trust; a right one doesn't", () => {
    const before = relationshipOf(knowing(), TOM, PLAYER).trust;
    expect(relationshipOf(accuse(knowing(), TOM).world, TOM, PLAYER).trust).toBe(before - 4);
    const maraBefore = relationshipOf(knowing(), MARA, PLAYER).trust;
    expect(relationshipOf(accuse(knowing([LANTERN_AT_MIDNIGHT])).world, MARA, PLAYER).trust).toBe(
      maraBefore,
    );
  });
});
