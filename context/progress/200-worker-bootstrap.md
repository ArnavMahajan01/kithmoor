# 200 — Sim Worker Bootstrap

- **Spec:** [200-worker-bootstrap.md](../feature-specs/13-worker-bridge/200-worker-bootstrap.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- `src/bridge/worker-host.ts`: `createWorkerHost({ post, createBrain?, startingWorld?, tick?, logger? })`, a plain object (`receive`, `step`, `reportError`, `idle`, `world`) holding everything the worker does, so tests drive it without a real `Worker`. On `init`: the world from `startingWorld(seed, mystery)`, the brain from `createBrain(loadEnv())` (`mock` by default in the browser), then `ready` and a first snapshot. Every incoming message is parsed with `ToWorkerSchema`; a bad one, one before `init`, a second `init` or an unknown mystery is answered with an `error`.
- `src/bridge/sim-worker.ts`: the worker entry; wires the host to `self` (messages, `error`, `unhandledrejection`) and a 100 ms `setInterval`.
- `src/bridge/starting-world.ts`: `createStarterWorld` and `startingWorld` moved here from `tools/shared/starter-world.ts` and `tools/sim-cli/runner.ts` (both now re-export), so the game and the tools build the same world from one place.

## Verified

- `worker-host.test.ts` (start): `ready` first with the right names and model, then a snapshot, every posted message valid against `FromWorkerSchema`; bad messages and a second `init` reported without crashing.
- In a real browser (headless Brave against `npm run worker:page`'s dev server): the console showed `[bridge] brain ready: provider mock, model mock` from the worker, then `ready` on the page.
- `npm run typecheck`, `npm run lint`, `npm run build` pass. A one-off build of the dev page showed the worker as its own chunk (`sim-worker-*.js`, 256 KB) loaded with `new Worker(new URL(...))`.
- Harness unchanged by the move: same `finalHash` for a mock run before and after.
