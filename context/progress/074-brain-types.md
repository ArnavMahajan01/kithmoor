# 074 — Brain Interface

- **Spec:** [074-brain-types.md](../feature-specs/04-brain/074-brain-types.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/types.ts`: `Priority` (`player`, `near`, `far`, `background`, most urgent first) with `PRIORITIES` and a Zod schema, `ChatMessage`, `TokenCounts`, `ThinkRequest<T>`, `ThinkSuccess<T>`, `ThinkResult<T>` (a `Result`), and `Brain` with the single method `think`.
- `src/brain/errors.ts`: `BrainError`, a plain-data error with nine closed kinds (`network`, `http`, `timeout`, `aborted`, `bad_response`, `invalid_output`, `config`, `replay_mismatch`, `internal`), its Zod schema, and small helpers (`brainError`, `abortError`, `describeBrainError`). The spec needs this type for 076 and 090 without defining it.
- `src/brain/index.ts` re-exports everything public.
- Beyond the spec's list: the request has an optional `promptVersion` (the call log needs it), and a success carries the `model` that answered and the number of `attempts`.

## Verified

- `index.test.ts` (4 tests) checks the exports exist and have the right types, that priorities are ordered most urgent first, and that Node-only code is not exported from the index.
- `errors.test.ts` (8 tests): the error builder, its schema, and telling a timeout from a cancel by the abort signal's reason.
- `npm run check` passes.
