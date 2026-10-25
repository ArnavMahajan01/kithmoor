# 339 — Model-Based Moderation Adapter

Second pass using a moderation model.

## Implementation

1. Add a `ContentFilter` that calls a moderation-capable model (local guard model via Ollama or the cloud provider's moderation endpoint), behind config.

2. Run only on player input and NPC replies to the player (not every villager line).

## Scope Limits

- off by default in dev

## Check When Done

- mock tests for allow/block
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
