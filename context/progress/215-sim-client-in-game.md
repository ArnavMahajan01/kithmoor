# 215 — Connect Game to Sim

- **Spec:** [215-sim-client-in-game.md](../feature-specs/14-babylon-bootstrap/215-sim-client-in-game.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- The world state (`src/game/states/world-state.ts`) makes the sim client through `context.createSimClient()`, listens for snapshots (keeps the newest, logs the first) and errors, starts it with `DEFAULT_START` (seed 1, `stolen-relic`) and waits for `ready` before building the scene. If the state is left while the worker starts, it builds nothing.
- The client, `ready`, the newest snapshot and a count live on `WorldServices`, held by the world state (not a global). `exit` removes the listeners, stops the worker and disposes the scene nodes.

## Verified

- Snapshots are received in the world state. Browser console: `[game] sim ready: seed 1, 3 villagers, model mock`, then `[game] first snapshot: day 1`. Test: `world-state.test.ts` steps the real worker host 10 times and sees at least 4 snapshots, the newest on day 1.
- `npm run typecheck`, `npm run lint`, `npm run build` pass; `npm run check` 188 test files, 1,871 tests.

## Notes

- No rendering of sim state (scope limit). In the browser the brain is the `mock` (health check only) unless the build sets `VITE_BRAIN_PROVIDER`.
