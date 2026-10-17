# 211 — Game States

- **Spec:** [211-game-states.md](../feature-specs/14-babylon-bootstrap/211-game-states.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `src/game/states/`: `game-state.ts` (`GameState` with `enter()` / `exit()`, `StateName`, `GameContext`: engine, shared scene, overlay, logger, settings, manifest, asset store, sim client factory, start options, `go`), `state-machine.ts` (`createStateMachine`: one state at a time, logs `enter X` / `exit X`, each switch queued behind the running one so a state can switch from inside its own `enter`; a failing `enter` is logged; `stop()`), and `boot-state.ts`, `loading-state.ts`, `title-state.ts`, `world-state.ts`.
- Flow: boot → loading → world (title is named, not used).
- All states share one scene (the spec allows reuse), so the asset containers loaded in loading outlive it; each state disposes what it added.
- `src/game/assets/instantiate.ts` (`instantiateModel`): a model copy in and out. Copies share the container's materials, which Babylon adds to the scene on instantiation; taking the copy out removes (not disposes) those and disposes anything else it added. The disposal test found this: one material was left in the scene after exit.
- Dev only: F8 toggles the Babylon Inspector (`src/game/dev/inspector.ts`, dynamic import behind `import.meta.env.DEV`).
- `src/game/test-context.ts` (`testGame`, `inProcessWorker`): a `NullEngine` game with the real worker host behind the real client, for tests and walkthroughs.

## Verified

- States start in order (browser console): `[state] enter boot`, `exit boot`, `enter loading`, `exit loading`, `enter world`. `state-machine.test.ts` checks the order, a state that fails to enter, and `stop`.
- Leaving a state disposes its meshes: `world-state.test.ts` checks that after `exit` the scene has 0 meshes, lights, cameras, transform nodes, and no added materials or textures, that the worker was terminated, and that the world can be entered again. In the browser the Inspector opened over the running world with F8 and showed the scene tree (Nodes, Materials, Textures).
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- The Inspector check of an emptied scene was done in the unit test, not by switching states in the browser: there is nothing in the game yet that leaves the world state. The Inspector's own UI logs one harmless console error ("Keyborg instance … disposed incorrectly") when it opens.
