# 175 — Culprit Guardrails

The culprit shouldn't confess on day one or act randomly guilty.

## Implementation

1. Mara's secret is `will_lie`; add a pinned goal "Keep the relic safe until you decide what's right."

2. Add a persona note that she feels guilt, which grows when trusted villagers ask her directly.

## Scope Limits

- no code-forced dialogue

## Check When Done

- snapshot test shows the deny/deflect instruction in Mara's decision and reply prompts
- no-confession-on-day-1 is measured later by the phase 0 gate
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
