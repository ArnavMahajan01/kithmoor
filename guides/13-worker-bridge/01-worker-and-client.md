# The Worker and the Client

Covers: specs 199–206. Files: [protocol.ts](../../src/bridge/protocol.ts), [render-snapshot.ts](../../src/bridge/render-snapshot.ts), [npc-mind.ts](../../src/bridge/npc-mind.ts), [worker-host.ts](../../src/bridge/worker-host.ts), [sim-worker.ts](../../src/bridge/sim-worker.ts), [sim-client.ts](../../src/bridge/sim-client.ts), [world-ref.ts](../../src/minds/world-ref.ts). Tests: the `*.test.ts` beside each. Last updated: 2026-10-24.

## The messages (spec 199)

Two threads share no memory; they only send each other messages, and a message is copied on the way (the structured clone algorithm), so it must be plain data. [protocol.ts](../../src/bridge/protocol.ts) defines one Zod discriminated union per direction, and the types come from them:

| Main thread → worker (`ToWorker`) | Worker → main thread (`FromWorker`) |
|---|---|
| `init { seed, mystery }`: build the world, once | `ready`: started; the names of places, people and things, which never change |
| `command { command }`: a player command, the sim's own `PlayerCommandSchema` | `snapshot { snapshot }`: what drawing needs, 4 times a second |
| `setSpeed { minutesPerSecond }`: from just above 0 to `MAX_SPEED` (60) | `events { events }`: every new event, oldest first, the sim's own `WorldEventSchema` |
| `pause`, `resume`, `requestSnapshot` | `thinking { npcIds }`: who is waiting on a model call, whenever that changes |
| `save` | `saved { data }`: the world as JSON |
| `load { data }`: answered with an error until phase 25 | `error { message, stopped }`: something went wrong; `stopped` if the loop paused because of it |
| `inspectNpc { npcId }` | `npcMind { npcId, mind }`: that villager's mind, or null |

Both sides parse what they receive (`safeParse`); a message that fails is reported, with each problem as `path: message` (`describeIssues`), and goes no further. Reusing the sim's schemas for commands and events means the protocol can't drift from the sim. The worker and the client each switch over every message type and end with `assertNever` or a `never` check, so a new type is a compile error until both handle it; `protocol.test.ts` keeps one example per type (a mapped type insists on it) and checks each parses and survives a structured clone.

## Starting (spec 200)

