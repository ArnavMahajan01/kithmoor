# 201 — Worker Sim Loop

- **Spec:** [201-worker-loop.md](../feature-specs/13-worker-bridge/201-worker-loop.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- The host's `step()` is 100 ms of real time (`STEP_MS`): queued player commands are carried out, `STEP_MS × speed` game milliseconds are added to what is owed and every whole minute is ticked, then new events, the thinking set and (every `SNAPSHOT_MS`) a snapshot go out. Default speed 1 game minute per real second; `setSpeed`, `pause`, `resume`.
- Model work runs beside the clock, never awaited by it: at each new game minute, if no round is running, one starts (`runMindStepOn` → `runConversationStepOn` → every `BACKGROUND_EVERY_MINUTES` (10) `runBackgroundWorkOn`, as the harness does at each stop). A player `say` in a conversation runs `replyToPlayerOn` beside the loop.
- **The live world.** A step that returns a world copied before its model call would undo every tick since. New `src/minds/world-ref.ts` (`WorldRef`, `worldRef`, `onPrivateWorld`), and `…On(ref)` forms of every async minds step the loop runs: `runMindStepOn`, `runConversationStepOn`, `replyToPlayerOn`, `runClaimChecksOn`, `runReflectionsOn`, `runImportanceScoringOn`, `runBackgroundWorkOn`. After each await they read `ref.get()` and write back in one synchronous stretch. The old `(world) => world` functions wrap them with a private handle.
- `runClaimChecksOn` claims each event (moves the cursor to it) before its call, so two runs at once never check a line twice, and at the end stops the cursor before any `said` line it never looked at (one a tick added during a call), instead of jumping to the last event.
- `runConversationStepOn` and `replyToPlayerOn` skip a conversation that ended while the call was out.

## Verified

- `worker-host.test.ts`: with a brain that never answers, one step marks villagers thinking and 50 more steps move the clock exactly 5 minutes with them still thinking (game time advances while model calls are pending); with a gated brain, 3 minutes pass, then the answers land without moving the clock back and the villagers speak at the next tick; speed 10 ticks 10 minutes a real second; pause stands still; 4 snapshots a real second; a player talks to a villager and gets the mock's reply.
- In the browser: the page's clock went from 06:03 to 06:07 in 4 real seconds.
- Harness unchanged: mock runs before and after the minds change give the same `finalHash` (`1240adf962926c`, seed 5, 4 days, 440 calls; `046e01d67cc3cb`, seed 2 with the ask-everyone player, solved, 290 calls). All 701 minds and tools tests pass.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- First version added 0.1 minutes per step as a float: 30 steps came to 2.9999 minutes and lost a tick. Now counted in whole game milliseconds.
- The game (unlike the harness) isn't reproducible run to run: when an answer arrives depends on the model.
