# 264 — UI Access to the Sim Client

- Spec: [264-ui-sim-bridge.md](../feature-specs/19-ui-foundation/264-ui-sim-bridge.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`src/ui/sim-feed.ts` (`createSimFeed`: the newest snapshot and the thinking set as signals, event listeners, `send`, `dispose`) and `src/ui/sim-context.tsx` (a Preact context and the hooks `useSnapshot`, `useSimEvents(filter, limit)`, `useSimFeed` and `useSend`). `mountUi(...).setSimClient` hands the overlay the client; the world state calls it through `GameUiLink` once the sim is ready. A development-only `DebugClock` shows the game time. `src/ui` imports sim code as types only.

## Verified

- ✅ A debug component shows the game time: in the running game the top-left panel read "Day 1, 06:05" from the live worker's snapshots (screenshot inspected); `sim-context.test.tsx` also checks it updates on each snapshot.
- ✅ No direct worker access from components: they only use the hooks, and the boundary lint rule passes.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.
