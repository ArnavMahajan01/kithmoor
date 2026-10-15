import { PLAYER, type ActorId } from "@sim/actors";
import type { Turn } from "@sim/conversation/types";
import type { NameLookup } from "@sim/perception-text";
import { block, quotePlayerText } from "../helpers";

// The parts of a turn prompt that only a conversation has: what is on the villager's mind, and the lines so far.

/** The most recent lines shown in a turn prompt (spec 157). */
export const RECENT_TURNS_SHOWN = 6;

/**
 * "On your mind" (spec 161): the memories picked when the villager joined, as things they might bring up, never must.
 * "" when there are none. O(T).
 */
export function onYourMindBlock(topics: readonly string[]): string {
  if (topics.length === 0) return "";
  return block("On your mind", [
    ...topics.map((topic) => `- ${topic}`),
    "You may bring these up if it fits, or not at all.",
  ]);
}

/**
 * The last `RECENT_TURNS_SHOWN` lines, oldest first, one per line: "- Tom: "Morning."". The villager's own lines read
 * "You". The player's words are only ever inserted through `quotePlayerText` (invariant 8); everyone else's are a JSON
 * string, so no line can add instructions or break out of its quotes. "(nothing yet)" before the first line. O(T).
 */
export function conversationSoFarBlock(
  turns: readonly Turn[],
  self: ActorId,
  names: NameLookup,
): string {
  const recent = turns.slice(-RECENT_TURNS_SHOWN);
  const lines = recent.map((turn) => {
    const who = turn.speaker === self ? "You" : capitalize(names.actors[turn.speaker] ?? "someone");
    const said = turn.speaker === PLAYER ? quotePlayerText(turn.text) : JSON.stringify(turn.text);
    return `- ${who}: ${said}`;
  });
  return block("The conversation so far", lines.length > 0 ? lines : ["(nothing yet)"]);
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
