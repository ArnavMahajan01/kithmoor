# 079 — Parse and Validate Output

- **Spec:** [079-parse-validate.md](../feature-specs/04-brain/079-parse-validate.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/parse.ts`: `parseModelOutput(raw, schema)` returns a `Result`. It drops `<think>…</think>` blocks, starts at the first `{`, stops at the matching `}` (so code fences, leading chatter and trailing text are skipped; braces inside JSON strings are handled), runs `JSON.parse`, then `schema.safeParse`.
- Errors are one short readable sentence (no JSON object / cut off / not valid JSON / does not match, naming up to three fields), written so they can be sent back to the model as the retry message. No repair calls.

## Verified

- `parse.test.ts` (13 tests): fenced JSON, chatter before, trailing text, braces and quotes inside strings, a thinking block, defaults/transforms, and each failure message including a schema mismatch.
- `npm run check` passes.

## Notes

- The `<think>` handling is a small addition for reasoning models, whose thinking can contain braces.
