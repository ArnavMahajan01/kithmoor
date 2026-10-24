# The Dev Viewer (the browser page)

Covers: specs 052d, 052e, 056b, 061b, 070b. Folder: [tools/viewer/](../../tools/viewer). Run it with `npm run viewer`. Last updated: 2026-10-18.

## What it is, and what it is not

A **temporary, developer-only web page** that draws the world model so you can *see* it instead of reading text. It lets you step time, click villagers, look at what they would see and hear, and poke the world.

It is **not the game's UI**. The real game screen (Babylon.js for the 3D village, Preact for panels) comes much later and talks to the simulation through a Web Worker. Nothing here is reused by it. The viewer imports the sim **directly**, which is fine for a debugging page and is why it will be thrown away.

It is a separate HTML page that the production build never includes (checked: `npm run build` produces no viewer files).

## Running it

```
npm run viewer
```

This starts the Vite dev server and opens `/tools/viewer/index.html`. (`npm run viewer:ollama` does the same with Ollama running beside it, and stops Ollama when you stop the viewer. The viewer doesn't use the model yet; see [trying it out](../04-brain/07-trying-it-out.md).) Options through the address bar: `?seed=42` picks the starting world (any whole number; default 42). Pressing Reset with a new seed updates the address, so a reload keeps it.

**It updates when you edit code.** While the dev server runs, saving any file in `src/sim`, `src/content`, `src/shared`, or `tools/viewer` reloads the page automatically. The world starts again from the seed on each reload (it does not remember how far you stepped).

New sim features do not get buttons automatically. The due list and the invariant panel adapt on their own, and a new event type only needs a sentence added in `describeEvent` (the compiler insists), but a brand-new action needs a small addition to the viewer ([how, below](#adding-a-new-button)).

## What you see

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Kithmoor world viewer (dev tool)                                             │
│ Day 1, 06:00 (dawn)  [+1][+10][+30][+60] minutes        Seed [42] [Reset]    │  ← header
├──────────────────────────────────────────────────────────────────────────────┤
│ (a yellow bar with the result of your last action appears here)              │  ← notice
├───────────────────────────────────────┬──────────────────────────────────────┤
│                                       │  Villager (inspector)                │
│        THE MAP                        │   [Elda] [Mara] [Tom]                │
│  places as boxes, paths as lines      │   facts · would see and hear now     │
│  with minutes, villagers as           │   last look · controls               │
│  coloured initials                    ├──────────────────────────────────────┤
│                                       │  Due to think                        │
│                                       │  Recent events                       │
│                                       │  Invariants                          │
└───────────────────────────────────────┴──────────────────────────────────────┘
```

### The map

- **Places** are 120×40 boxes with the place name and "N visible" (how many objects can be seen there). Indoor places are tinted. Hover a place to see the names of the visible objects.
- **Paths** are lines; the small badge on each is the walking time (`8m`).
- **Villagers** are coloured circles with their initial, drawn under the place they are at. Each villager keeps their own colour. The **player** is a dark circle (the player is not clickable).
- **Click a villager** to select them; the selected one gets a dark ring.
- The positions are set in [layout.ts](../../tools/viewer/layout.ts). They belong to the viewer; the sim has no coordinates. A place without a set position is placed on a circle around the middle, so new content still shows up.

### The header

- The **clock** shows the day, time and part of the day.
- **+1 / +10 / +30 / +60** advance the clock by that many minutes using the real `tick`.
- **Seed + Reset** start a fresh world from the seed.

### The inspector (right side, top)

Pick a villager with the buttons, or click them on the map. It shows:

| Row | Meaning |
|---|---|
| Role, Place | From their profile and state |
| Doing | Their activity, and "busy until …" if they are mid-action |
| Energy / hunger, Mood | From `NpcState` |
| Next think | When they're next due, and "(due now)" if so |
| Carrying | What they hold |
| **Would see and hear now** | Exactly the text a prompt would get (`renderPerception`). It does **not** mark anything as heard, so it never changes the world by being displayed |
| **Last look** | What they saw and heard the last time you pressed **Look** |

The pickers in the controls below are filled from the same surroundings: *Pick up* lists what is visible where they are, *Drop* and *Give* list what they carry, *Drop into* lists the containers they could use, and *Give to* lists who else is here. A picker with nothing to choose says so and its button is turned off.

### The controls (inspector, bottom)

All act on the **selected** villager.

| Control | What it does | Real or hand edit |
|---|---|---|
| **Look** | The villager looks around: `perceive`, then `markPerceived`. Press it twice: the second time says "You heard: nothing" | Real sim functions |
| **Schedule think** + reason | `scheduleNextThink` with `thought`, `plan_finished`, `spoken_to`, or `interrupted` | Real |
| **Pick up** + object | The villager picks up something visible where they are (`execPickUp`); busy for a minute | Real sim function |
| **Drop** + object + "into" | Puts a carried thing on the ground or into a container (`execDrop`). Containers show "(closed)" where they are | Real |
| **Give** + object + person | Hands a carried thing to someone here (`execGive`) | Real |
| **Use** + object + "on" | The real `use` action: use an object on nothing (the place), another object, someone here, or yourself. The rules decide what happens; if none fits you see "Nothing happens." | Real |
| **Say** + text + "to" | The real `say` action: a `said` event that villagers there hear on their next look; busy for a minute. Pick a person in "to" and it interrupts them (e.g. cuts their wait short) | Real |
| **Wait** + minutes + label | The real `wait` action (`execWait`): busy for that long (5–240 minutes) with the label as their activity | Real |
| **Walk to** + place | The villager sets off with the real `move_to` action (`execMoveTo`). They stay where they are until the minutes pass; step time and watch them arrive. A refusal shows the world's message, e.g. "Mara: You are already at Mara's Cottage." | Real sim function |
| **Teleport here** + place | Puts the villager at that place instantly | **Dev edit**: for setting up a scene |
| **Queue the button above as a plan step** (checkbox) + **Clear plan** | With the box ticked, the action buttons (Walk to, Pick up, Drop, Give, Use, Say, Wait) add a step to the villager's plan (up to 5) instead of doing it now. Stepping the clock runs the plan. The plan is listed in the table as numbered steps | Real sim functions |

Every button above goes through the action executor, so a refusal is also recorded in the log as an `action_rejected` event, and speaking to someone can interrupt them ([executor and plans](../03-actions/06-executor-and-plans.md)).

**Teleport is the only "dev edit" left.** It exists to set up a scene without waiting for a walk. Everything else is a real action, including unlocking and opening the reliquary (use the key on it, then use the reliquary).

### The panels

- **Due to think**: who `dueThinkers` returns right now.
- **Recent events**: the last 20, newest first, each as a sentence from `describeEvent` with a neutral narrator: `Day 1, 06:05 · Tom said: "Morning, Mara."`, `Day 1, 06:13 · Mara arrived at The Chapel.` ([event text](../03-actions/07-needs-and-event-text.md)).
- **Invariants**: the result of `checkInvariants`, "no problems" in green or each violation in red. It updates after every action.

## How it works inside

### The files

| File | Job |
|---|---|
| [index.html](../../tools/viewer/index.html) | The page shell and all the CSS |
| [main.ts](../../tools/viewer/main.ts) | The only file that touches the browser: draws the page, listens for clicks |
| [state.ts](../../tools/viewer/state.ts) | `ViewerState`, `ViewerActionSchema` (what buttons can ask for), `applyAction` (what each one does) |
| [dev-actions.ts](../../tools/viewer/dev-actions.ts) | The pokes the real actions don't cover: `moveVillager` (teleport) and `look` |
| [view.ts](../../tools/viewer/view.ts) | Turns a world into plain data for drawing: `buildMapView`, `buildInspectorView` (including the lists the pickers use and the plan), `buildSummaryView`, `describeAction` (plan steps as phrases) |
| [render.ts](../../tools/viewer/render.ts) | Turns that data into HTML/SVG text: `renderApp`, `renderMap`, `escapeHtml` |
| [layout.ts](../../tools/viewer/layout.ts) | Where each place is drawn |

The design is **"almost everything is plain functions"**. Only `main.ts` touches the browser; everything else takes data and returns data or text, so it is tested in Node with no browser (the `.test.ts` files beside each).

### What happens when you click a button

```
click
  │  main.ts reads the button's data-action / data-… attributes and the current value of any inputs
  ▼
ViewerActionSchema.safeParse(raw)    ← Zod checks it (everything from the page arrives as text)
  │  bad input → a notice ("Can't do that: …"), nothing changes
  ▼
applyAction(state, action)           ← state.ts: calls the real sim function (execMoveTo, execPickUp, …) or a dev-action,
  │                                     returns a NEW ViewerState (never throws; failures become a notice)
  ▼
renderApp(state)                     ← render.ts: builds the whole page as an HTML string
  ▼
app.innerHTML = …                    ← main.ts replaces the page (it first saves what you'd typed in the inputs, then restores it)
```

`ViewerState` is just: `seed`, `world`, `selected` villager, `lastLook`, and `notice`. The action buttons turn into a world `Action` (`toAction` in `state.ts`) and are either added to the plan (if queueing) or run with `performAction`.

The reply to a real action is always the same shape: if the world refuses, the notice is the villager's name and the world's message (`Mara: The reliquary is closed.`) and nothing changes; if it works, the new world is kept and the notice says what happened (`Mara gives Chapel Key to Tom`).

### Safety: nothing from the world is trusted as markup

Villager names, speech, and object names are **data**. Every such string goes through `escapeHtml` before it is put into the page, so a villager saying `<script>…</script>` shows as text and can't run. This is tested in [render.test.ts](../../tools/viewer/render.test.ts).

### The map drawing

`buildMapView` produces nodes (place + who is there + visible objects) and edges (each path once, with its minutes and the positions of both ends). `renderMap` turns them into an SVG with a fixed drawing area (800×520) that scales to fit the column. Because everything is plain data, the tests check things like "every path appears once with its minutes" and "all coordinates stay inside the drawing" without a browser.

## Adding a new button

1. If it is a new world action, build it in `src/sim/actions/` and route it in the executor first. A poke that isn't a real action goes in [dev-actions.ts](../../tools/viewer/dev-actions.ts), returning a `Result`.
2. Add a variant to `ViewerActionSchema` in [state.ts](../../tools/viewer/state.ts) and, for a world action, a case in `toAction` and `success`. The `switch`es fail to compile if you forget one.
3. Add the button (with `data-action="…"` and any `data-…` values or an input id) to `renderInspector` in [render.ts](../../tools/viewer/render.ts), and the lists its pickers need to `buildInspectorView` in [view.ts](../../tools/viewer/view.ts).
4. If it needs a value from an input, add its id to `INPUT_IDS` and read it in the `raw` object in [main.ts](../../tools/viewer/main.ts).
5. Add tests in `state.test.ts` and `render.test.ts`, then update this guide.

## Known limits

- A walking villager stays drawn at the place they left until they arrive; nobody is drawn part-way along a path.
- Plans can be added to and cleared, not edited step by step.
- The world restarts on every reload; there is no saving.
- It is plain, unstyled-by-design CSS in `index.html`: no design system, by intent.

## Live 3D UI demos

`npm run demo:live` opens `tools/live-demo/index.html`, a development page for repeatable inspector and dialogue captures in the full renderer. It injects a sim-client factory into `startGame`, using the game's actual worker host with scripted brains, navigation, movement, actor animation and conversations. The page's capture controls follow Tom with the real player/camera and expose observed events and actor coordinates for verification. Its staged starting positions and replies are labelled. The ordinary game still uses its normal sim-worker factory.

For future live UI captures, add `&relaxed` to the live-demo URL. It uses normal 1× simulation speed and longer scripted conversation waits, and sends Mara to the chapel separately while Tom and Elda meet at the well. `&journal` seeds player clues and a rumor for the journal walkthrough. These remain explicitly scripted fixtures. Existing video files are preserved.

The live demo uses its own `kithmoor-live-demo-saves` IndexedDB database, keeping scripted fixture saves separate from ordinary games. Its capture port exposes save/load and accepts a `storage` query override for isolated browser checks. Closing a demo terminates its client and storage connection.

`&dawn` starts the scripted fixture at Day 2 05:58 so a normal-speed run crosses the actual 06:00 autosave point within a few seconds. It changes only the demonstration start, not the production clock or autosave rule.
