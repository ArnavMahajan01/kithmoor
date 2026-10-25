import type { Generation } from "@shared/generation";
import {
  nextId,
  type ConversationId,
  type EventId,
  type LocationId,
  type NpcId,
} from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { sortedKeys } from "@shared/records";
import { IDLE_ACTIVITY, PLAYER, type ActorId } from "../actors";
import { clipText, updateActor } from "../actions/common";
import { applyInterruptions } from "../actions/interrupt";
import { setPlan } from "../actions/plan-state";
import { reject, type Rejection } from "../actions/rejection";
import { execSay } from "../actions/say";
import { appendEvent } from "../event-log";
import { eventNumber, eventsAfter } from "../event-log";
import type { WorldEvent } from "../events";
import { emptyClaimCounts, type ClaimCounts } from "../knowledge/claim-category";
import { scheduleNextThink } from "../think-schedule";
import type { WorldState } from "../world";
import { CONVERSATION_CONFIG } from "./config";
import { recordTalked } from "./cooldown";
import { pickGossip } from "./gossip";
import type { Conversation, EndReason, Turn } from "./types";

// Starting, joining, speaking in, and ending a conversation (specs 155–160, 165, 166). These are plain sim rules; what a
// villager says in a turn comes from the minds layer (minds/conversation), and only goes into the world through
// `speakInConversation`.

const isNpc = (id: ActorId): id is NpcId => id !== PLAYER;

/** The active conversation `actor` is in, if any. Time O(C) for C conversations. */
export function activeConversationOf(
  world: Pick<WorldState, "conversations">,
  actor: ActorId,
): Conversation | undefined {
  for (const id of sortedKeys(world.conversations)) {
    const conversation = world.conversations[id];
    if (conversation?.status === "active" && conversation.participants.includes(actor)) {
      return conversation;
    }
  }
  return undefined;
}

/** Every active conversation, in id order. Time O(C log C). */
export function activeConversations(world: Pick<WorldState, "conversations">): Conversation[] {
  return sortedKeys(world.conversations)
    .map((id) => world.conversations[id])
    .filter((conversation): conversation is Conversation => conversation?.status === "active");
}

function withConversation(world: WorldState, conversation: Conversation): WorldState {
  return { ...world, conversations: { ...world.conversations, [conversation.id]: conversation } };
}

/**
 * Puts a villager into a conversation: marked `inConversation`, their plan put aside (cleared: when the conversation
 * ends they think afresh), and anything they were waiting out cut short. A walk can't be cut short; callers only bring
 * in villagers who are free. O(N).
 */
function bringIn(world: WorldState, npcId: NpcId, conversationId: ConversationId): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  let next = setPlan(world, npcId, []);
  if (npc.busyUntil !== null && npc.pending === null) {
    next = updateActor(next, npcId, { busyUntil: null, activity: IDLE_ACTIVITY });
  }
  const current = next.npcs[npcId] ?? npc;
  return {
    ...next,
    npcs: { ...next.npcs, [npcId]: { ...current, inConversation: conversationId } },
  };
}

/**
 * Starts a conversation at `locationId` between `starter` and `others`, in that order (spec 156, and the player's
 * `talk`, spec 165). Each villager in it is brought in (`inConversation`, plan put aside) and given what is on their
 * mind (`pickGossip`). A `conversation_started` event is emitted. If `opening` is given (the `said` event that started
 * it), it is the first line. The caller checks that everyone is there and free. Throws for a conversation of fewer than
 * two different people. Returns the new world and the conversation's id (`conv:N`). O(P * (N + K log K)).
 */
export function startConversation(
  world: WorldState,
  starter: ActorId,
  others: readonly ActorId[],
  locationId: LocationId,
  opening?: Extract<WorldEvent, { type: "said" }>,
): { world: WorldState; conversationId: ConversationId } {
  const participants = [...new Set([starter, ...others])];
  if (participants.length < 2) throw new RangeError("A conversation needs two different people");
  const { id, counters } = nextId("conv", world.counters);
  let next: WorldState = { ...world, counters };
  const onYourMind: Record<string, string[]> = {};
  for (const actor of participants) {
    if (!isNpc(actor)) continue;
    next = bringIn(next, actor, id);
    onYourMind[actor] = pickGossip(next, actor, participants);
  }
  const turns: Turn[] =
    opening === undefined
      ? []
      : [
          {
            speaker: opening.actorId,
            text: opening.text,
            time: opening.time,
            eventId: opening.id,
            ...(opening.generation ? { generation: opening.generation } : {}),
          },
        ];
  next = withConversation(next, {
    id,
    participants,
    locationId,
    startedAt: world.time,
    turns,
    lineCount: turns.length,
    status: "active",
    onYourMind,
  });
  next = appendEvent(next, {
    type: "conversation_started",
    time: world.time,
    actorId: starter,
    locationId,
    conversationId: id,
    participants,
  });
  return { world: next, conversationId: id };
}

/** Adds `actor` to an active conversation (spec 156: joining one already going on where they are). O(N + K log K). */
export function joinConversation(
  world: WorldState,
  conversationId: ConversationId,
  actor: ActorId,
): WorldState {
  const conversation = world.conversations[conversationId];
  if (conversation?.status !== "active") throw new RangeError(`No active ${conversationId}`);
  if (conversation.participants.includes(actor)) return world;
  const participants = [...conversation.participants, actor];
  let next = world;
  const onYourMind = { ...conversation.onYourMind };
  if (isNpc(actor)) {
    next = bringIn(next, actor, conversationId);
    onYourMind[actor] = pickGossip(next, actor, participants);
  }
  return withConversation(next, { ...conversation, participants, onYourMind });
}

