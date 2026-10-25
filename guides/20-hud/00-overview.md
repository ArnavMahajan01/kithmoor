Covers: 273–279
Last updated: 2026-10-23

# The HUD

The [overlay's foundation](../19-ui-foundation/00-overview.md) gave the game a look and pieces to build screens from. This phase builds the first real screen on it: the heads-up display. It shows the game clock, where the player is, the speed controls, the model status dot, an action bar and a pause menu. [Hud](../../src/ui/hud.tsx#Hud) is the component, and it reuses the enamel panels, icons and Fredoka type of the foundation without changing them.

```
 ┌ clock + speed + model dot ┐        ┌ place name ┐                       ┌ toasts ┐
 │ ☀  Day 1 · 07:40          │        │ Village Sq │                       │        │
 │ [1×][2×][4×][⏸] (●)       │        └────────────┘                       └────────┘
 └───────────────────────────┘
                              ┌ [E] [T] [G] [I] [J] ┐  the action bar, bottom centre
                              └─────────────────────┘
```

## Clock and place (273, 274)

The clock reads the newest snapshot (`useSnapshot`): the day, the time as `Day 3 · 07:40`, and an icon for the part of the day ([clockIcon](../../src/ui/hud.tsx#clockIcon): moon, dawn, sun, dusk, using the sim's own day boundaries). The place name comes from the `ready` message, which carries every place's name once, so snapshots stay small. The world state hands the list to the overlay beside the client (`setSimClient(client, ready)`). The name fades in when the player crosses into another place, with the shared motion token, so reduced motion turns the fade off.

## The action bar and shortcuts (275)

The bar shows five actions with their keys: Interact (E), Talk (T), Give (G), Inventory (I), Journal (J). A click or the key does the same thing: it shows a short "not available yet" toast. Nothing opens and nothing is sent to the sim, because the panels and commands belong to later phases. The keys are ignored while a text field has focus, with a modifier held, on a repeat, or while a modal is open. E also stops bubbling, so the world's own interaction listener does not react to the same press twice.

## Pause menu and speed (276, 277)

The buttons 1×, 2× and 4× send `setSpeed`; which one looks pressed comes back from the snapshot, so it shows what the sim is really doing. Esc or the pause button opens the shared [Modal](../../src/ui/components/modal.tsx#Modal): opening sends `pause`, closing sends `resume` only if the game was running before the menu opened, and a menu that was opened on an already-paused game leaves it paused. Save, Load, Settings and Quit to Title are labelled stubs (the same toast). A world that ends disposes its feed, so a late close cannot send `resume` to a stopped client.

## Errors (278)

The feed subscribes to the worker's `error` messages and puts each in the toast stack as a warning: the full message in development, a generic sentence in production, so a private detail never reaches a player.

## The model status dot (279)

A small round indicator beside the speed buttons says whether the language model is reachable and how busy it is. Hover or focus shows the words, for example "qwen2.5:1.5b is busy. 4 waiting, 1 running, calls take about 12 s." Each state also has its own icon, and the dot has a spoken label, so the colour is never the only signal.

| State | Dot | Meaning |
|---|---|---|
| ready | green, check | the model answers, fewer than 3 calls waiting, calls take under 10 s |
| busy | amber, clock | 3 or more calls waiting, or calls take over 10 s on average |
| down | red, alert | the model is not answering (below) |
| checking | grey | a real model, and nothing has answered yet |
| offline | grey | no language model at all: the offline mock brain or a replay |

The rules live in [model-status.ts](../../src/bridge/model-status.ts) as plain functions ([assessModelStatus](../../src/bridge/model-status.ts#assessModelStatus), [shouldProbe](../../src/bridge/model-status.ts#shouldProbe)) so they can be tested with made-up numbers. The worker host posts the result as a `modelStatus` message every 2 seconds (20 steps of its loop), also while paused.

How "not answering" is decided matters, because a villager asks the model only about every 30 game minutes and a quiet village makes no calls. Two signs count:

- The brain queue ([createBrainQueue](../../src/brain/queue.ts#createBrainQueue)) now keeps `unreachableStreak`, the number of calls in a row that failed with `network`, `timeout` or `http`. A call that got an answer, good or bad, resets it. Three in a row is down.
- A health probe: when nothing has succeeded for 30 seconds, and nothing is running, the worker sends the tiny health request that already exists ([checkBrainHealth](../../src/brain/health.ts#checkBrainHealth), at player priority). A failed probe means down until a call succeeds after it. At the start it probes at once, and while down it probes every 10 seconds, so the dot turns green soon after the model comes back.

A single slow call does not turn the dot red: a timeout on a long reply is not proof that the server is gone, and the probe settles it. The offline mock brain is never probed and never shows green, so the dot does not claim a model is running when none is.

The preview page ([npm run ui:preview](../19-ui-foundation/01-components-and-preview.md)) has a section that shows the dot in all five states with made-up numbers.

## Files

| File | Purpose |
|---|---|
| [hud.tsx](../../src/ui/hud.tsx), [styles/hud.css](../../src/ui/styles/hud.css) | The HUD: clock, place, speed, model dot, action bar, pause menu |
| [sim-feed.ts](../../src/ui/sim-feed.ts) | The feed's `setSpeed`, `pause`, `resume`, error toasts and `modelStatus` signal |
| [model-status.ts](../../src/bridge/model-status.ts) | The status schema, thresholds, assess and probe rules, the hover text |
| [worker-host.ts](../../src/bridge/worker-host.ts), [protocol.ts](../../src/bridge/protocol.ts), [sim-client.ts](../../src/bridge/sim-client.ts) | The `modelStatus` message, the probe, `onModelStatus` |
| [queue.ts](../../src/brain/queue.ts) | `unreachableStreak` and `lastSuccessAt` in the queue stats |

## What isn't built

The action bar and the Save, Load, Settings and Quit entries are stubs until the inventory, journal, dialogue, save and settings phases. The dot's thresholds (3 failures, 30 s, 3 waiting, 10 s) are first choices, not measured on a long real run. The cloud brain (phase 32) has no queue numbers yet, so it would show as offline until it is given them.

## Inventory integration (phase 21)

Inventory, Interact and Give now route to [the satchel and item transfers](../21-inventory/00-overview.md). Talk and Journal remain stubs. Escape closes the satchel before opening Pause. The E shortcut still stops duplicate world-key handling, then requests the existing world interaction through the UI port.

Adaptive time (354) displays a padded hint while nearby decisions are delayed. The selected speed uses requestedSpeed when present; renderer snapshots carry the effective speed. The hint disappears on recovery or explicit pause.
