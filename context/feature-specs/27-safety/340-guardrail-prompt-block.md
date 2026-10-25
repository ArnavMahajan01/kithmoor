# 340 — Guardrail Prompt Block

Every NPC prompt carries the same rules.

## Implementation

1. Add `guardrailBlock()` to all character prompts: stay in the world's setting, no explicit sexual content, no real-world hate or instructions for harm, refuse in character.

2. Bump all character prompt versions.

## Scope Limits

- keep it short (≤60 words)

## Check When Done

- snapshots include the block
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
