# 147 — Claim Extraction Prompt

Map speech to facts.

## Implementation

1. Prompt `claims@1`: the spoken line, speaker name, and candidate facts (mystery facts + facts about present subjects, ≤15).

2. Return matching fact ids, or `null` with the statement for claims that match none.

3. Run at `background` priority after each `said` event that mentions a subject of any fact (cheap keyword prefilter in code).

## Scope Limits

- no validation yet

## Check When Done

- small talk never triggers a claim call
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
