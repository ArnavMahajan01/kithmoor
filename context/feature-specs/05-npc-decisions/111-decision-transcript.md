# 111 — Decision Transcript Lines

Make decisions readable in the harness.

## Implementation

1. Extend `describeEvent` for `thought` events with thought, intent, and plan steps on indented lines.

2. Mark mapped steps with ✓ and rejected/unmapped with ✗ and the reason.

## Scope Limits

- no colors here (harness adds them)

## Check When Done

- snapshot test of a sample decision
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
