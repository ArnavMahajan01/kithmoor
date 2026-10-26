import { eventsAfter } from "../event-log";
import { addNote, JOURNAL_NOTES_MAX, meetNpc } from "./journal";
import { z } from "zod";
import { LocationIdSchema } from "../locations";
import { setPlayerLocation } from "./location";
import { idSchema } from "@shared/id-schemas";
import { assertNever } from "@shared/assert-never";
import type { ConversationId, FactId, NpcId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { PLAYER } from "../actors";
import { resolvePlayerOffer } from "./offers";
import { endConversation } from "../conversation/session";
import { emit } from "../actions/common";
import { performAction, type PerformOutcome } from "../actions/executor";
import { reject, type Rejection } from "../actions/rejection";
import { ActionSchema } from "../actions/types";
import { isFreeForPlayerTalk } from "../conversation/free";
import {
  activeConversationOf,
  speakInConversation,
  startConversation,
} from "../conversation/session";
import type { WorldEvent } from "../events";
import { judgeAccusation } from "../mystery/accusation";
import { applyRelationshipRule } from "../relationships";
import type { WorldState } from "../world";

// What the player can do (spec 164): the same seven actions villagers have, plus talking to someone and accusing
// someone. The player has no special powers: their actions go through `performAction` and the same rules.

export const PlayerCommandSchema = z.union([
  ActionSchema,
  z.strictObject({ type: z.literal("addNote"), text: z.string().trim().min(1).max(500) }),
  z.strictObject({
    type: z.literal("playerSay"),
    conversationId: idSchema("conv"),
    text: z.string().trim().min(1).max(280),
  }),
  z.strictObject({ type: z.literal("endConversation"), conversationId: idSchema("conv") }),
  z.strictObject({
    type: z.literal("resolveOffer"),
    conversationId: idSchema("conv"),
    accept: z.boolean(),
  }),
  /** Main-thread walking reports the zone, bypassing NPC travel-time actions (233). */
  z.strictObject({ type: z.literal("setPlayerLocation"), locationId: LocationIdSchema }),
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
 * (`isFreeForPlayerTalk`), and the player not already talking. The villager is marked `inConversation` and their plan put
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
  if (!npc || npc.offMap || npc.location !== world.player.location) {
    return err(reject("not_present", { who: "that person" }));
  }
  if (activeConversationOf(world, PLAYER)) return err(reject("busy", {}));
  if (!isFreeForPlayerTalk(world, to)) return err(reject("not_free", { who: "that person" }));
  const marker = world.events.length;
  const started = startConversation(world, PLAYER, [to], world.player.location);
  return ok({
    ...started,
    world: meetNpc(started.world, to),
    events: started.world.events.slice(marker),
  });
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
    case "addNote": {
      if (world.journal.notes.length >= JOURNAL_NOTES_MAX)
        return refuse(world, command.type, reject("full", { thing: "journal" }));
      const marker = world.counters.evt ?? 0;
      const next = addNote(world, command.text);
      return { world: next, events: eventsAfter(next, marker), rejection: null };
    }
    case "resolveOffer":
      return resolvePlayerOffer(world, command.conversationId, command.accept);
    case "endConversation": {
      const conversation = world.conversations[command.conversationId];
      const next = conversation?.participants.includes(PLAYER)
        ? endConversation(world, command.conversationId, "finished")
        : world;
      return { world: next, events: next.events.slice(world.events.length), rejection: null };
    }
    case "playerSay": {
      const result = playerSay(world, command.conversationId, command.text);
      return result.ok
        ? { world: result.value.world, events: [result.value.said], rejection: null }
        : refuse(world, command.type, result.error);
    }
    case "setPlayerLocation": {
      const moved = setPlayerLocation(world, command.locationId);
      return moved.ok
        ? { ...moved.value, rejection: null }
        : refuse(world, command.type, moved.error);
    }
    case "talk": {
      const started = startPlayerConversation(world, command.to);
      return started.ok
        ? { world: started.value.world, events: started.value.events, rejection: null }
        : refuse(world, "talk", started.error);
    }
    case "accuse":
      return accuse(world, command.npc, command.factIds);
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

/**
 * The player accuses a villager (specs 164, 181, 182). Refused if the run is already over (`settled`), or the villager
 * or a cited fact doesn't exist. Otherwise it is judged by code (`judgeAccusation`) and recorded as an `accused` event
 * with its result, which everyone there remembers at importance 9 (memory/importance.ts). A wrong accusation costs the
 * player 4 trust with the accused and ends the run as `wrong`; a solved one ends it as `solved`; `suspected` (the right
 * person without the evidence) ends nothing. O(R + N).
 */
function accuse(world: WorldState, npc: NpcId, factIds: readonly FactId[]): PerformOutcome {
  if (world.outcome !== null) return refuse(world, "accuse", reject("settled", {}));
  if (!world.npcs[npc]) return refuse(world, "accuse", reject("nothing_happens", {}));
  if (factIds.some((id) => !world.facts[id]))
    return refuse(world, "accuse", reject("nothing_happens", {}));
  const result = judgeAccusation(world, npc);
  const accused = emit(world, {
    type: "accused",
    time: world.time,
    actorId: PLAYER,
    locationId: world.player.location,
    npcId: npc,
    factIds: [...factIds],
    ...(result === null ? {} : { result }),
  });
  let next = accused.world;
  if (result === "wrong") next = applyRelationshipRule(next, npc, PLAYER, "falsely_accused");
  if (result === "solved" || result === "wrong") next = { ...next, outcome: result };
  return { world: next, events: accused.events, rejection: null };
}
