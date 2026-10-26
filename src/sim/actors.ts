import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { LocationId, NpcId } from "@shared/ids";
import { compareStrings } from "@shared/records";
import { compareTime, type GameTime } from "./clock";

// What every NPC and the player share: an id, a place, and what they are doing. Personality is elsewhere.

export const PLAYER = "player";

/** Anyone who can act or carry things: a villager or the player. */
export type ActorId = NpcId | typeof PLAYER;

export const ActorIdSchema = z.union([idSchema("npc"), z.literal(PLAYER)]);

/** What an actor is doing when they are not doing anything else. */
export const IDLE_ACTIVITY = "idle";

/**
 * An action that has started and will finish at `busyUntil`, with what to do when it does. Only walking takes
 * time so far; other timed actions join this union as they are built.
 */
export type PendingAction = {
  readonly type: "move_to";
  readonly from: LocationId;
  readonly to: LocationId;
};

export interface ActorState {
  readonly id: ActorId;
  readonly location: LocationId;
  /** Staged for a future story arrival; no physical presence until the timeline clears it. */
  readonly offMap?: boolean | undefined;
  /** Earliest village event this newly arrived actor could have witnessed. */
  readonly presentSince?: GameTime | undefined;
  /** Short description of what they are doing now, e.g. "fishing". */
  readonly activity: string;
  /** Set while an action is in progress; the actor can't start another until this time. */
  readonly busyUntil: GameTime | null;
  /** What is in progress, if anything. Set together with `busyUntil`; the tick finishes it. */
  readonly pending: PendingAction | null;
}

/** The part of world state that actor lookups read. */
export interface ActorWorld {
  readonly npcs: Readonly<Record<NpcId, ActorState>>;
  readonly player: ActorState;
}

/** O(1). */
export function getActor(world: ActorWorld, id: ActorId): ActorState | undefined {
  const actor = id === PLAYER ? world.player : world.npcs[id];
  return actor?.offMap ? undefined : actor;
}

/**
 * Everyone at a location, sorted by id. Time O(A + K log K) for A actors and K results, space O(K).
 * A is the cast size (about ten villagers plus the player), so scanning every actor is cheap.
 */
export function actorsAt(world: ActorWorld, locationId: LocationId): ActorState[] {
  const here: ActorState[] = [];
  for (const actor of Object.values(world.npcs)) {
    if (!actor.offMap && actor.location === locationId) here.push(actor);
  }
  if (world.player.location === locationId) here.push(world.player);
  return here.sort((a, b) => compareStrings(a.id, b.id));
}

/** True while an action is still in progress at `now`. O(1). */
export function isBusy(actor: ActorState, now: GameTime): boolean {
  return actor.busyUntil !== null && compareTime(actor.busyUntil, now) > 0;
}
