# 077 — Zod to JSON Schema

Turn output schemas into JSON Schema for constrained decoding.

## Implementation

1. Add `toJsonSchema(schema)` in `src/brain/schema.ts` using Zod's built-in JSON Schema export (or `zod-to-json-schema` if the installed Zod lacks it).

2. Strip features local model servers do not support (e.g. `$ref`) and document which ones in a comment.

## Scope Limits

- no adapter changes

## Check When Done

- the decision schema converts without errors
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
