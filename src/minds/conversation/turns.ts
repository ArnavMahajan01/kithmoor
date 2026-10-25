import { guardSecretSpeech } from "../secret-speech";
import { nearbyLocations, npcPriority } from "../performance/distance";
import type { Generated } from "@shared/generation";
import { moderateText } from "@safety/model-filter";
import { npcFallback } from "@safety/npc-output";
import { inspectNpcOutput } from "@safety/npc-output";
import type { ContentFilter, FilterObserver } from "@safety/types";
import { inventoryOf } from "@sim/inventory";
import { brainError, type BrainError } from "@brain/errors";
import type { Brain, Priority, ThinkRequest } from "@brain/types";
import type { ConversationId, NpcId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { err, ok, type Result } from "@shared/result";
import { isBusy, PLAYER, type ActorId } from "@sim/actors";
import { toTotalMinutes } from "@sim/clock";
import { CONVERSATION_CONFIG } from "@sim/conversation/config";
import {
  activeConversations,
  endConversation,
  maxTurnsFor,
  speakInConversation,
} from "@sim/conversation/session";
import type { Conversation, EndReason } from "@sim/conversation/types";
import { appendEvent } from "@sim/event-log";
import { buildNames, type NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { castList, profileOf, type Cast } from "../cast";
import { runClaimChecksOn } from "../claims/extract";
import { retrieveMemories } from "../memory/retrieve";
import { personaNoteOf } from "@sim/mystery/persona";
import { knownFactsBlock } from "../prompts/blocks/known-facts";
import {
  buildReplyPrompt,
  buildTurnPrompt,
  REPLY_PROMPT_VERSION,
  TURN_PROMPT_VERSION,
  type TurnPromptContext,
} from "../prompts/turn";
import { PlayerReplySchema, TurnReplySchema, type PlayerReply, type TurnReply } from "./schema";
import { onPrivateWorld, type WorldRef } from "../world-ref";

// Running conversations between villagers (specs 157–159): whose turn it is, asking them for a line, putting the line
// into the world, and ending conversations that are done. The model calls for different conversations go out together;
// the answers are applied one conversation at a time in id order, so the same answers always give the same world.

/** What the model calls are called in the call log and in mock scripts. */
export const TURN_PURPOSE = "turn";
export const REPLY_PURPOSE = "reply";

/** Room for a short line and a short thought (and an offer). */
export const TURN_MAX_TOKENS = 160;

/** How many memories about the others go into a turn prompt (spec 157). */
export const TURN_MEMORIES = 5;

const isNpc = (id: ActorId): id is NpcId => id !== PLAYER;

/**
 * Whose line is next: the villager after the last speaker, in the order they joined, skipping the player (who speaks
 * for themselves). With no lines yet, the one after whoever started it. Null if no villager can speak. O(P).
 */
export function nextSpeaker(conversation: Conversation): NpcId | null {
  const { participants } = conversation;
  const last = conversation.turns.at(-1)?.speaker ?? participants[0];
  const start = last === undefined ? 0 : participants.indexOf(last) + 1;
  for (let step = 0; step < participants.length; step++) {
    const candidate = participants[(start + step) % participants.length];
    if (candidate !== undefined && isNpc(candidate) && candidate !== last) return candidate;
  }
  return null;
}

/**
 * The turn prompt's context for `speaker` (spec 157): their persona, how they feel about the others, what they know,
 * the memories about the others that score best by recency and importance (no embedding call, to keep a turn cheap),
 * what is on their mind, and the lines so far. Time O(K log K + size of the prompt).
 */
export function turnContext(
  world: WorldState,
  conversation: Conversation,
  speaker: NpcId,
  cast: Cast,
  names: NameLookup,
): TurnPromptContext {
  const state = world.npcs[speaker];
  if (!state) throw new RangeError(`Unknown villager ${speaker}`);
  const partners = conversation.participants.filter((id) => id !== speaker);
  const about = new Set<string>(partners);
  return {
    profile: profileOf(cast, speaker),
    state,
    names,
    placeName: names.locations[conversation.locationId] ?? "somewhere",
    partners,
    relationships: world.relationships[speaker],
    knownFacts: knownFactsBlock(world, speaker),
    personaNote: personaNoteOf(world, speaker),
    memories: retrieveMemories(world, speaker, { now: world.time, vector: null }, TURN_MEMORIES, {
      filter: (memory) => memory.subjects.some((id) => about.has(id)),
    }),
    now: world.time,
    turns: conversation.turns,
    onYourMind: conversation.onYourMind[speaker] ?? [],
  };
}

export interface TurnOptions {
  readonly mildLanguage?: boolean | undefined;
  readonly moderation?: ContentFilter | undefined;
  readonly onFilterHit?: FilterObserver | undefined;
  readonly maxTurns?: number | undefined;
  readonly cast: Cast;
  /** Who is waiting on the answers. Defaults to `far` until distance priority exists (spec 158). */
  readonly priority?: Priority | undefined;
  readonly signal?: AbortSignal | undefined;
  /** Where failures are reported. Defaults to a `conversation` logger. */
  readonly logger?: Logger | undefined;
}

/** Asks `speaker` for their next line (`turn@2`). Does not change the world. */
export async function askTurn(
  world: WorldState,
  conversation: Conversation,
  speaker: NpcId,
  brain: Brain,
  options: TurnOptions & { readonly names?: NameLookup | undefined },
): Promise<Result<Generated<TurnReply>, BrainError>> {
  const names = options.names ?? buildNames(world, castList(options.cast));
  const prompt = buildTurnPrompt({
    ...turnContext(world, conversation, speaker, options.cast, names),
    mildLanguage: options.mildLanguage,
  });
  const result = await brain.think({
    purpose: TURN_PURPOSE,
    promptVersion: TURN_PROMPT_VERSION,
    system: prompt.system,
    messages: prompt.messages,
    schema: TurnReplySchema,
    priority: options.priority ?? "far",
    signal: options.signal,
    maxTokens: TURN_MAX_TOKENS,
  });
  if (result.ok) {
    if (options.signal?.aborted) return err(brainError("aborted", "Conversation cancelled."));
    const verdict = inspectNpcOutput(result.value.value, profileOf(options.cast, speaker), options);
    return ok(
      verdict.allowed
        ? {
            ...result.value.value,
            say: guardSecretSpeech(world, speaker, result.value.value.say, options.cast),
            generation: { promptVersion: TURN_PROMPT_VERSION, callId: result.value.callId ?? null },
          }
        : {
            generation: { promptVersion: TURN_PROMPT_VERSION, callId: result.value.callId ?? null },
            say: verdict.replacement ?? "Hmm. Never mind.",
            thought: "A quiet moment.",
            endConversation: false,
          },
    );
  }
  return result;
}

/** Asks the villager in a conversation with the player for their reply (`reply@2`). Does not change the world. */
export async function askReply(
  world: WorldState,
  conversation: Conversation,
  speaker: NpcId,
  brain: Brain,
  options: Omit<TurnOptions, "priority"> & {
    readonly names?: NameLookup | undefined;
    readonly onSay?: ((text: string) => void) | undefined;
    readonly justReceived?: readonly string[] | undefined;
  },
): Promise<Result<Generated<PlayerReply>, BrainError>> {
  const names = options.names ?? buildNames(world, castList(options.cast));
  const prompt = buildReplyPrompt({
    mildLanguage: options.mildLanguage,
    ...turnContext(world, conversation, speaker, options.cast, names),
    justReceived: options.justReceived,
    carrying: inventoryOf(world, speaker).map((id) => world.objects[id]?.name ?? id),
  });
  const request: ThinkRequest<PlayerReply> = {
    // Buffer untrusted streamed text until the complete structured reply is checked.
    purpose: REPLY_PURPOSE,
    promptVersion: REPLY_PROMPT_VERSION,
    system: prompt.system,
    messages: prompt.messages,
    schema: PlayerReplySchema,
    priority: "player",
    signal: options.signal,
    maxTokens: TURN_MAX_TOKENS,
  };
  const result = await brain.think(request);
  if (!result.ok) return result;
  if (options.signal?.aborted) return err(brainError("aborted", "Reply cancelled."));
  const verdict = inspectNpcOutput(result.value.value, profileOf(options.cast, speaker), options);
  let value = verdict.allowed
    ? result.value.value
    : {
        say: verdict.replacement ?? "Hmm. Never mind.",
        thought: "A quiet moment.",
        endConversation: false,
        offer: null,
      };
  if (verdict.allowed && options.moderation) {
    const moderated = await moderateText(options.moderation, value.say, {
      direction: "output",
      kind: "speech",
      npcId: speaker,
      signal: options.signal,
    });
    if (options.signal?.aborted) return err(brainError("aborted", "Reply cancelled."));
    if (!moderated.allowed) {
      options.onFilterHit?.({
        direction: "output",
        kind: "speech",
        npcId: speaker,
        category: moderated.category ?? "content",
      });
      options.logger?.info(
        `npc reply blocked by moderation (${speaker}, ${moderated.category ?? "content"})`,
      );
      value = {
        say: npcFallback(profileOf(options.cast, speaker)),
        thought: "A quiet moment.",
        endConversation: false,
        offer: null,
      };
    }
  }
  const question = conversation.turns.findLast((turn) => turn.speaker === PLAYER)?.text;
  value = { ...value, say: guardSecretSpeech(world, speaker, value.say, options.cast, question) };
  if (!options.signal?.aborted) options.onSay?.(value.say);
  return ok({
    ...value,
    generation: { promptVersion: REPLY_PROMPT_VERSION, callId: result.value.callId ?? null },
  });
}

/** The villager's private thought, kept as their last thought and as a `thought` event nobody else perceives. O(N). */
export function recordThought(world: WorldState, speaker: NpcId, thought: string): WorldState {
  const npc = world.npcs[speaker];
  if (!npc) return world;
  const next = { ...world, npcs: { ...world.npcs, [speaker]: { ...npc, lastThought: thought } } };
  return appendEvent(next, {
    type: "thought",
    time: world.time,
    actorId: speaker,
    locationId: npc.location,
    text: thought,
  });
}

/**
 * Puts a line into the conversation (`speakInConversation`) with the speaker's thought, and says whether the
 * conversation should now end: `finished` if they chose to, `max_turns` at the limit, `no_reply` if the line was
 * refused. Does not end it: ending waits until the round's claims are checked, so the memories can mention them.
 */
export function applyLine(
  world: WorldState,
  conversationId: ConversationId,
  speaker: NpcId,
  reply: Generated<TurnReply>,
  maxTurns?: number,
): { world: WorldState; end: EndReason | null } {
  const spoken = speakInConversation(world, conversationId, speaker, reply.say, reply.generation);
  if (!spoken.ok) return { world, end: "no_reply" };
  const next = recordThought(spoken.value.world, speaker, reply.thought);
  const conversation = next.conversations[conversationId];
  if (reply.endConversation) return { world: next, end: "finished" };
  if (conversation && conversation.lineCount >= (maxTurns ?? maxTurnsFor(conversation))) {
    return { world: next, end: "max_turns" };
  }
  return { world: next, end: null };
}

/** True if a conversation between villagers is ready for its next line: a minute has passed since the last one. */
function isDue(world: WorldState, conversation: Conversation): boolean {
  if (conversation.participants.includes(PLAYER)) return false;
  const last = conversation.turns.at(-1)?.time;
  return (
    last === undefined ||
    toTotalMinutes(world.time) - toTotalMinutes(last) >= CONVERSATION_CONFIG.turnMinutes
  );
}

/**
 * One round of conversation between villagers (specs 158, 159). For every active conversation without the player whose
 * next line is due (a game minute after the last, spec 158), the next speaker (`nextSpeaker`) is asked for a line, all
 * together. Then, in conversation id order: the line is said (a `said` event in the conversation) or, if the model gave
 * nothing usable, the conversation will end with `no_reply`. New lines are checked for claims as usual
 * (`runClaimChecks`, so listeners and overhearers learn valid facts), and last, conversations that are done end:
 * someone chose to, or the line limit was reached. Never throws because of a model failure.
 * Time O(C * cost of a turn) plus one model call per conversation due, plus the claim checks.
 */
export async function runConversationStep(
  world: WorldState,
  brain: Brain,
  options: TurnOptions,
): Promise<WorldState> {
  return onPrivateWorld(world, (ref) => runConversationStepOn(ref, brain, options));
}

/**
 * `runConversationStep` on the live world (spec 201): the lines are asked for from the world as it was, and each is
 * said into the world as it is when the answers come back. A conversation that ended meanwhile (someone left, it went
 * quiet) gets no line. Same cost as `runConversationStep`.
 */
export async function runConversationStepOn(
  ref: WorldRef,
  brain: Brain,
  options: TurnOptions,
): Promise<void> {
  const logger = options.logger ?? createLogger("conversation");
  const world = ref.get();
  const names = buildNames(world, castList(options.cast));
  const due: { conversation: Conversation; speaker: NpcId }[] = [];
  for (const conversation of activeConversations(world)) {
    const speaker = nextSpeaker(conversation);
    const state = speaker === null ? undefined : world.npcs[speaker];
    if (speaker === null || !state || !isDue(world, conversation) || isBusy(state, world.time)) {
      continue;
    }
    due.push({ conversation, speaker });
  }
  if (due.length === 0) return;

  const nearby = nearbyLocations(world);
  const answers = await Promise.all(
    due.map(({ conversation, speaker }) =>
      askTurn(world, conversation, speaker, brain, {
        ...options,
        names,
        priority: options.priority ?? npcPriority(world, speaker, nearby),
      }),
    ),
  );

  const toEnd: { id: ConversationId; reason: EndReason }[] = [];
  for (const [index, { conversation, speaker }] of due.entries()) {
    const answer = answers[index];
    if (!answer) continue;
    const current = ref.get();
    if (current.conversations[conversation.id]?.status !== "active") continue;
    if (!answer.ok) {
      if (answer.error.kind === "deferred") continue;
      logger.warn(
        `${conversation.id}: ${speaker} could not reply (${answer.error.kind}): ${answer.error.message}`,
      );
      toEnd.push({ id: conversation.id, reason: "no_reply" });
      continue;
    }
    const applied = applyLine(current, conversation.id, speaker, answer.value, options.maxTurns);
    ref.set(applied.world);
    if (applied.end !== null) toEnd.push({ id: conversation.id, reason: applied.end });
  }

  await runClaimChecksOn(ref, brain, {
    cast: options.cast,
    signal: options.signal,
    logger,
  });
  let current = ref.get();
  for (const { id, reason } of toEnd) current = endConversation(current, id, reason);
  ref.set(current);
}
