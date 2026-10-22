# The Worker Bridge: Overview

Covers: specs 198–206 (the whole `13-worker-bridge` phase). Folder: [src/bridge/](../../src/bridge). Last updated: 2026-10-21.

## In one paragraph

The game will draw the village in the browser's main thread, but the simulation, the minds and the brain run in a **Web Worker**, a second thread, so the screen never waits on them, least of all on a model call. The **bridge** is the code on both sides of that line. In the worker, a **host** builds the world, runs a **real-time loop** (a 100 ms step; 1 game minute per real second by default) and runs the minds beside the clock, never in its way. It sends the main thread a small **render snapshot** four times a second, every new **event** in batches, and who is **thinking**. On the main thread, a small **sim client** starts the worker, sends **typed messages** (player commands, speed, pause, save, "show me Mara's mind") and checks everything that comes back. Both directions are checked with **Zod**. Nothing here draws anything yet: phase 14 starts the 3D game (Babylon.js) on top of the client.

## The picture

```
 main thread                                              worker thread
 ───────────                                              ─────────────
 game / ui (later)                                        sim-worker.ts: self ⇄ host, setInterval(step, 100 ms)
      │                                                          │
 createSimClient (sim-client.ts)                          createWorkerHost (worker-host.ts)
   start / send / setSpeed / pause / resume                  init: startingWorld + brain ─▶ ready
   inspectNpc / save / requestSnapshot     ── ToWorker ──▶   every step: player commands ─▶ tick(minutes)
   onSnapshot / onEvents / onThinking / onError                ─▶ events ─▶ thinking? ─▶ snapshot (every 250 ms)
        ▲                                                    each new game minute, if none is running, a round
        │                                                      beside the clock, on the live world (WorldRef):
        └───────────────────────── FromWorker ──────────       runMindStepOn ─▶ runConversationStepOn
           every message parsed with FromWorkerSchema            ─▶ runBackgroundWorkOn (every 10 game minutes)
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 198 | The `web-workers` skill: Vite module workers, messages checked both ways, snapshot size, errors | (`.claude/skills/web-workers`) |
| 199 | The protocol: `ToWorkerSchema` and `FromWorkerSchema`, one discriminated union per direction | [01](01-worker-and-client.md) |
| 200 | The worker: `init` builds the world and the brain and answers `ready` | [01](01-worker-and-client.md) |
| 201 | The loop: 100 ms steps, the speed setting, model work beside the clock on the live world | [01](01-worker-and-client.md) |
| 202 | The sim client, and a dev page that logs snapshots (`npm run worker:page`) | [01](01-worker-and-client.md) |
| 203 | The render snapshot: only what drawing needs, at 4 Hz | [01](01-worker-and-client.md) |
| 204 | The event stream: every new event, in order, in batches | [01](01-worker-and-client.md) |
| 205 | `inspectNpc`: one villager's mind, on request | [01](01-worker-and-client.md) |
| 206 | Errors: reported as messages, and the loop keeps going | [01](01-worker-and-client.md) |

## What changed outside the bridge

- **The minds work on a live world.** The harness owns its world and simply awaits each step, so `runMindStep(world) → world` was enough. In the game the clock keeps moving while a call is out, and a world copied before the call would undo every tick since. Each async minds step now has an `…On(ref)` form that reads and writes the world through a `WorldRef` ([the mind loop](../05-npc-decisions/05-the-mind-loop.md)); the old forms wrap it. The same mock runs give the same `hashWorld` before and after (checked with and without the scripted player).
- **Claim checks are safe to run twice at once** ([checking claims](../08-knowledge/02-checking-claims.md)): each line is claimed before its call, and the cursor never skips a line a tick added meanwhile.
- **One starter-world builder.** `createStarterWorld` and `startingWorld` moved from `tools/` to [src/bridge/starting-world.ts](../../src/bridge/starting-world.ts); the tools re-export them ([world state](../02-world-model/06-world-state.md)).

## What isn't built yet

- **Nothing draws.** The 3D game (Babylon.js) comes in phase 14; the UI panels from phase 19. The toast for errors (206) comes with the UI.
- **Loading a save** answers with an error until phase 25 (`save` already returns the world as JSON).
- **No real-model brain in the browser by default.** The worker builds the brain from the env: `mock` (which only answers the health check, so villagers use their fallbacks) unless the build sets `VITE_BRAIN_PROVIDER=ollama` and `VITE_OLLAMA_MODEL` (Ollama then needs `OLLAMA_ORIGINS` for the browser; see the `ollama` skill).
- **No silent-worker watchdog.** The client reports a worker that fails to load or sends a bad message, but not one that simply goes quiet.

## File map

| File | What it does |
|---|---|
| [protocol.ts](../../src/bridge/protocol.ts) | `ToWorkerSchema`, `FromWorkerSchema`, `DEFAULT_SPEED`, `MAX_SPEED`, `describeIssues` |
| [render-snapshot.ts](../../src/bridge/render-snapshot.ts) | `RenderSnapshotSchema`, `buildRenderSnapshot`, `VISUAL_PROPERTIES` |
| [npc-mind.ts](../../src/bridge/npc-mind.ts) | `NpcMindSchema`, `inspectNpc`, `TOP_MEMORIES` |
| [starting-world.ts](../../src/bridge/starting-world.ts) | `createStarterWorld`, `startingWorld` |
| [worker-host.ts](../../src/bridge/worker-host.ts) | `createWorkerHost`: messages, the loop, rounds of model work, errors; `STEP_MS`, `SNAPSHOT_MS`, `BACKGROUND_EVERY_MINUTES`, `MAX_FAILED_STEPS` |
| [sim-worker.ts](../../src/bridge/sim-worker.ts) | The worker's entry: connects the host to `self` and the 100 ms timer |
| [sim-client.ts](../../src/bridge/sim-client.ts) | `createSimClient`: the main thread's API |
| [index.ts](../../src/bridge/index.ts) | What `game` and `ui` import (not the worker's own side) |
| [world-ref.ts](../../src/minds/world-ref.ts) | `WorldRef`, `worldRef`, `onPrivateWorld` |
| [tools/worker-page/](../../tools/worker-page) | `npm run worker:page`: the dev page |

Tests sit next to each file: `protocol.test.ts` (an example of every message, each parsed and handled by a switch), `render-snapshot.test.ts` (under 20 KB, no minds in it), `npc-mind.test.ts`, `worker-host.test.ts` (the loop driven step by step: time moving while calls are pending, answers landing on the live world, the speed, the event order, the inspector, errors) and `sim-client.test.ts` (the client against the real host in this thread).

Phase 18 adds optional `heldObjects` to render snapshots: one directly held, non-hidden item per actor, selected in object-id order, with only visual properties. Carried items remain absent from `objects`. Older snapshots without `heldObjects` are accepted. The [object rendering guide](../18-object-rendering/00-overview.md) explains the hand attachment and icon fallback.