[sim-worker.ts](../../src/bridge/sim-worker.ts) is the worker's whole entry: it creates the host, passes it every message, reports anything thrown outside the host's own guards (`error` and `unhandledrejection` on the worker's scope), and calls `host.step()` every 100 ms. Everything else is in [worker-host.ts](../../src/bridge/worker-host.ts), as a plain object, so tests drive it step by step with no real `Worker` and no timer.

On `init`, the host builds the world with `startingWorld(seed, mystery)` (the starter village with the stolen relic), builds the brain with `createBrain` from the env (`mock` by default: no network, so villagers fall back to their routines), and sends `ready`, then the first snapshot. In the walkthrough's run: model `mock`, Day 1 06:00, 10 places, 3 people (Elda, Mara, Tom), 15 things. A second `init`, anything before `init`, or an unknown mystery is answered with an `error`.

## The loop (spec 201)

Each `step` is 100 ms of real time:

1. The player's queued commands are carried out, in the order they came. A `say` while the player is in a conversation is the player's line (`playerSay`), and the villager's answer (`replyToPlayerOn`) runs beside the loop; anything else goes through `applyPlayerCommand`.
2. The clock moves on: `STEP_MS × speed` game milliseconds are added to what is owed, and every whole minute owed is ticked (`tick(world, minutes)`). Counting in whole game milliseconds, not adding 0.1 minutes each step, keeps ten steps exactly one minute (floats would drift to 2.9999 minutes after 30 steps and lose a tick).
3. New events and the thinking set go out.
4. If the game minute is new and no round of model work is running, one starts.
5. Every 250 ms of steps, a snapshot goes out.

**A round of model work** is what the harness does at each stop: `runMindStepOn`, then `runConversationStepOn`, then (every `BACKGROUND_EVERY_MINUTES`, 10 game minutes, as in the harness) `runBackgroundWorkOn`, sending new events after each. It runs beside the loop: the step never awaits it. That is invariant 4, and the test that checks it uses a brain that never answers: after one step three villagers are thinking, and fifty steps later five game minutes have passed and they are still thinking.

**Answers land on the live world.** Because ticks keep changing the world while a call is out, a round can't take a world, await, and return a new one: that world would be from before the wait and would undo every tick since. So each async minds step reads and writes through a `WorldRef` ([world-ref.ts](../../src/minds/world-ref.ts)), a handle with `get()` and `set()` that the host owns. After every await a step reads `ref.get()`, applies its answer in one synchronous stretch, and writes it back; JavaScript runs one thing at a time, so no tick can land in the middle. Each step's details are in its own guide ([the mind loop](../05-npc-decisions/05-the-mind-loop.md), [conversations](../09-npc-conversations/02-turns-and-memories.md), [claims](../08-knowledge/02-checking-claims.md), [the player's reply](../10-player-in-sim/01-commands-and-conversations.md)). In the walkthrough, a brain holds the answers for three game minutes: the clock goes from 06:00 to 06:03 with everyone thinking, the answers then land without moving the clock back, and the villagers say "Morning!" at the next tick, when their plans start.

The world is still never changed in place: `ref.set` swaps in a new world, and `src/sim` stays pure. What the worker can't promise is that two games with the same seed play the same: when an answer arrives depends on the model. The harness, which awaits each step, is still exactly reproducible.

**Speed and pause.** `setSpeed` changes how many game minutes a real second is (1 by default; at 10, ten steps tick 10 minutes). `pause` stops the steps (a round already running finishes and its answers still land); `resume` starts them again. Both send a snapshot straight away.

## The snapshot (spec 203)

[render-snapshot.ts](../../src/bridge/render-snapshot.ts) builds what drawing needs from the world: the time, the speed, whether paused, every villager (place, activity, the walk in progress if any, `thinking`, `talking`), every thing someone standing somewhere could see (`visibleObjectsAt` for each place, so hidden things and things inside closed containers are left out) with only its look-changing properties (`VISUAL_PROPERTIES`: open, lit, wet, broken, dirty), the player (place, activity, walk, inventory, conversation), and the outcome. Names aren't in it; they came once, in `ready`.

Memories, knowledge, relationships and secrets are never in it. For the starter village it is about **1.4 KB** (the spec's limit is 20 KB), so four a second is nothing to copy.

## Events (spec 204)

After each change (a step, a round's part, a reply) the host sends every event after the last one it sent (`eventsAfter`), in one `events` message, oldest first. Nothing is filtered: speech, thoughts (for the inspector), property changes and the rest all go. The event log keeps the last 2000 events, and the host sends after every step, so none is dropped. The test walks the player to the chapel, snuffs out the candle and checks every event number is larger than the one before, with `said`, `thought` and `property_changed` among them.

## A villager's mind (spec 205)

`inspectNpc { npcId }` is answered with `npcMind`: the villager's last thought and intent, today's goals, their `TOP_MEMORIES` (8) memories from the last decision prompt (chronological prompt order), their opinion of the player, and how they feel about each person (trust, affection, note). It is built on request by `inspectNpc` in [npc-mind.ts](../../src/bridge/npc-mind.ts) and never put in a snapshot. The Mind Inspector panel (phase 23) shows it, alongside plan, thinking state, pinned goals and needs. The worker retains recalled prompt memories separately from world state; before a decision or after a dropped memory block the list is empty.

## Errors (spec 206)

Errors never stop the village silently:

- A message that fails validation, or a handler that throws, becomes an `error` message.
- A step that throws (in a command or a tick) is reported and the loop carries on. If steps keep failing with no tick getting through, after `MAX_FAILED_STEPS` (3) the loop pauses itself and says so (`stopped: true`); `resume` tries again.
- A round of model work that throws is reported, and every villager it left marked as thinking is cleared (`finishThinking(…, false)`), so nobody waits forever.
- On the main thread, the client also reports a worker that can't load its script (`onerror`, which rejects `start`) or a message it can't read (`onmessageerror`).

The client logs each one; showing it as a toast waits for the UI.

## The client (spec 202)

[sim-client.ts](../../src/bridge/sim-client.ts) is what the game and the UI will use; it has no Babylon.js in it. `createSimClient()` returns:

- `start({ seed, mystery })`: starts the worker (`new Worker(new URL("./sim-worker.ts", import.meta.url), { type: "module" })`, which Vite turns into its own chunk) and resolves with `ready`;
- `send(command)`, `setSpeed`, `pause`, `resume`, `requestSnapshot`;
- `inspectNpc(npcId)` and `save()`, which resolve with the answer (the worker answers in order, so replies are matched first in, first out);
- `onSnapshot`, `onEvents`, `onThinking`, `onError`, each returning a function that removes the listener;
- `stop()`, which ends the worker and rejects anything still waiting.

Every message from the worker is parsed with `FromWorkerSchema` before a listener sees it. The tests run the client against the real host in the same thread (an "in-process worker" that structured-clones each message, as `postMessage` would).

## Trying it: the worker page

`npm run worker:page` opens [tools/worker-page/](../../tools/worker-page), a dev-only page (never in the production build) that starts the real worker through the client. It logs `ready`, every snapshot (with its size), every event batch and the thinking set to the browser console, and shows the latest snapshot. Buttons pause, resume, change the speed and ask for Mara's mind. In a headless browser it showed the clock moving from 06:03 to 06:07 in four seconds, at about 4 snapshots a second of 1450 bytes each.


## Dialogue integration (phase 22)

Snapshots now optionally include player-facing dialogue, the last 20 heard lines and journal rumors. `createDialogueState` filters these fields. Reply progress runs beside ticks; duplicate sends and stale suggestions are guarded, and Goodbye cancels pending replies. See [dialogue](../22-dialogue/00-overview.md). The earlier 1.4 KB figure predates these additions.
