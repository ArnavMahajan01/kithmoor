import { RECENT_INTENTS_MAX, type NpcState } from "@sim/npc-state";
import { normalizeName } from "../resolve-names";

// Stopping a villager from doing the same thing forever. There is no hard block: after the same intent three times in
// a row, the next prompt says so, and the villager decides what to do about it.

/** The notice added to the next prompt. */
export const REPEAT_WARNING = "You have been doing this for a while.";

/** Intents compare ignoring case, spacing, and a leading "the". O(length). */
const sameIntent = (a: string, b: string): boolean => normalizeName(a) === normalizeName(b);

/** The intent history after adding `intent`: the most recent `RECENT_INTENTS_MAX`, oldest first. O(1). */
export function rememberIntent(recent: readonly string[], intent: string): string[] {
  return [...recent, intent].slice(-RECENT_INTENTS_MAX);
}

/** True when the last three intents are all the same one. O(1). */
export function isRepeating(state: Pick<NpcState, "recentIntents">): boolean {
  const [first, ...rest] = state.recentIntents;
  return (
    state.recentIntents.length === RECENT_INTENTS_MAX &&
    first !== undefined &&
    normalizeName(first) !== "" &&
    rest.every((intent) => sameIntent(first, intent))
  );
}
