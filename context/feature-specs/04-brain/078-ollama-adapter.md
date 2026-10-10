# 078 — Ollama Adapter

The dev brain.

## Implementation

1. Create `src/brain/adapters/ollama.ts` implementing `Brain` via the OpenAI-compatible client pointed at `OLLAMA_URL/v1`.

2. Pass the JSON schema as the structured output format.

3. Read the model name from env.

## Scope Limits

- no fallbacks to other providers

## Check When Done

- a manual script `tools/brain-ping.ts` gets a valid JSON reply from a local Ollama
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
