# 030 — Starter Village Locations

The phase 0 village as data.

## Implementation

1. Create `src/content/locations.ts` with these locations:
   - `loc:square`, `loc:tavern`, `loc:river`, `loc:well`, `loc:chapel`, `loc:farm`, `loc:forest-edge`
   - `loc:cottage-mara`, `loc:cottage-tom`, `loc:cottage-elda`

2. Give each a one-sentence description a villager would recognize.

3. Add edges with travel minutes (5–20) so every place is reachable.

4. Validate the data with the sim schemas in a test.

## Scope Limits

- exactly these 10 locations for now
- no objects yet

## Check When Done

- the graph builds without errors
- every location is reachable from `loc:square`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
