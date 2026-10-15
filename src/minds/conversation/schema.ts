import { z } from "zod";

// The exact JSON a villager returns for one line of a conversation (spec 157), and for a reply to the player (spec 167).
// There is no plan: bodies stay still while people talk. Like every model answer, it is a proposal: the line goes into
// the world through `speakInConversation`, and an offer is only carried out if the villager really holds the thing.

export const TURN_SAY_MAX_CHARS = 240;
export const TURN_THOUGHT_MAX_CHARS = 120;
export const OFFER_MAX_CHARS = 60;

export const TurnReplySchema = z.strictObject({
  say: z
    .string()
    .trim()
    .min(1)
    .max(TURN_SAY_MAX_CHARS)
    .describe("what you say next, one or two sentences"),
  endConversation: z.boolean().describe("true if you want this to be your last line"),
  thought: z
    .string()
    .trim()
    .min(1)
    .max(TURN_THOUGHT_MAX_CHARS)
    .describe("what you privately think, in one short sentence"),
});
export type TurnReply = z.infer<typeof TurnReplySchema>;

export const PlayerReplySchema = TurnReplySchema.extend({
  offer: z
    .string()
    .trim()
    .min(1)
    .max(OFFER_MAX_CHARS)
    .nullable()
    .optional()
    .describe("the name of something you carry that you hand to the newcomer now, or null"),
});
export type PlayerReply = z.infer<typeof PlayerReplySchema>;
