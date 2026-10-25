import { assertNever } from "@shared/assert-never";
import type { ActorId } from "../actors";
import { settleConversations } from "../conversation/settle";
import type { WorldEvent } from "../events";
import type { WorldState } from "../world";
import { emit, requireActor } from "./common";
import { execDrop } from "./drop";
import { execGive } from "./give";
import { applyInterruptions } from "./interrupt";
import { execMoveTo } from "./move-to";
import { execPickUp } from "./pick-up";
import type { Rejection } from "./rejection";
import { execSay } from "./say";
import type { Action, ActionResult } from "./types";
import { execUse } from "./use";
import { execWait } from "./wait";

// The one entry point for all actions: pick the right exec function and, if the world says no, record that.

/** What came of performing an action. The world is always new; on a refusal it differs only by the rejection event. */
export interface PerformOutcome {
  readonly world: WorldState;
  /** The events this added to the log: the action's own, or a single `action_rejected`. */
  readonly events: readonly WorldEvent[];
  /** Why it was refused, or null if it worked. */
  readonly rejection: Rejection | null;
}

/** Routes an action to its exec function. Exhaustive: adding an action type without routing it won't compile. */
function route(world: WorldState, actorId: ActorId, action: Action): ActionResult {
  switch (action.type) {
    case "move_to":
      return execMoveTo(world, actorId, action.to);
    case "pick_up":
      return execPickUp(world, actorId, action.objectId);
    case "drop":
      return execDrop(world, actorId, action.objectId, action.into);
    case "give":
      return execGive(world, actorId, action.objectId, action.to);
    case "say":
      return execSay(world, actorId, action.text, action.to, undefined, action.generation);
    case "use":
      return execUse(world, actorId, action.objectId, action.targetId);
    case "wait":
      return execWait(world, actorId, action.minutes, action.activity);
    default:
      return assertNever(action);
  }
}

/**
 * Performs an action for an actor. If it works, returns the new world and the events it added; villagers it
 * should interrupt (see interrupt.ts) are interrupted, and conversations are started, joined, or ended to match
 * (conversation/settle.ts). If the world refuses it, adds an `action_rejected` event (so the actor can remember being refused) and returns the
 * rejection too. Throws only for an actor who doesn't exist, which would be a bug in the caller.
 */
export function performAction(world: WorldState, actorId: ActorId, action: Action): PerformOutcome {
  const actor = requireActor(world, actorId);
  const result = route(world, actorId, action);
  if (result.ok) {
    // Whatever the action did may break into what other villagers are doing (speech to them, a gift), and may start,
    // join, or end a conversation.
    const interrupted = applyInterruptions(result.value.world, result.value.events);
    const settled = settleConversations(interrupted, result.value.events);
    return { world: settled, events: result.value.events, rejection: null };
  }

  const refused = emit(world, {
    type: "action_rejected",
    time: world.time,
    actorId,
    locationId: actor.location,
    action: action.type,
    reason: result.error.message,
    memorable: true,
  });
  return { world: refused.world, events: refused.events, rejection: result.error };
}
