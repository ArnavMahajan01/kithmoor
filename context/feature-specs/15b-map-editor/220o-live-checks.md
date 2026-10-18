# 220o — Live Checks

The editor tells you what is wrong while you work, and the same checks run from the command line.

## Implementation

1. Move the map rules into shared code (`src/game/map/checks/`) that runs in Node and in the editor:
   - the scene conventions (217): counts, names, spacing, zones not overlapping
   - links to content: unknown ids, locations without zones
   - paths against the content's location edges, and walking times
   - buildings overlapping, items floating or buried
   - the scene triangle total against the budget, models over their category budget
   - models with no credit

2. A Problems panel: errors and warnings, updated within a second of an edit. Clicking one selects what it is about; easy ones have a fix button (drop to ground, add a missing anchor).

3. Saving is allowed with problems, and they are listed. `npm run map:check` runs the same checks on the layout file and fails on errors.

## Scope Limits

- no automatic fixing beyond the fix buttons

## Check When Done

- each rule has a test with a passing and a failing layout; `npm run map:check` passes on the village layout
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