/** Who a line in this conversation is said to: the one other person in a conversation of two, otherwise everyone. */
function addressee(conversation: Conversation, speaker: ActorId): ActorId | undefined {
  const others = conversation.participants.filter((id) => id !== speaker);
  return others.length === 1 ? others[0] : undefined;
}

/**
 * `speaker` says `text` in an active conversation they are in (specs 158, 166): a `said` event marked with the
 * conversation's id (to the other person when there are two, otherwise to everyone), recorded as the next line. The text
 * is trimmed and cut like any speech. Whoever it interrupts is interrupted as usual. Refused when the conversation is
 * not active, the speaker is not in it or not there, or the line is blank. O(N + M).
 */
export function speakInConversation(
  world: WorldState,
  conversationId: ConversationId,
  speaker: ActorId,
  text: string,
  generation?: Generation,
): Result<{ world: WorldState; said: Extract<WorldEvent, { type: "said" }> }, Rejection> {
  const conversation = world.conversations[conversationId];
  if (conversation?.status !== "active" || !conversation.participants.includes(speaker)) {
    return err(reject("nothing_happens", {}));
  }
  const actor = speaker === PLAYER ? world.player : world.npcs[speaker];
  if (actor?.location !== conversation.locationId) {
    return err(reject("not_present", { who: "the person you were talking to" }));
  }
  const spoken = execSay(
    world,
    speaker,
    text,
    addressee(conversation, speaker),
    conversationId,
    generation,
  );
  if (!spoken.ok) return spoken;
  const said = spoken.value.events.find((event) => event.type === "said");
  if (said?.type !== "said") return err(reject("nothing_happens", {}));
  const turn: Turn = {
    speaker,
    text: said.text,
    time: said.time,
    eventId: said.id,
    ...(generation ? { generation } : {}),
  };
  const recorded = withConversation(spoken.value.world, {
    ...conversation,
    turns: [...conversation.turns, turn],
    lineCount: conversation.lineCount + 1,
  });
  return ok({ world: applyInterruptions(recorded, spoken.value.events), said });
}

/** The most lines a conversation may have: more for one with the player. O(P). */
export function maxTurnsFor(conversation: Pick<Conversation, "participants">): number {
  return conversation.participants.includes(PLAYER)
    ? CONVERSATION_CONFIG.playerMaxTurns
    : CONVERSATION_CONFIG.maxTurns;
}

/** How the conversation's checked claims turned out, from the `claim_checked` events in the log. O(log M + K). */
function claimCountsFor(world: WorldState, lineEventIds: readonly EventId[]): ClaimCounts {
  const counts: Record<keyof ClaimCounts, number> = { ...emptyClaimCounts() };
  const [first] = lineEventIds;
  if (first === undefined) return counts;
  const lines = new Set<string>(lineEventIds);
  for (const event of eventsAfter(world, eventNumber(first))) {
    if (event.type === "claim_checked" && lines.has(event.saidEventId)) counts[event.category] += 1;
  }
  return counts;
}

/**
 * Ends an active conversation (spec 159): it is marked ended with the reason and time, and its lines are cleared (the
 * `said` events keep them, spec 160). A `conversation_ended` event carries what the participants' memories need
 * (`recordObservations` makes them). Each villager in it is released and thinks again straight away, and every pair of
 * villagers in it starts their cooldown. Ending one that is not active changes nothing. O(N + P² + log M + K).
 */
export function endConversation(
  world: WorldState,
  conversationId: ConversationId,
  reason: EndReason,
): WorldState {
  const conversation = world.conversations[conversationId];
  if (conversation?.status !== "active") return world;
  const config = CONVERSATION_CONFIG;
  const lineEventIds = conversation.turns.map((turn) => turn.eventId);
  const playerLines = conversation.turns
    .filter((turn) => turn.speaker === PLAYER)
    .slice(0, config.playerQuotesMax)
    .map((turn) => clipText(turn.text, config.playerQuoteMaxChars));
  const [first] = conversation.participants;
  let next = withConversation(world, {
    ...conversation,
    turns: [],
    status: "ended",
    endReason: reason,
    endedAt: world.time,
  });
  const ended = next.conversations[conversationId];
  if (ended) {
    const cleared = { ...ended };
    delete cleared.pendingOffer;
    delete cleared.replyPending;
    next = withConversation(next, cleared);
  }
  next = appendEvent(next, {
    type: "conversation_ended",
    time: world.time,
    actorId: first ?? PLAYER,
    locationId: conversation.locationId,
    conversationId,
    participants: conversation.participants,
    reason,
    lineCount: conversation.lineCount,
    lineEventIds,
    playerLines,
    claims: claimCountsFor(world, lineEventIds),
  });
  const npcs = conversation.participants.filter(isNpc);
  for (const npcId of npcs) {
    const npc = next.npcs[npcId];
    if (!npc) continue;
    next = { ...next, npcs: { ...next.npcs, [npcId]: { ...npc, inConversation: null } } };
    next = scheduleNextThink(next, npcId, "conversation_ended");
  }
  return recordTalked(next, npcs);
}
