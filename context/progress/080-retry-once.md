# 080 — One Retry on Invalid Output

- **Spec:** [080-retry-once.md](../feature-specs/04-brain/080-retry-once.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/adapter-base.ts`: `createAdapterBrain(completer, options)` builds a `Brain` from anything that can turn messages into text (a `Completer`). It makes the call, parses the text, and if parsing fails makes **one** more call with the bad reply and a user message holding the validation sentence followed by "Reply with valid JSON only." A second failure returns `invalid_output` (with the raw text). Network, HTTP, timeout and cancel failures are returned at once and never retried.
- Tokens are added across both attempts; `attempts` says 1 or 2.

## Verified

- `adapter-base.test.ts` (16 tests): the retry message, success on the second reply, failure after two bad replies (never a third call), no retry on network/http/timeout, a retry call that fails, and a very long bad reply being shortened.
- `mock.test.ts`: the mock simulates bad-then-good output.
- `npm run check` passes.

## Notes

- The spec says "an added message"; the bad reply itself is also added (as an assistant message, cut to 600 characters) so the model can see what the correction refers to.
- A second failure after the retry's own HTTP/timeout error returns that error, not `invalid_output`.
