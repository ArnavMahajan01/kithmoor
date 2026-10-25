import { checkBlocklist } from "./blocklist";
import type { FilterVerdict } from "./types";
export const PLAYER_INPUT_BLOCKED = "Your character wouldn't say that.";
/** First pass before a caller submits a player's spoken line to the deterministic simulation. */
export function checkPlayerInput(text: string): FilterVerdict {
  const verdict = checkBlocklist(text);
  return verdict.allowed ? verdict : { ...verdict, replacement: PLAYER_INPUT_BLOCKED };
}

export const INPUT_CHECK_UNAVAILABLE = "Conversation checks are unavailable. Please try again.";
export function isInputRefusal(message: string): boolean {
  return message === PLAYER_INPUT_BLOCKED || message === INPUT_CHECK_UNAVAILABLE;
}
