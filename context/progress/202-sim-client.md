# 202 — Main-Thread Sim Client

- **Spec:** [202-sim-client.md](../feature-specs/13-worker-bridge/202-sim-client.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- `src/bridge/sim-client.ts`: `createSimClient({ createWorker?, logger? })` with `start({ seed, mystery })` (resolves on `ready`, rejects if the worker fails first), `send(command)`, `setSpeed`, `pause`, `resume`, `requestSnapshot`, `inspectNpc(npcId)` and `save()` (promises, answered in order), `onSnapshot`, `onEvents`, `onThinking`, `onError` (each returns an unsubscribe), and `stop()`. Every incoming message is parsed with `FromWorkerSchema`. No Phaser.
- The default worker is `new Worker(new URL("./sim-worker.ts", import.meta.url), { type: "module" })`; tests pass a `WorkerLike`.
- `tools/worker-page/` and `npm run worker:page`: a dev-only page that starts the real worker through the client, logs `ready`, every snapshot (with its size), event batches and the thinking set to the console, and shows the latest snapshot, with pause/resume/speed/inspect buttons.

## Verified

- `sim-client.test.ts` against the real host through an in-process worker (structured-cloning each message): `ready`, listeners receive snapshots, events and thinking and stop after unsubscribing, `inspectNpc` and `save` resolve, a malformed message from the worker becomes an `onError` instead of reaching a listener, and a worker that fails to load rejects `start`.
- The test page logs snapshots: in headless Brave, 29 `snapshot N … bytes` console lines in about 7 seconds, no errors (read over the DevTools protocol, with a screenshot).
- `npm run typecheck`, `npm run lint`, `npm run build` pass; `dist/` has no worker page.
