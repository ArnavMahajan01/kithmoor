import type { NpcId, ObjectId } from "@shared/ids";
import { pinGoals } from "../goals";
import { assertInvariants } from "../invariants";
import { learn } from "../knowledge/knowledge";
import { addFact } from "../knowledge/registry";
import { addSecret } from "../knowledge/secrets";
import { compareTime } from "../clock";
import { PLAYER } from "../actors";
import type { WorldObject } from "../objects";
import type { WorldState } from "../world";
import { checkSolvable } from "./solvable";
import { MysterySeedSchema, type MysterySeed, type MysteryState } from "./types";

// Merging a mystery seed into a new world (spec 173). Everything a seed sets up happens here, once, before play:
// facts, secrets, who knows what, where things are, object properties, pinned goals, and the running mystery's state.
// Nothing here emits events: this is how the world starts, not something that happened in it.

/** Every reference in the seed to a villager, object or place this world doesn't have. O(size of the seed). */
export function seedProblems(world: WorldState, seed: MysterySeed): string[] {
  const problems: string[] = [];
  const npc = (id: NpcId, where: string) => {
    if (!world.npcs[id]) problems.push(`${where}: unknown villager ${id}`);
  };
  const object = (id: ObjectId, where: string) => {
    if (!world.objects[id]) problems.push(`${where}: unknown object ${id}`);
  };
  const place = (id: string, where: string) => {
    if (!(id in world.graph.locations)) problems.push(`${where}: unknown place ${id}`);
  };
  seed.secrets.forEach((s) => npc(s.npc, "secrets"));
  seed.initialKnowledge.forEach((k) => {
    if (k.actor !== PLAYER) npc(k.actor, "initialKnowledge");
  });
  Object.keys(seed.placements).forEach((id) => object(id as ObjectId, "placements"));
  (seed.properties ?? []).forEach((p) => object(p.objectId, "properties"));
  Object.keys(seed.pinnedGoals).forEach((id) => npc(id as NpcId, "pinnedGoals"));
  Object.keys(seed.personaNotes ?? {}).forEach((id) => npc(id as NpcId, "personaNotes"));
  npc(seed.solution.culprit, "solution");
  seed.timeline.forEach((event) => {
    place(event.locationId, `timeline ${event.id}`);
    if (event.npcId) npc(event.npcId, `timeline ${event.id}`);
    if (event.change) object(event.change.objectId, `timeline ${event.id}`);
  });
  (seed.nudges ?? []).forEach((nudge, i) => {
    if (nudge.kind === "approach") npc(nudge.npc, `nudges ${i}`);
    else place(nudge.locationId, `nudges ${i}`);
    if (nudge.kind === "reveal") object(nudge.change.objectId, `nudges ${i}`);
  });
  return problems;
}

/**
 * Returns a new world with the mystery in it: the seed's facts registered, secrets set, initial knowledge learned
 * (source `seed`, believed), objects moved to the seed's placements and given its properties, goals pinned, and
 * `world.mystery` set up with nothing yet happened. Throws if the seed is invalid, names something the world doesn't
 * have, can't be solved (`checkSolvable`), a mystery is already applied, or the result breaks an invariant: all are bugs
 * in the content.
 * O(F + S + K + P + G) for the seed's facts, secrets, knowledge entries, placements and goals.
 */
export function applyMysterySeed(world: WorldState, input: MysterySeed): WorldState {
  const seed = MysterySeedSchema.parse(input);
  if (world.mystery !== null)
    throw new Error(`A mystery (${world.mystery.seedId}) is already applied`);
  const problems = [...seedProblems(world, seed), ...checkSolvable(seed)];
  if (problems.length > 0) {
    throw new Error(
      `Cannot apply mystery ${seed.id}:\n${problems.map((p) => `  - ${p}`).join("\n")}`,
    );
  }

  let next = seed.facts.reduce(addFact, world);
  next = { ...next, placements: { ...next.placements, ...seed.placements } };
  const objects: Record<ObjectId, WorldObject> = { ...next.objects };
  for (const { objectId, property, value } of seed.properties ?? []) {
    const object = objects[objectId];
    if (object)
      objects[objectId] = { ...object, properties: { ...object.properties, [property]: value } };
  }
  next = { ...next, objects };
  for (const { npc, factId, secrecy } of seed.secrets) next = addSecret(next, npc, factId, secrecy);
  for (const { actor, factId } of seed.initialKnowledge) next = learn(next, actor, factId, "seed");
  for (const [npc, goals] of Object.entries(seed.pinnedGoals))
    next = pinGoals(next, npc as NpcId, goals);

  const mystery: MysteryState = {
    seedId: seed.id,
    title: seed.title,
    premise: seed.premise,
    solution: seed.solution,
    timeline: seed.timeline,
    timelineDone: [],
    nudges: seed.nudges ?? [],
    nudgeLog: [],
    directorPins: [],
    personaNotes: seed.personaNotes ?? {},
    progress: [],
  };
  const npcs = { ...next.npcs };
  for (const event of seed.timeline) {
    if (event.kind === "arrive" && event.npcId && compareTime(event.at, next.time) > 0) {
      const npc = npcs[event.npcId];
      if (npc) npcs[event.npcId] = { ...npc, offMap: true };
    }
  }
  next = { ...next, mystery, npcs };
  assertInvariants(next);
  return next;
}
