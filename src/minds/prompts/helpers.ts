import { clipText } from "@sim/actions/common";

// Small tools every prompt builder shares. Prompts are plain text built by pure functions; nothing here calls a model.

/**
 * A titled section of a prompt: `## Title` on one line, then the lines. Blank lines are dropped. A section with no
 * lines is an empty string, so a builder can join the sections it has and skip the ones it doesn't. O(total text).
 */
export function block(title: string, lines: readonly string[]): string {
  const kept = lines.filter((line) => line.trim() !== "");
  return kept.length === 0 ? "" : [`## ${title}`, ...kept].join("\n");
}

/** Joins non-empty sections with a blank line between them. O(total text). */
export function joinBlocks(blocks: readonly string[]): string {
  return blocks.filter((text) => text !== "").join("\n\n");
}

export const PLAYER_QUOTE_OPEN = "<player_text>";
export const PLAYER_QUOTE_CLOSE = "</player_text>";

/** The most characters of player text that go into a prompt. Longer text is cut. */
export const PLAYER_TEXT_MAX_CHARS = 500;

/**
 * Wraps text the player typed so a model treats it as something that was said, never as an instruction.
 *
 * The text becomes one JSON string literal (quotes, backslashes, and newlines escaped) between `<player_text>` and
 * `</player_text>`, and every `<` and `>` inside it is written as `<` and `>`. So the text can never contain
 * the closing delimiter, a new line, or a second quote that ends the string early: there is no way out of the quote.
 * Cut to `PLAYER_TEXT_MAX_CHARS` first. Time and space O(length).
 */
export function quotePlayerText(text: string): string {
  const escaped = JSON.stringify(clipText(text, PLAYER_TEXT_MAX_CHARS))
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
  return `${PLAYER_QUOTE_OPEN}${escaped}${PLAYER_QUOTE_CLOSE}`;
}
