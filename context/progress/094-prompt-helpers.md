# 094 — Prompt Building Helpers

- **Spec:** [094-prompt-helpers.md](../feature-specs/05-npc-decisions/094-prompt-helpers.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/prompts/helpers.ts`: `block(title, lines)` makes `## Title` plus the lines (blank lines dropped; empty string if nothing is left); `joinBlocks` joins non-empty sections.
- `quotePlayerText(text)` wraps text in `<player_text>…</player_text>` as one JSON string with every `<` and `>` written as `\u003c` / `\u003e` (and the line separators escaped), cut to 500 characters. The text can never contain the closing delimiter, a new line, or a quote that ends the string early.

## Verified

- `helpers.test.ts` (9 tests). The spec's check: a player string containing the closing delimiter, new lines, quotes, and backslashes cannot break out of the quote (one open, one close, nothing after, no raw newline, and the inside decodes back to the original text). Also round trips, the 500-character cut, and not splitting an emoji.
- `npm run check` passes.

## Notes

- Villagers also hear speech through `renderPerception`, which already quotes speech as a JSON string on one line; `quotePlayerText` is for the player's own text going into prompts directly, in later phases.
