import type { NpcId } from "@shared/ids";
import { PLAYER, type ActorId } from "../actors";
import { toTotalMinutes } from "../clock";
import type { WorldEvent } from "../events";
import type { WorldState } from "../world";
import { CONVERSATION_CONFIG } from "./config";
import { cooledDown } from "./cooldown";
import { isFreeToTalk } from "./free";
import {
  activeConversationOf,
  activeConversations,
  endConversation,
  joinConversation,
  startConversation,
} from "./session";
import type { Conversation, EndReason } from "./types";

// Keeping conversations in step with what happens. After every action and every tick, new events may end a conversation
// (spec 159: someone left, someone outside it broke in, it went quiet) or start one (spec 156: a villager said something
// to another villager who is free). Plain rules, no model.

const isNpc = (id: ActorId): id is NpcId => id !== PLAYER;

/** Why `conversation` must end now, given the new events, or null if it goes on. O(P + E). */
function endReasonFor(
  world: WorldState,
  conversation: Conversation,
  newEvents: readonly WorldEvent[],
): EndReason | null {
  const inIt = new Set<string>(conversation.participants);
  for (const id of conversation.participants) {
    const actor = id === PLAYER ? world.player : world.npcs[id];
    if (actor?.location !== conversation.locationId || actor.pending !== null) return "left";
  }
  // A free villager who speaks to someone in it joins it instead (`startFromSpeech`); the player, or a villager busy in
  // another conversation, breaks into it. Handing one of them something always does.
  const joinsInstead = (speaker: ActorId) =>
    isNpc(speaker) && (world.npcs[speaker]?.inConversation ?? null) === null;
  const brokenInto = newEvents.some(
    (event) =>
      event.actorId !== undefined &&
      !inIt.has(event.actorId) &&
      ((event.type === "said" &&
        event.toId !== null &&
        inIt.has(event.toId) &&
        event.conversationId !== conversation.id &&
        !joinsInstead(event.actorId)) ||
        (event.type === "gave" && inIt.has(event.recipientId))),
  );
  if (brokenInto) return "interrupted";
  if (conversation.pendingOffer || conversation.replyPending) return null;
  const last = conversation.turns.at(-1)?.time ?? conversation.startedAt;
  if (toTotalMinutes(world.time) - toTotalMinutes(last) >= CONVERSATION_CONFIG.idleEndMinutes) {
    return "idle";
  }
  return null;
}

/**
 * A `said` event by a villager to another villager, outside any conversation, starts one (spec 156): if the one spoken
 * to is already talking where they both are, the speaker joins that conversation; otherwise, if the one spoken to is
 * free (`isFreeToTalk`) and the pair is past its cooldown, a new conversation starts with this line as its first. The
 * player starts conversations with `talk` instead. O(C + N + K log K).
 */
function startFromSpeech(world: WorldState, event: WorldEvent): WorldState {
  if (event.type !== "said" || event.conversationId !== undefined || event.toId === null) {
    return world;
  }
  const speaker = event.actorId;
  const to = event.toId;
  if (!isNpc(speaker) || !isNpc(to) || speaker === to) return world;
  const speakerState = world.npcs[speaker];
  const listener = world.npcs[to];
  if (!speakerState || !listener || speakerState.inConversation !== null) return world;
  if (speakerState.location !== event.locationId || listener.location !== event.locationId) {
    return world;
  }
  const ongoing = activeConversationOf(world, to);
  if (ongoing) {
    return ongoing.locationId === event.locationId
      ? joinConversation(world, ongoing.id, speaker)
      : world;
  }
  if (!isFreeToTalk(world, to) || !cooledDown(world, speaker, to)) return world;
  return startConversation(world, speaker, [to], event.locationId, event).world;
}

/**
 * Ends every active conversation that must end now (`left`, `interrupted`, `idle`), in id order, then starts or joins
 * conversations from the new events in order. Called after every action (`performAction`) and every tick. Pure.
 * Time O(C * (P + E) + E * (C + N)).
 */
export function settleConversations(
  world: WorldState,
  newEvents: readonly WorldEvent[],
): WorldState {
  let next = world;
  for (const conversation of activeConversations(world)) {
    const reason = endReasonFor(next, conversation, newEvents);
    if (reason !== null) next = endConversation(next, conversation.id, reason);
  }
  for (const event of newEvents) next = startFromSpeech(next, event);
  return next;
}
