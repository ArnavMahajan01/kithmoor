# 079 — Parse and Validate Output

Never trust the model's JSON.

## Implementation

1. Add `parseModelOutput(raw, schema)` in `src/brain/parse.ts`.

2. Strip code fences and leading text before the first `{`.

3. `JSON.parse` then `schema.safeParse`; return a `Result` with a readable error.

## Scope Limits

- no repair calls here

## Check When Done

- tests cover fenced JSON, trailing text, and a schema mismatch
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
