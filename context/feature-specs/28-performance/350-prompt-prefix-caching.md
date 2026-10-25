# 350 — Prompt Prefix Caching

Reuse the static part of prompts.

## Implementation

1. Order prompt blocks static → dynamic (system, world rules, persona first).

2. For llama.cpp/Ollama, keep models loaded (`keep_alive`) and prefer per-NPC stable prefixes so the KV cache is reused.

## Scope Limits

- no custom cache server

## Check When Done

- measured latency drops on repeat calls (record numbers)
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
