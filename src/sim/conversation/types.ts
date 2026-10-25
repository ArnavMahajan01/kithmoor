import { GenerationSchema } from "@shared/generation";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { ConversationId } from "@shared/ids";
import { ActorIdSchema } from "../actors";
import { GameTimeSchema } from "../clock";
import { LocationIdSchema } from "../locations";

// A conversation between villagers, or between a villager and the player (spec 155). It is plain data in the world
// (`WorldState.conversations`). While it is active, it holds the lines said so far; when it ends, the lines are cleared
// (they stay in the event log as `said` events) and only who, where, how long, and why it ended are kept.

/**
 * Why a conversation ended (spec 159):
 * - `finished`: a participant chose to end it;
 * - `max_turns`: it reached the line limit;
 * - `left`: a participant walked away or is no longer there;
 * - `interrupted`: someone outside it spoke to or handed something to a participant;
 * - `idle`: nobody said anything for a while;
 * - `no_reply`: the model gave no usable line for a villager.
 */
export const END_REASONS = [
  "finished",
  "max_turns",
  "left",
  "interrupted",
  "idle",
  "no_reply",
] as const;
export const EndReasonSchema = z.enum(END_REASONS);
export type EndReason = z.infer<typeof EndReasonSchema>;

export const TurnSchema = z.strictObject({
  speaker: ActorIdSchema,
  generation: GenerationSchema.optional(),
  /** The words as said (the player's raw text; prompts quote it with `quotePlayerText`). */
  text: z.string().min(1),
  time: GameTimeSchema,
  /** The `said` event of this line. */
  eventId: idSchema("evt"),
});
export type Turn = z.infer<typeof TurnSchema>;

export const ConversationSchema = z.strictObject({
  id: idSchema("conv"),
  replyPending: z.boolean().optional(),
  pendingOffer: z
    .strictObject({
      npcId: idSchema("npc"),
      objectId: idSchema("obj"),
      endsConversation: z.boolean(),
    })
    .optional(),
  /** Who is in it, in the order they joined: the one who started it first. At least two, all different. */
  participants: z.array(ActorIdSchema).min(2),
  locationId: LocationIdSchema,
  startedAt: GameTimeSchema,
  /** The lines so far, oldest first. Emptied when it ends (the `said` events keep them). */
  turns: z.array(TurnSchema),
  /** How many lines were said in all; unlike `turns`, kept after it ends. */
  lineCount: z.number().int().nonnegative(),
  status: z.enum(["active", "ended"]),
  /** Set once it has ended. */
  endReason: EndReasonSchema.optional(),
  endedAt: GameTimeSchema.optional(),
  /**
   * For each villager in it, up to two short memories about other people, picked when they joined, so they have
   * something to talk about (spec 161). Shown as "On your mind"; never forced into the conversation.
   */
  onYourMind: z.record(z.string(), z.array(z.string().min(1))),
});
export type Conversation = z.infer<typeof ConversationSchema>;

/** Every conversation, active and ended, by id. */
export type Conversations = Readonly<Partial<Record<ConversationId, Conversation>>>;
