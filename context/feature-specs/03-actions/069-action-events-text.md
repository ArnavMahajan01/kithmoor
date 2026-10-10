# 069 — Events to Text

Readable lines for transcripts and memories.

## Implementation

1. Add `describeEvent(event, names, viewpoint)` in `src/sim/event-text.ts`.

2. Viewpoint changes wording: "You picked up the rope" vs "Tom picked up the rope".

3. Snapshot test for every event type.

## Scope Limits

- no model paraphrasing

## Check When Done

- every event type has a description
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
