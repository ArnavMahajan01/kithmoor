import { isDevBuild } from "@shared/env";
import type { NpcId } from "@shared/ids";
import { compareStrings, entriesOf } from "@shared/records";
import { IDLE_ACTIVITY, isBusy, type ActorState } from "./actors";
import { advanceTime, compareTime, type GameTime } from "./clock";
import { assertInvariants } from "./invariants";
import type { NpcState } from "./npc-state";
import type { WorldState } from "./world";

// Advances time and reports which villagers are due to think. The scheduler never calls a model; whoever
// runs the game loop asks `dueThinkers` and decides what to do with the answer.

export interface TickOptions {
  /** Check the world invariants after the tick and throw on a violation. Defaults to on in dev and tests. */
  readonly checkInvariants?: boolean;
}

/** An actor whose action has finished is free again and goes back to idle. */
function finishAction<A extends ActorState>(actor: A, now: GameTime): A {
  if (actor.busyUntil === null || compareTime(actor.busyUntil, now) > 0) return actor;
  return { ...actor, busyUntil: null, activity: IDLE_ACTIVITY };
}

/**
 * Moves the clock forward by `minutes` and completes every action that has finished by the new time.
 * Deterministic: the same world and minutes always give the same result. Emits no events yet; the actions
 * phase decides what a finished action leaves behind.
 * Time O(A), plus O(P log P + ...) for the invariant check when it is on. Space O(A) for A actors.
 */
export function tick(world: WorldState, minutes: number, options: TickOptions = {}): WorldState {
  const time = advanceTime(world.time, minutes);
  const npcs: Record<NpcId, NpcState> = {};
  for (const [id, npc] of entriesOf(world.npcs)) npcs[id] = finishAction(npc, time);

  const next: WorldState = { ...world, time, npcs, player: finishAction(world.player, time) };
  if (options.checkInvariants ?? isDevBuild()) assertInvariants(next);
  return next;
}

/**
 * Villagers whose think time has come and who are not busy, in id order so ties always break the same way.
 * Time O(A + K log K) for A villagers and K due, space O(K).
 */
export function dueThinkers(world: WorldState): NpcId[] {
  const due: NpcId[] = [];
  for (const [id, npc] of entriesOf(world.npcs)) {
    if (compareTime(npc.nextThinkAt, world.time) <= 0 && !isBusy(npc, world.time)) due.push(id);
  }
  return due.sort(compareStrings);
}
