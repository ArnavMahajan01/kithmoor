// Test helper: small ways to set up a scene for action tests. Not used by production code.

import type { LocationId, NpcId, ObjectId } from "@shared/ids";
import type { Result } from "@shared/result";
import { PLAYER, type ActorId } from "../actors";
import type { NpcState } from "../npc-state";
import type { WorldObject } from "../objects";
import type { Placement } from "../placement";
import type { WorldState } from "../world";
import type { Rejection } from "./rejection";
import type { UseRule } from "./use-rules";

/** Puts an actor at a location by hand (no walking). */
export function placeActor(world: WorldState, id: ActorId, location: LocationId): WorldState {
  if (id === PLAYER) return { ...world, player: { ...world.player, location } };
  const npc = world.npcs[id];
  if (!npc) throw new Error(`no ${id}`);
  return { ...world, npcs: { ...world.npcs, [id]: { ...npc, location } } };
}

/** Makes an actor hold these objects by hand. */
export function holding(world: WorldState, id: ActorId, ...objects: ObjectId[]): WorldState {
  const placements = { ...world.placements };
  for (const object of objects) placements[object] = { heldBy: id };
  return { ...world, placements };
}

/** Changes properties on an object by hand. */
export function withProperties(
  world: WorldState,
  id: ObjectId,
  properties: Record<string, boolean | number>,
): WorldState {
  const object = world.objects[id];
  if (!object) throw new Error(`no ${id}`);
  return {
    ...world,
    objects: {
      ...world.objects,
      [id]: { ...object, properties: { ...object.properties, ...properties } },
    },
  };
}

/** The value of a result that is expected to have succeeded; throws with the rejection's message if not. */
export function good<T>(result: Result<T, Rejection>): T {
  if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
  return result.value;
}

/** Replaces the world's use rules. */
export function withRules(world: WorldState, useRules: readonly UseRule[]): WorldState {
  return { ...world, useRules };
}

/** Adds an object to the world, in the given place. */
export function withObject(
  world: WorldState,
  object: WorldObject,
  placement: Placement,
): WorldState {
  return {
    ...world,
    objects: { ...world.objects, [object.id]: object },
    placements: { ...world.placements, [object.id]: placement },
  };
}

/** Changes any fields of a villager's state by hand. */
export function withNpc(world: WorldState, id: NpcId, changes: Partial<NpcState>): WorldState {
  const npc = world.npcs[id];
  if (!npc) throw new Error(`no ${id}`);
  return { ...world, npcs: { ...world.npcs, [id]: { ...npc, ...changes } } };
}
