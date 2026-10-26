import { expect, it } from "vitest";
import { ALL_NPCS, LUNE, BRAM } from "@content/npcs";
import { ALL_LOCATIONS, ALL_LOCATION_EDGES, MARKET_STALL } from "@content/locations";
import { ALL_OBJECTS, ALL_PLACEMENTS } from "@content/objects";
import { STOLEN_RELIC_FULL } from "@content/mysteries/stolen-relic";
import { perceive } from "../perception";
import { actorsAt, getActor, PLAYER } from "../actors";
import { placeActor } from "../actions/test-support";
import { isFreeForPlayerTalk, isFreeToTalk } from "../conversation/free";
import { checkInvariants } from "../invariants";
import { queueDueReflections } from "../memory/reflection-jobs";
import { startPlayerConversation } from "../player/commands";
import { dueThinkers, tick } from "../scheduler";
import { createWorld } from "../world";
import { applyMysterySeed } from "./apply";
import { playScene } from "./scene";
import { witnessesOf } from "../memory/observe";
import { runTimeline } from "./timeline";
import { TimelineEventSchema } from "./types";

const fresh = () =>
  createWorld({
    seed: 42,
    locations: ALL_LOCATIONS,
    edges: ALL_LOCATION_EDGES,
    npcs: ALL_NPCS,
    objects: ALL_OBJECTS,
    placements: ALL_PLACEMENTS,
  });
it("keeps a future arrival out of presence, speech, observation, thinking, needs decay and reflection", () => {
  const world = applyMysterySeed(fresh(), STOLEN_RELIC_FULL);
  expect(world.npcs[LUNE]?.offMap).toBe(true);
  expect(actorsAt(world, MARKET_STALL).map((a) => a.id)).not.toContain(LUNE);
  expect(getActor(world, LUNE)).toBeUndefined();
  expect(dueThinkers(world)).not.toContain(LUNE);
  expect(isFreeForPlayerTalk(world, LUNE)).toBe(false);
  expect(isFreeToTalk(world, LUNE)).toBe(false);
  expect(startPlayerConversation(placeActor(world, PLAYER, MARKET_STALL), LUNE).ok).toBe(false);
  const scene = playScene(world, {
    locationId: MARKET_STALL,
    kind: "say",
    speaker: "A passerby",
    text: "Good morning.",
    source: "timeline",
  });
  expect(witnessesOf(scene, scene.events.at(-1)!)).not.toContain(LUNE);
  const night = tick(world, 17 * 60);
  expect(night.npcs[LUNE]?.energy).toBe(world.npcs[LUNE]?.energy);
  expect(queueDueReflections(night).reflections[LUNE]).toBeUndefined();
  expect(checkInvariants(night)).toEqual([]);
});
it("arrives at Day2 08:00 exactly once, even across a large tick", () => {
  const initial = applyMysterySeed(fresh(), STOLEN_RELIC_FULL);
  const before = tick(initial, 26 * 60 - 1);
  expect(before.npcs[LUNE]?.offMap).toBe(true);
  const arrived = tick(before, 1);
  expect(arrived.npcs[LUNE]?.offMap).toBeUndefined();
  expect(arrived.npcs[LUNE]?.location).toBe(MARKET_STALL);
  expect(dueThinkers(arrived)).toContain(LUNE);
  expect(actorsAt(arrived, MARKET_STALL).map((a) => a.id)).toContain(LUNE);
  expect(
    arrived.events.filter((e) => e.type === "scene" && e.text.startsWith("Lune wheels")),
  ).toHaveLength(1);
  expect(runTimeline(arrived)).toEqual(arrived);
  const earlierScene = playScene(initial, {
    locationId: MARKET_STALL,
    kind: "say",
    speaker: "A passerby",
    text: "Yesterday's news.",
    source: "timeline",
  });
  const later = tick(earlierScene, 26 * 60);
  expect(witnessesOf(later, earlierScene.events.at(-1)!)).not.toContain(LUNE);
  expect(perceive(later, LUNE).heard).toEqual([]);
  expect(tick(initial, 27 * 60).mystery?.timelineDone).toContain("peddler-arrives");
  expect(checkInvariants(arrived)).toEqual([]);
});
it("uses the timeline's NPC reference rather than a hardcoded villager and validates the event kind", () => {
  const arrival = STOLEN_RELIC_FULL.timeline.find((e) => e.npcId === LUNE)!;
  expect(
    TimelineEventSchema.safeParse({ ...arrival, kind: "say", speaker: "A visitor" }).success,
  ).toBe(false);
  const other = applyMysterySeed(fresh(), {
    ...STOLEN_RELIC_FULL,
    timeline: [{ ...arrival, npcId: BRAM }],
  });
  expect(other.npcs[BRAM]?.offMap).toBe(true);
  expect(other.npcs[LUNE]?.offMap).toBeUndefined();
  expect(tick(other, 26 * 60).npcs[BRAM]?.location).toBe(MARKET_STALL);
  expect(fresh().npcs[LUNE]?.offMap).toBeUndefined();
});
