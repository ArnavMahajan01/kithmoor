# 199 — Worker Protocol Types

- **Spec:** [199-protocol-types.md](../feature-specs/13-worker-bridge/199-protocol-types.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- `src/bridge/protocol.ts`: `ToWorkerSchema` (`init`, `command`, `setSpeed`, `pause`, `resume`, `requestSnapshot`, `save`, `load`, plus `inspectNpc` from 205) and `FromWorkerSchema` (`ready`, `snapshot`, `events`, `thinking`, `error`, `saved`, plus `npcMind` from 205), each a Zod discriminated union; `ToWorker` / `FromWorker` types inferred from them. Payloads reuse the sim's schemas (`PlayerCommandSchema`, `WorldEventSchema`, `GameTimeSchema`, id schemas). `DEFAULT_SPEED` 1, `MAX_SPEED` 60 game minutes per real second. `describeIssues` for readable errors.
- `ready` carries the names that never change (places, people, things), so snapshots leave them out. `error` has `stopped` (did the loop pause because of it).
- `src/bridge/index.ts` exports what `game` and `ui` will import (protocol, snapshot, mind view, client), not the worker's own side.

## Verified

- `protocol.test.ts`: an example of every message type in each direction, required by a mapped type (a new type fails to compile without one); each parses, survives `structuredClone`, and is handled by a switch ending in `assertNever` (the exhaustive switch tests). Unknown types, extra fields, bad ids and out-of-range speeds are refused.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- `load` is in the protocol but answered with an error until phase 25 (save schema and validation). `save` returns the world as JSON.
