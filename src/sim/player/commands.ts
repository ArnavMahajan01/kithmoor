import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { assertNever } from "@shared/assert-never";
import type { ConversationId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { PLAYER } from "../actors";
import { emit } from "../actions/common";
import { performAction, type PerformOutcome } from "../actions/executor";
import { reject, type Rejection } from "../actions/rejection";
import { ActionSchema } from "../actions/types";
import { isFreeToTalk } from "../conversation/free";
import {
  activeConversationOf,
  speakInConversation,
  startConversation,
} from "../conversation/session";
import type { WorldEvent } from "../events";
import type { WorldState } from "../world";

// What the player can do (spec 164): the same seven actions villagers have, plus talking to someone and accusing
// someone. The player has no special powers: their actions go through `performAction` and the same rules.

export const PlayerCommandSchema = z.union([
  ActionSchema,
  /** Start a conversation with a villager who is here (spec 165). */
  z.strictObject({ type: z.literal("talk"), to: idSchema("npc") }),
  /** Accuse a villager, resting it on these facts (spec 164; judged in the mystery phase). */
  z.strictObject({
    type: z.literal("accuse"),
    npc: idSchema("npc"),
    factIds: z.array(idSchema("fact")),
  }),
]);
export type PlayerCommand = z.infer<typeof PlayerCommandSchema>;

/** Records a refusal for the player, like `performAction` does. */
function refuse(world: WorldState, action: string, rejection: Rejection): PerformOutcome {
  const refused = emit(world, {
    type: "action_rejected",
    time: world.time,
    actorId: PLAYER,
    locationId: world.player.location,
    action,
    reason: rejection.message,
    memorable: true,
  });
  return { world: refused.world, events: refused.events, rejection };
}

/**
 * Starts a conversation between the player and a villager (spec 165): the villager must be here and free
 * (`isFreeToTalk`), and the player not already talking. The villager is marked `inConversation` and their plan put
 * aside. There is no cooldown for the player. Returns the conversation's id, or why not. O(N + K log K).
 */
export function startPlayerConversation(
  world: WorldState,
  to: Extract<PlayerCommand, { type: "talk" }>["to"],
): Result<
  { world: WorldState; conversationId: ConversationId; events: readonly WorldEvent[] },
  Rejection
> {
  const npc = world.npcs[to];
  if (!npc || npc.location !== world.player.location) {
    return err(reject("not_present", { who: "that person" }));
  }
  if (activeConversationOf(world, PLAYER)) return err(reject("busy", {}));
  if (!isFreeToTalk(world, to)) return err(reject("not_free", { who: "that person" }));
  const marker = world.events.length;
  const started = startConversation(world, PLAYER, [to], world.player.location);
  return ok({ ...started, events: started.world.events.slice(marker) });
}

/**
 * The player says something in their conversation (spec 166): a `said` event from the player, trimmed and cut to 280
 * characters like any speech, and recorded as a line with the raw text (prompts quote it with `quotePlayerText`). No
 * filtering yet (the safety phase). Refused if the conversation is not the player's, has ended, or the line is blank.
 */
export function playerSay(
  world: WorldState,
  conversationId: ConversationId,
  text: string,
): ReturnType<typeof speakInConversation> {
  return speakInConversation(world, conversationId, PLAYER, text);
}

/**
 * Applies one player command (spec 164). The seven actions go through `performAction` for the player; `talk` starts a
 * conversation (`startPlayerConversation`); `accuse` records an `accused` event if the villager and every fact exist
 * (what it leads to is the mystery phase). A refusal is recorded as an `action_rejected` event, as for villagers.
 */
export function applyPlayerCommand(world: WorldState, command: PlayerCommand): PerformOutcome {
  switch (command.type) {
    case "talk": {
      const started = startPlayerConversation(world, command.to);
      return started.ok
        ? { world: started.value.world, events: started.value.events, rejection: null }
        : refuse(world, "talk", started.error);
    }
    case "accuse": {
      if (!world.npcs[command.npc]) return refuse(world, "accuse", reject("nothing_happens", {}));
      if (command.factIds.some((id) => !world.facts[id])) {
        return refuse(world, "accuse", reject("nothing_happens", {}));
      }
      const accused = emit(world, {
        type: "accused",
        time: world.time,
        actorId: PLAYER,
        locationId: world.player.location,
        npcId: command.npc,
        factIds: command.factIds,
      });
      return { world: accused.world, events: accused.events, rejection: null };
    }
    case "move_to":
    case "pick_up":
    case "drop":
    case "give":
    case "say":
    case "use":
    case "wait":
      return performAction(world, PLAYER, command);
    default:
      return assertNever(command);
  }
}
