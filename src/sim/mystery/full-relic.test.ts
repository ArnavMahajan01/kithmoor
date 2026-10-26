import { expect, it } from "vitest";
import { ALL_NPCS, BRAM, CASS, JORY, LUNE, MARA, PIP, TOM, WREN } from "@content/npcs";
import { ALL_LOCATIONS, ALL_LOCATION_EDGES, CHAPEL } from "@content/locations";
import { ALL_OBJECTS, ALL_PLACEMENTS, CHAPEL_KEY, RELIQUARY } from "@content/objects";
import { ALL_USE_RULES } from "@content/use-rules";
import {
  STOLEN_RELIC,
  STOLEN_RELIC_FULL,
  GHOST_AT_WELL,
  KEY_ON_MARAS_BELT,
  LANTERN_AT_MIDNIGHT,
  LOCK_SCRATCHES,
  LUNE_REFUSED_RELIC,
  MARA_ARGUED_AGENT,
  MARA_BOUGHT_DRAUGHT,
  RIVER_SMUGGLERS,
} from "@content/mysteries/stolen-relic";
import { good, holding, placeActor } from "../actions/test-support";
import { execUse } from "../actions/use";
import { recordObservations } from "../memory/observe";
import { buildNames } from "../perception-text";
import { checkInvariants } from "../invariants";
import { createWorld } from "../world";
import { applyMysterySeed, seedProblems } from "./apply";
import { checkSolvable } from "./solvable";
import { MysterySeedSchema } from "./types";

const fresh = () =>
  createWorld({
    seed: 42,
    locations: ALL_LOCATIONS,
    edges: ALL_LOCATION_EDGES,
    npcs: ALL_NPCS,
    objects: ALL_OBJECTS,
    placements: ALL_PLACEMENTS,
    useRules: ALL_USE_RULES,
  });
it("validates and applies the larger seed with the original culprit, required clues and discoverable routes", () => {
  expect(MysterySeedSchema.safeParse(STOLEN_RELIC_FULL).success).toBe(true);
  expect(STOLEN_RELIC_FULL.facts.slice(0, STOLEN_RELIC.facts.length)).toEqual(STOLEN_RELIC.facts);
  expect(STOLEN_RELIC_FULL.solution).toEqual(STOLEN_RELIC.solution);
  expect(STOLEN_RELIC_FULL.solution.culprit).toBe(MARA);
  expect(checkSolvable(STOLEN_RELIC_FULL)).toEqual([]);
  expect(seedProblems(fresh(), STOLEN_RELIC_FULL)).toEqual([]);
  expect(checkInvariants(applyMysterySeed(fresh(), STOLEN_RELIC_FULL))).toEqual([]);
  // Removing either original witness leaves another route for the lantern and argument.
  for (const actor of [TOM, JORY])
    expect(
      checkSolvable({
        ...STOLEN_RELIC_FULL,
        initialKnowledge: STOLEN_RELIC_FULL.initialKnowledge.filter((k) => k.actor !== actor),
      }),
    ).toEqual([]);
});
it("keeps private witnesses, mistaken beliefs and guarded information separate from player knowledge", () => {
  const world = applyMysterySeed(fresh(), STOLEN_RELIC_FULL);
  for (const [actor, fact] of [
    [PIP, LANTERN_AT_MIDNIGHT],
    [PIP, GHOST_AT_WELL],
    [BRAM, LOCK_SCRATCHES],
    [JORY, MARA_ARGUED_AGENT],
    [WREN, MARA_BOUGHT_DRAUGHT],
    [LUNE, LUNE_REFUSED_RELIC],
    [CASS, RIVER_SMUGGLERS],
  ] as const)
    expect(world.knowledge[actor]?.[fact]?.believed).toBe(true);
  expect(world.facts[GHOST_AT_WELL]?.truth).toBe(false);
  expect(world.facts[RIVER_SMUGGLERS]?.truth).toBe(false);
  expect(world.secrets[LUNE]?.[LUNE_REFUSED_RELIC]).toBe("guarded");
  expect(Object.keys(world.knowledge.player ?? {})).toEqual([]);
  expect(Object.keys(world.knowledge[CASS] ?? {})).toEqual([RIVER_SMUGGLERS]);
  expect(world.knowledge[BRAM]?.[KEY_ON_MARAS_BELT]).toBeDefined();
});

it("teaches the lock scratches to a witness of the key being used on the reliquary", () => {
  let world = applyMysterySeed(fresh(), STOLEN_RELIC_FULL);
  world = holding(placeActor(placeActor(world, MARA, CHAPEL), TOM, CHAPEL), MARA, CHAPEL_KEY);
  world = good(execUse(world, MARA, CHAPEL_KEY, RELIQUARY)).world;
  world = recordObservations(world, buildNames(world, ALL_NPCS));
  expect(world.knowledge[TOM]?.[LOCK_SCRATCHES]?.source).toBe("witnessed");
});
