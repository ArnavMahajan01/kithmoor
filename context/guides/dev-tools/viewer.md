# The Dev Viewer (the browser page)

Covers: specs 052d, 052e. Folder: [tools/viewer/](../../../tools/viewer/). Run it with `npm run viewer`. Last updated: 2026-10-10.

## What it is, and what it is not

A **temporary, developer-only web page** that draws the world model so you can *see* it instead of reading text. It lets you step time, click villagers, look at what they would see and hear, and poke the world.

It is **not the game's UI**. The real game screen (Phaser for the map, Preact for panels) comes much later and talks to the simulation through a Web Worker. Nothing here is reused by it. The viewer imports the sim **directly**, which is fine for a debugging page and is why it will be thrown away.

It is a separate HTML page that the production build never includes (checked: `npm run build` produces no viewer files).

## Running it

```
npm run viewer
```

This starts the Vite dev server and opens `/tools/viewer/index.html`. Options through the address bar: `?seed=42` picks the starting world (any whole number; default 42). Pressing Reset with a new seed updates the address, so a reload keeps it.

**It updates when you edit code.** While the dev server runs, saving any file in `src/sim`, `src/content`, `src/shared`, or `tools/viewer` reloads the page automatically. The world starts again from the seed on each reload (it does not remember how far you stepped).

New sim features do not get buttons automatically. The event list, the due list, and the invariant panel adapt on their own (events are shown generically, see below), but a brand-new action needs a small addition to the viewer ([how, below](#adding-a-new-button)).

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
- The positions are set in [layout.ts](../../../tools/viewer/layout.ts). They belong to the viewer; the sim has no coordinates. A place without a set position is placed on a circle around the middle, so new content still shows up.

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

### The controls (inspector, bottom)

All act on the **selected** villager.

| Control | What it does | Real or hand edit |
|---|---|---|
| **Look** | The villager looks around: `perceive`, then `markPerceived`. Press it twice: the second time says "You heard: nothing" | Real sim functions |
| **Schedule think** + reason | `scheduleNextThink` with `thought`, `plan_finished`, or `spoken_to` | Real |
| **Say** + text | Adds a real `said` event at the villager's place; villagers there hear it on their next look | Real (`appendEvent`) |
| **Move here** + place | Puts the villager at that place instantly | **Dev edit**: no walking exists yet |
| **Open reliquary / Lock reliquary** | Sets `locked` and `open` on the reliquary | **Dev edit** |

"Dev edit" controls are marked as such and are meant to disappear when the actions phase gives the world real ways to do these things.

### The panels

- **Due to think**: who `dueThinkers` returns right now.
- **Recent events**: the last 20, newest first. Each event is drawn from whatever fields it has, with ids shown as names: `Day 1, 06:05 · said · Tom @ The Chapel · text: "Morning, Mara." · toId: null`. Because it doesn't special-case event types, **a new event type shows up with no viewer change**.
- **Invariants**: the result of `checkInvariants`, "no problems" in green or each violation in red. It updates after every action.

## How it works inside

### The files

| File | Job |
|---|---|
| [index.html](../../../tools/viewer/index.html) | The page shell and all the CSS |
| [main.ts](../../../tools/viewer/main.ts) | The only file that touches the browser: draws the page, listens for clicks |
| [state.ts](../../../tools/viewer/state.ts) | `ViewerState`, `ActionSchema` (what buttons can ask for), `applyAction` (what each one does) |
| [dev-actions.ts](../../../tools/viewer/dev-actions.ts) | World pokes: `moveVillager`, `speak`, `setObjectProperty`, `look` |
| [view.ts](../../../tools/viewer/view.ts) | Turns a world into plain data for drawing: `buildMapView`, `buildInspectorView`, `buildSummaryView`, `formatEvent` |
| [render.ts](../../../tools/viewer/render.ts) | Turns that data into HTML/SVG text: `renderApp`, `renderMap`, `escapeHtml` |
| [layout.ts](../../../tools/viewer/layout.ts) | Where each place is drawn |

The design is **"almost everything is plain functions"**. Only `main.ts` touches the browser; everything else takes data and returns data or text, so it is tested in Node with no browser (the `.test.ts` files beside each).

### What happens when you click a button

```
click
  │  main.ts reads the button's data-action / data-… attributes and the current value of any inputs
  ▼
ActionSchema.safeParse(raw)          ← Zod checks it (everything from the page arrives as text)
  │  bad input → a notice ("Can't do that: …"), nothing changes
  ▼
applyAction(state, action)           ← state.ts: calls the real sim function or a dev-action,
  │                                     returns a NEW ViewerState (never throws; failures become a notice)
  ▼
renderApp(state)                     ← render.ts: builds the whole page as an HTML string
  ▼
app.innerHTML = …                    ← main.ts replaces the page (it first saves what you'd typed in the inputs, then restores it)
```

`ViewerState` is just: `seed`, `world`, `selected` villager, `lastLook`, and `notice`.

### Safety: nothing from the world is trusted as markup

Villager names, speech, and object names are **data**. Every such string goes through `escapeHtml` before it is put into the page, so a villager saying `<script>…</script>` shows as text and can't run. This is tested in [render.test.ts](../../../tools/viewer/render.test.ts).

### The map drawing

`buildMapView` produces nodes (place + who is there + visible objects) and edges (each path once, with its minutes and the positions of both ends). `renderMap` turns them into an SVG with a fixed drawing area (800×520) that scales to fit the column. Because everything is plain data, the tests check things like "every path appears once with its minutes" and "all coordinates stay inside the drawing" without a browser.

## Adding a new button

1. Add the world-changing function to [dev-actions.ts](../../../tools/viewer/dev-actions.ts) (if it isn't already a sim function), returning a `Result`.
2. Add a variant to `ActionSchema` in [state.ts](../../../tools/viewer/state.ts) and a branch in `apply`. The `switch` ends in a check that fails to compile if you forget one.
3. Add the button (with `data-action="…"` and any `data-…` values or an input id) to `renderInspector` in [render.ts](../../../tools/viewer/render.ts).
4. If it needs a value from an input, read it in the `raw` object in [main.ts](../../../tools/viewer/main.ts).
5. Add tests in `state.test.ts` and `render.test.ts`, then update this guide.

## Known limits

- Villagers cannot walk, so the map only changes through the hand edits until the actions phase.
- The world restarts on every reload; there is no saving.
- It is plain, unstyled-by-design CSS in `index.html`: no design system, by intent.
