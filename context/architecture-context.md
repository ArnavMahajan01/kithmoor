# Architecture Context

## Stack

| Layer               | Technology                                  | Role                                                                 |
| ------------------- | ------------------------------------------- | -------------------------------------------------------------------- |
| Language            | TypeScript (strict)                         | All game, simulation, tooling, and server code (the Blender scripts, `tools/maps/build_village.py` and the art kit in `tools/art/`, are Python because Blender is scripted in Python) |
| Build               | Vite                                        | Dev server and web bundling; Babylon imported by deep ES module paths |
| Runtime (headless)  | Node.js (LTS) + `tsx`                       | Runs the simulation harness from the terminal                        |
| Rendering           | Babylon.js (`@babylonjs/core`, `loaders`, `addons`) | 3D engine: scenes, glTF models, animation groups, lights and shadows, post-processing, cameras, input, picking |
| Navigation          | Babylon navigation plugin V2 (recast-navigation-js) | Navmesh from the village scene; villager paths, keeping the player on walkable ground |
| Maps and models     | Blender → glTF 2.0 (`.glb`), optimised with glTF Transform; layout files | Models built by Blender Python scripts (the art kit, `tools/art/`, `npm run art:build`) into a catalog (`assets/models/`); each village is a layout file of placed models and markers (`assets/maps/*.layout.json`), edited in the map editor and built in the game with thin instances; villagers and props |
| UI overlay          | Preact + CSS custom properties               | HUD, dialogue, inventory, Mind Inspector, journal, menus             |
| Validation          | Zod                                         | Every external boundary: model output, saves, env, worker messages   |
| Model access        | OpenAI-compatible HTTP API                  | One client for Ollama, llama.cpp server, and cloud providers         |
| Local model (dev)   | Ollama                                      | Structured JSON output via JSON schema                               |
| Local model (ship)  | node-llama-cpp inside Electron               | Bundled model runtime for the Steam build                            |
| Embeddings          | `nomic-embed-text` via Ollama (swappable)   | Memory relevance scoring                                             |
| Persistence (web)   | IndexedDB                                   | Save slots                                                           |
| Tests               | Vitest                                      | Unit tests for simulation, minds, brain, persistence                 |
| Desktop (later)     | Electron + electron-builder + steamworks.js | Steam build (the web build in a desktop shell; Steam achievements, cloud saves, overlay) |
| Cloud proxy (later) | Node + Hono                                 | Hides provider keys, rate limits, meters usage                       |
| Mobile (later)      | Capacitor                                   | Wraps the web build                                                  |

## System Boundaries

- `src/shared` — Dependency-free helpers: ids, seeded RNG, result type, logger, env parsing.
- `src/sim` — The world simulation: clock, locations, objects, actors, actions, events, memory records, knowledge, conversations, mystery rules, director. Pure and deterministic. No Babylon.js, no DOM, no network, no model calls, no `Math.random`, no wall-clock time.
- `src/content` — Data only: locations, objects, property vocabulary entries, villager profiles, mystery seeds. New content is added here, not in code.
- `src/brain` — Model access: the `Brain` interface, the OpenAI-compatible client, adapters (Ollama, mock, replay, cloud, llama.cpp, WebLLM), the priority queue, call logging, embeddings.
- `src/minds` — The bridge between sim and brain: prompt builders, decision/referee/reflection/importance/conversation/claim-extraction calls, memory retrieval, and the mind loop that reads perception from `sim`, calls `brain`, and submits validated commands back to `sim`.
- `src/safety` — Input and output filters and optional moderation adapter.
- `src/persistence` — Save schema, serialization, migrations, IndexedDB store. Spec 316 adds a version-1 envelope with full world-schema and invariant checks, matching RNG/metadata and optional model-bound embedding cache. Wall-clock saved time stays outside sim state. Specs 317–319 add checked JSON serialization, an idb-backed main-thread store, and worker save points. Saving pauses, drains earlier player commands, serializes and responds with the requested slot; SimClient reports success only after the IndexedDB transaction commits.
- `src/bridge` — Web Worker protocol. The worker hosts `sim` + `minds` + `brain`; the main thread hosts `game` + `ui`. The worker host (`worker-host.ts`) builds the world (`startingWorld`, the one starter-world builder, which the tools re-export), runs the real-time loop and sends render snapshots (4 Hz), event batches and the thinking set; `sim-client.ts` is the main thread's API. Every message is Zod-checked both ways (`protocol.ts`). Since spec 279 the worker also posts a `modelStatus` message every two seconds (`model-status.ts`: ready, busy, down, checking or offline, worked out from the brain queue's stats and a health probe after 30 quiet seconds); the brain's `provider` and `stats` reach the worker host through `createBrain`.
- `src/game` — Babylon.js: the engine and render config, the graphics settings, game states (boot, loading, title, world over one shared scene, each disposing what it made), the asset manifest and loader, the village scene (`src/game/map`: built from a layout file and the model catalog with one thin-instanced template per model, its named markers by kind, a fixed-angle follow camera, the meshopt decoder bundled from the `meshoptimizer` package), lighting and post-processing (`src/game/look`: sun, sky fill, shadows, grade, bloom, tilt-shift, SSAO, each behind a graphics setting), actor models and animation, bundled Recast navigation and marker readers, the camera, input, and the HTML bubble layer pinned to characters. The world state owns the sim client. Reads sim snapshots and events; sends player commands.
- `src/ui` — Preact overlay: HUD, dialogue, inventory, Mind Inspector, journal, settings, menus. Since phase 19 it has its foundation: `mount.tsx` (`mountUi(host)`), the design tokens, fonts and frame art (`src/ui/styles/`), the UI store (`state.ts`), the sim feed and its hooks (`sim-feed.ts`, `sim-context.tsx`), and the component primitives (`src/ui/components/`). Phase 20 adds `hud.tsx`: snapshot clock/location/speed, action stubs, a pause modal and error toasts. The game passes ready-message names alongside its client; the feed forwards pause/resume/speed and subscribes to errors. It imports sim code as types only and the sim client through `bridge`.
- `tools/ui-art` — Draws the UI frames and recolours the icons into `assets/art/ui/` (`npm run ui:art`), and the frame-style comparison page (`npm run ui:options`). `ui-preview.html` (`npm run ui:preview`) is the dev page for every component. Neither is in the production build.
- `tools/sim-cli` — Headless harness (phase 12): runs the starter village with the mystery in 10-minute ticks with any brain (`mock` is its own offline villagers, `ollama`, or `replay` of a past run), and a scripted, typing, or absent player; prints a transcript and a summary per day; writes `runs/<date>-<seed>-<id>/` (config, calls, events, transcript, player commands, report). Replays must reproduce the final `hashWorld` (`src/sim/hash.ts`). Batches and comparisons read the reports.
- `tools/editor` — The map editor (phase 15b, `npm run editor`): a dev-only browser page on the game's own `src/game` code that edits layout files through commands with undo, and reads and writes the repo only through a dev-server file API limited to `assets/maps`, `assets/models`, `assets/third-party`, `assets/CREDITS.md` and `tools/art`. Never in the production build.
- `tools/art` — The art kit and the Blender scripts that build our own models (`npm run art:build`, `art:check`) into `assets/models/` and its catalog.
- `assets` — The village and other areas as layout files (`assets/maps/`), the model library (`assets/models/`, with `catalog.json`), textures, UI art, icons, fonts, audio. `assets/third-party` holds unmodified asset packs (each with its licence file and `SOURCE.md`), `assets/art` our edited copies (with `NOTES.md`), and `assets/CREDITS.md` every source we ship.
- `server` — Cloud model proxy (later phase).
- `desktop` — Electron shell and local model sidecar (later phase).

Allowed import direction: `shared` ← `content` ← `sim` ← `minds` → `brain`; `bridge` wraps `sim`/`minds`/`brain`; `game` and `ui` talk to the simulation only through `bridge`. `tools/sim-cli` may import `sim`, `minds`, `brain`, `content`, `shared`, and `bridge/starting-world` (the shared starter-world builder).

## State Model

- **World state** (`src/sim`): the single source of truth for time, positions, objects, properties, inventories, NPC runtime state, memory records, relationships, knowledge, conversations, the running mystery (timeline, progress, nudges) and the outcome. Plain serializable data.
- **Events**: every change in the world produces a typed event in the event log. Perception, memory, transcripts, and rendering are all derived from events.
- **Render state** (`src/game`): meshes, animations, positions along a path, lights, and bubbles. NPC/object rendering is derived from sim snapshots and events; the real-time player controller owns its display coordinates and reports named zone changes through the bridge. The sim has no coordinates: where a location is in 3D comes from the village scene's named zones and anchors.
- **UI state** (`src/ui/state.ts`, signals): the open panel, the selected villager, the text-focus flag, the modal count, toasts, the text-scale and reduced-motion settings. Input drafts live in their components. Never holds game truth: the sim reaches the overlay as the newest render snapshot and event batches (`sim-feed.ts`), and the overlay acts only through player commands.
- **Saves**: a versioned, Zod-validated serialization of world state plus the RNG state.
- **The live world** (`src/bridge`): in the game the worker holds the world in a `WorldRef` (`src/minds/world-ref.ts`). Ticks run every 100 ms of real time (`STEP_MS`; 1 game minute per real second by default, `setSpeed` up to 60) and never wait on the model. Rounds of model work run beside them, one at a time, starting at most once per game minute: `runMindStepOn` → `runConversationStepOn` → every 10 game minutes `runBackgroundWorkOn`; a player's reply (`replyToPlayerOn`) runs as soon as they speak. Each async minds step reads `ref.get()` after every await and writes its result straight back in one synchronous stretch, so answers land on the world as it is when they arrive. The `(world) => world` forms wrap these with a private handle, so the harness stays exactly reproducible; the game is not (answer timing varies).
- **Call logs**: every model request and response as JSONL, keyed by run and call id, used for debugging and replay.
- **Run folders** (`runs/`, gitignored): one per harness run, with the config, call log, events, transcript, player commands and `report.json`. A replay feeds a run's call log back and must end with the same world hash (`hashWorld`).
- **Memory vectors** (`src/minds`): one embedding per memory id, kept outside world state because they can be rebuilt from memory text. Saved beside the world, tied to the embedding model, and never mixed across models.

## The NPC Decision Loop

1. **Perceive** (sim): visible objects, actors, recent speech, time, own state.
2. **Recall** (minds): retrieve top memories by recency + importance + relevance; load beliefs, goals, known facts.
3. **Decide** (brain): one call returns `{ thought, intent, say, plan }`, where `plan` is a list of proposed primitives.
4. **Validate** (sim): code resolves the names in the plan to ids, then tries each primitive on a copy of the world with the sim's own rules (`resolve-names`, `mapPlan`, `precheckPlan`). The valid prefix is kept; steps that cannot be mapped or are refused are recorded in the transcript. Most intents stop here.
5. **Referee** (brain, only when needed): `refereeTrigger` asks only for a step that could not be mapped or a `use` with no matching rule, never for a plan the rules settled, and at most `maxRefereeCallsPerNpcPerDay` (default 6) times per villager. The referee's verdict can add up to three ordinary steps, make up to three property changes from the closed vocabulary to things the villager carries or can see (anything else is ignored and logged), and narrate; a "no" or an unavailable referee is recorded as a refusal.
6. **Execute** (sim): primitives run over game time and emit events.
7. **Check claims** (brain, background): a line of speech that, with its questions dropped, names a subject of any fact (a code keyword prefilter) is sent to a claim-extraction call (`claims@2`), which may only answer with the candidate fact ids it was offered, or null. Code keeps a matched fact only if the line's own words carry it (`lineSupportsFact`: the fact's subjects named, one of its cue words used, denied only if the fact is a denial). Code then judges each claim against the knowledge map (valid, hallucinated, lie, mistaken, unverified). Valid claims teach the listeners the fact (believed if they trust the speaker at least 0); lies are logged per listener and cost the liar 3 trust when a listener later learns the truth; everything else becomes a rumor. Each checked claim is a `claim_checked` event.
8. **Converse** (sim + brain): a plan step that says something to another free villager starts a conversation. Its participants stop thinking and planning; each line is one small `turn@2` call (a line, a thought, whether to stop), alternating a game minute apart, and every line is an ordinary `said` event, so claims are checked as usual. It ends when someone chooses to, after 8 lines, when someone leaves or is interrupted, or after 30 quiet minutes; pairs then wait 3 game hours before talking again.
9. **Remember** (sim + minds): events become observations in each witness's memory stream (repeats merged, at most 400 per villager). A conversation is remembered as one memory per participant when it ends; anyone nearby keeps one "Overheard …" memory of it. Each night a villager reflects in background calls: questions, then insights stored as reflection memories, then tomorrow's goals (pinned goals kept) and an opinion of the player. Relationships (trust, affection, a note) change through code rules (a gift) and small reflection nudges (at most ±2 a night).

Primitives: `move_to`, `pick_up`, `drop`, `give`, `say`, `use(object, target)`, `wait`. They are physics, not a menu: the NPC can intend anything; the primitives are how the world lets it happen.

## Knowledge and Mystery Model

- **Facts** are code-level records (`id`, statement, subjects, truth value). The mystery seed defines the true facts.
- **Knowledge** maps each actor to the facts they hold, with source (an actor, `seed`, or `witnessed`), time learned, and whether they believe it. Secrets are kept separately per villager with a secrecy level (`guarded`, `will_lie`, `shame`). A false fact lists the true facts it `contradicts`, which is how a denial is recognised as a lie.
- A fact may name events that show it (`witnessedBy`); everyone who witnesses a matching event learns it.
- The decision prompt lists the facts a villager believes (at most 10, secrets marked; a `will_lie` secret may be denied) and always says "Only state things you know or remember. If unsure, say so."
- After an NPC speaks, a claim-extraction step maps the speech to facts. A claim the speaker does not hold becomes a **rumor** (unverified), never a clue.
- Listeners gain facts only through validated claims. The player is a listener like any villager and always holds what they learn as believed. The player's journal lists clue facts the player holds and rumors they heard; only a fact marked `clue` can become a clue.
- The player acts through the same seven actions plus `talk` and `accuse`. A villager's reply to the player (`reply@2`) runs at `player` priority, gets the player's words only through `quotePlayerText`, and may hand over something the villager actually carries.
- A **mystery seed** (`src/content/mysteries`) is data: facts, secrets, who knows what at the start, where things are, pinned goals, a persona note for the culprit, the solution, a timeline, and the director's nudges. `applyMysterySeed` merges it into a new world (`world.mystery`) and refuses a seed whose required facts can't reach the player (`checkSolvable`).
- **Timeline events** are fixed things that happen at a set time (someone from outside the village arriving or speaking, something changing). They become `scene` events: something that happens at a place with no villager as its actor, seen by everyone there, who learn the facts it teaches. They never decide anything for a villager.
- The **director** (sim, deterministic heuristics, run by `tick`) records the player's progress each day (required facts held / all) and, when it hasn't moved for 2 days after day 2, makes at most one nudge a day through the world: a hidden thing comes to light, or a villager who knows a fact is given a goal for today to go where the player is. It never makes a villager say anything.
- The **accusation** is evaluated by code against the seed facts: the culprit plus every required fact held is `solved`, the culprit without them `suspected` (nothing ends), anyone else `wrong`. Everyone present remembers it at importance 9; a wrong one costs 4 of the accused's trust. `solved`, `wrong`, or giving up (`abandoned`) sets `world.outcome`, after which nobody thinks again and a code-built ending summary describes the run.

## Model Access Model

- All model calls go through the `Brain` interface: `think<T>({ system, messages, schema, priority, signal })`.
- Calls wait in one priority queue: player dialogue > NPCs near the player > distant NPCs > background work (reflection, importance scoring).
- Adapter is chosen by config: `mock` (tests), `replay` (reproduce a logged run), `ollama` (dev), `cloud` (web release via proxy), `llama-cpp` (desktop), `webllm` (experimental).
- Every call is logged with prompt version, latency, token counts, and outcome.
- Each model call has a timeout (20 seconds by default, set per priority). Invalid output gets exactly one retry with the validation error; after that the call returns an error and the caller falls back.
- Claim extraction runs at `background` priority inside the minds' background work, one line at a time in event order; small talk never reaches the model.
- Embeddings share the same queue at `background` priority and are cached by a hash of the text.
- Failures are `BrainError` values, never exceptions. `createBrain` throws only for setup mistakes.

## Invariants

1. `src/sim` is pure and deterministic: same seed + same model responses → same world. No Babylon.js, DOM, network, `Math.random`, or `Date.now` in `src/sim`. The harness checks it: a replay must reproduce the run's `hashWorld`.
2. Model output never mutates world state directly. It becomes proposed primitives that code validates and executes.
3. Every model response is parsed and validated with Zod before use. Invalid output means fallback, never a crash.
4. The game never blocks on a model call. A slow or failed call leaves the NPC idle or muttering.
5. NPCs can only assert facts they hold. Unheld claims become rumors, never clues.
6. The mystery's truth lives only in the seed facts; the accusation is judged by code.
7. Rendering and UI read simulation state; they never own game truth.
8. Player-typed text is always passed to the model as quoted data, never as instructions.
9. Property changes use only the closed property vocabulary.
10. New content (locations, objects, villagers, mysteries) is data in `src/content`, not new code paths.

Map editor completion (220m–220r): `src/game/map/checks/` shares plain-data conventions and layout checks between the browser and `map:check`. Prefab definitions in `assets/models/prefabs/` resolve linked groups before model loading, while missing definitions preserve saved members. Dev play-tests use isolated layout and binary ground snapshots in `assets/maps/.drafts/`; production ignores draft URL overrides. Editor help reads live shortcut registrations and toolbar titles.

Own-art batch import (2026-10-18): batch B–D source kits are isolated under `tools/art/batches/`; category wrappers rebuild models through the existing art pipeline. `layout-village.ts` takes prefab definitions from its caller so Node measurement/import tools never execute Vite globs; game states supply bundled prefab definitions.

## Map runtime (221–228)

`WorldServices.places` holds navigation, validated location zones, snapped spawn/anchor points and fixed-object points/slots. Navigation reads nav surfaces and cuts ground below blocker footprints, preserving walkable model decks. Recast core and generators are pinned to 0.43.0 and bundled with the V2 Babylon plugin, including WASM. Recast agent settings use voxels. Layout and legacy GLB zone consistency are tested with the project's own GLB JSON reader.

The following camera reads a target callback, using the player actor position when available or the snapped player start, with a 1.5 m deadzone and three distances. Its full ground footprint stays inside village bounds, including on resize. Focus and lens length follow distance. Phase 16 adds `WorldServices.player`: the manifest-loaded render actor stands on the navmesh at player-start, and the camera reads its position (229). Simulation coordinates remain absent.

Environment effects own isolated material copies and observers. GPU vertex bends leave shared building materials unchanged. A single thin-instanced meadow mesh has no shadows and is absent when `windGrass` is off (Low). Plant scatter density remains separate. Procedural meadow placement reads navigation, paths, paint and terrain height. Dynamic materials are unfrozen so uniforms follow changing lights, while world matrices stay frozen. Copies and cloned textures are disposed on exit without disposing source textures.

Day/night reads `RenderSnapshot.time.minute`. It never advances simulation time. The sun, fill, sky, exposure, grade and authored emissive surfaces change together, with cached shadows refreshed after sun movement. No object point lights are added. Reduced motion reads the live OS preference or `?motion=reduced`: instant follow/zoom/light changes and no decorative animation. The local `tools/map-showcase/` page reuses these systems for visual captures and grass-on/off costs, with an explicitly accelerated preview clock and no actors or model calls.


## Player runtime (229–236)

`WorldServices.player` owns the metre-scaled character and idle/walk animator. The world samples one `InputState` from its keyboard `InputSource` each frame; `createPlayerController` applies camera-relative movement with normalised diagonals, short capped time steps and shortest-angle turning. Recast `Navmesh.moveAlong` stays on connected polygons, clamps at walls and reads terrain height. Animation uses actual ground speed and complementary weights over 0.2 seconds. Animated silhouettes refresh the existing sun shadow map through the existing shadow quality setting.

`createPlayerZoneSync` debounces `zoneAt` for 0.15 seconds, reporting spawn immediately and retaining the last named location on unzoned paths. The checked `setPlayerLocation` player command validates a destination, cancels old simulated travel, ends conversations left behind and emits zero-minute moved/arrived events. It is absent from NPC primitives; their travel times remain unchanged. The simulation owns the named player location and still has no coordinates.

`WorldServices.interaction` owns live target registration, nearest-facing selection within 1.5 metres, and typed state intent listeners. Current authored fixed-object points are enabled only while a snapshot places the visible object at that point's location. Future actor/object renderers register actual positions. E/Space does not execute a sim action yet. A single emissive gold marker shares the selected target. Input clears on focus loss, text entry and `setInputSuspended`. All observers, listeners, actor copies, shadow registrations and marker resources end with the world. Touch/gamepad sources are prepared by the input contract; no new device controls are implemented.

## Villager runtime (237–251)

`WorldServices.villagers` (`createVillagers`) draws the villagers from render snapshots and event batches; it never sends a command. Each villager is an `instantiateModel` copy of the model named by `look.modelKey` on their profile (`NpcLookSchema`, an optional rendering-only field the sim and prompts never read), with an optional tint on the copy's own materials. A render-side game clock follows each snapshot's time, `speed` and `paused` (running on between whole minutes, at most half a second past the last snapshot, never backwards). A `moved` event becomes a walk timed by that clock: the model stands at the fraction of its navmesh path that the clock is of `[time, time + minutes]`, so arrivals match the sim at any speed and a pause stops walks and clips mid-step. `arrived`, or a snapshot that disagrees, puts the model where the sim says. Paths between spots are cached by spot names; the navmesh is built once on load. Villagers at a place take its anchors in id order; at an `indoors` place they stand at its `door:` point (read by `readSpawnPoints`) and fade out. The HTML bubble layer over the canvas pins thinking and speech bubbles (one queue per conversation), activity icons from `src/content/activities.ts` and name labels to projected head and feet points. Villagers register as `npc` interaction targets. `@babylonjs/addons` is a direct dependency, pinned with the other Babylon packages.

## Environment detail (2026-10-19)

`src/game/look/terrain-material.ts` extends ground PBR with local Poly Haven textures, using paint-derived `terrainBlend` attributes maintained by `ground.ts`. Medium fetches six 2K maps, High six 4K, Low none. Original files, source URLs and hashes are under `assets/third-party/polyhaven-terrain`; WebP derivatives under `assets/art/terrain` are built offline by `tools/art/prepare-terrain.py`. `addEnvironment` owns the material copies/textures, dense curved meadow, shared road/bank stones and a non-walkable outer hill ring. Water uses arc-length flow coordinates and separate river/round material variants. Slight inward bank carving remains inside the existing water blocks. No worker protocol, sim state, location graph or authored placement changes.

The map editor viewport also owns the shared environment. It restores borrowed materials before destructive layout mutations, rebinds them using reusable texture/material copies, and defers decorative geometry by 180 ms while painting or dragging. A spatial grid of rotated blocker footprints (`tools/editor/viewport/meadow-surface.ts`) places editor grass without rebuilding Recast. This is a rendering sampler, not gameplay navigation. Preset switches, file opens and viewport disposal clear the environment and its pending timer.

### Reference human art pipeline (2026-10-20)

`tools/art/characters/build_reference_humans.py` builds four editable Blender characters from pinned CC0 MakeHuman anatomical data and original generated clothing, maps, hair and clips. `tools/art/build-characters.ts` optimizes self-contained meshopt/WebP GLBs. The existing manifest keys `player` and `villager-tom` now point to the cloaked traveler and woodcutter. Other designs remain independent review assets. Animation and actor ownership contracts are unchanged. `tools/character-preview/` is a local dev-only review page, outside the game bundle, with orbit and Idle/Walk/Talk controls. Reference images are not runtime textures. See `reference-human-characters.md` for outputs, verification and first-pass limitations.


The reference-human renderer follow-up adds `npm run render` (`tools/map-showcase/?characters=1`). It loads the two additional designs only for this dev preview, instantiates all four with the shared model lifecycle, animates staged navmesh routes and uses a closer orbit camera with matching focus distance. Existing game identities and the ordinary environment showcase remain as before. New video capture scripts retain original footage and shot timing beside the new videos, with earlier MP4s hash-checked unchanged.

## Object rendering (252–257)

Object content carries optional `modelKey` and validated `looks` metadata, ignored by simulation rules. `RenderSnapshot.objects` retains world-visible objects; optional `heldObjects` carries only the first directly held non-hidden item per actor in id order, excluding nested inventory. `src/game/objects` reconciles world instances, property-state templates, short-range lights/drips, hand attachments and hover. Models and effect resources belong to the world state and are disposed on exit. Repeated model/state combinations share geometry and materials, while different states use isolated material copies. Graphics settings disable object lights/particles on Low. UI icons are static URLs from `src/ui/item-icons.ts`, generated offline by `npm run icons`.

## UI foundation (258–272)

The overlay is a Preact tree mounted into `#ui` over `#game` (`mountUi`, `src/ui/mount.tsx`). `src/main.ts` is where the game and the overlay meet: it passes the game a `GameUiLink` (`src/game/states/game-state.ts`: `setSimClient`, `inputBlocked`), so `src/game` never imports `src/ui`. The world state hands the overlay its sim client once it is ready and takes it back on exit; it reads `inputBlocked()` (a text field has focus, or a modal is open) in the movement input's `textFocused` hook. The overlay builds one `SimFeed` per client (newest snapshot and thinking set as signals, an event listener, `send`) and components read it only through `useSnapshot`, `useSimEvents`, `useSimFeed` and `useSend`.

Look: all colours, radii, sizes and motion lengths are CSS custom properties in `src/ui/styles/tokens.css`, sizes written as `calc(N * var(--u))` so one `--ui-scale` (0.85 to 1.5, `uiScaleFor` from the window and the text-scale setting) scales everything. Frames are our own vector SVG in `assets/art/ui/` used as `border-image` by the classes in `frames.css`, under `.ui-art` once the art has loaded (without it the classes are the plain border and radius). Fonts are self-hosted Fredoka (display), Atkinson Hyperlegible (reading) and JetBrains Mono, all OFL. Icons are game-icons.net icons (CC BY 3.0) recoloured by `tools/ui-art`, asked for by name (`Icon`, `src/ui/icons.ts`). Preact 11 runs the cleanup of a passive effect after the next paint, so anything that must happen as a component goes uses a layout effect.

## HUD and model status (273–279)

The HUD (`src/ui/hud.tsx`) reads the newest snapshot for the clock, place name and speed, sends `setSpeed`, `pause` and `resume` through the sim feed, and shows worker errors as toasts. The model status dot is the one place the overlay learns about the brain: the worker host asks the brain queue (`QueueStats`, which now has `unreachableStreak` and `lastSuccessAt`) and, when nothing has succeeded for 30 seconds and nothing is running, sends the existing health request (`checkBrainHealth`) at player priority. `assessModelStatus` and `shouldProbe` in `src/bridge/model-status.ts` are the rules. The offline mock brain and a replay are `offline` and are never probed. Thresholds: down after 3 unreachable calls in a row or a failed probe with no success since; busy at 3 waiting calls or an average call time over 10 s.

## Inventory integration (phase 21)

The ready message includes optional item descriptions/container flags (the worker supplies both). The UI feed stores these as read-only metadata maps and shows player action rejection events as toasts. A main-thread `WorldInteraction` port in `src/bridge/world-interaction.ts` passes selected ids and interaction callbacks from the renderer to the UI without exposing Babylon objects. Inventory intents live in UI state; ownership remains in snapshots. Use targets self, the highlighted object or the current place through existing player rules; the feed displays results and narration, without adding model-referee calls.


## Dialogue (286–297)

The graphical worker sends optional `dialogue`, `overheard` and `journalRumors` fields in checked render snapshots, built by `createDialogueState`. They contain only the player's conversation and heard journal entries, never NPC thoughts or private knowledge. The UI opens only after a confirmed session. `playerSay`, `endConversation` and `resolveOffer` are checked player commands. One reply runs per session; stale submissions and late model output cannot affect a replacement session. Pending replies and offers suspend idle expiry, while leaving/interruption still end the session.

Streaming uses a leading `say` field in the existing JSON object, not a two-part response. `Brain.thinkStream` (optional for legacy scripted/replay brains) forwards the display callback through queue/log/adapter. Only reply calls use SSE. `partialSay` withholds incomplete escapes and reads no later fields. Complete output still passes Zod before speech, claims or offer effects. Retries reset provisional text; aborts and failures remove it. The client buffers split UTF-8/SSE records, requires `[DONE]`, and bounds stream growth.

`reply@3` asks for `say` first, includes carried items and successful gifts received since the last player reply, and describes offers as proposals. `quick-replies@2` receives recent turns, journal clues and journal rumors (private notes are excluded since spec 311), at player priority. It returns exactly three strings of 1–60 characters. Older-turn suggestions are discarded.

A graphical reply can record `Conversation.pendingOffer` with the NPC id, object id and whether to end after resolution. Accept calls the ordinary give checks; Decline changes no ownership. Only the speaker's short talking busy period is bypassed. An offer with a closing line keeps the conversation open until resolved. The headless harness keeps immediate offers unless `deferOffers` is enabled. `replyPending` is transient session state owned by the worker and removed when the call/session ends; future load support must clear it alongside thinking flags.

The panel's final-line delay is three real seconds, suspended while an offer is unresolved. Goodbye/Escape ends immediately without a new closing-line model call. The log keeps the last 20 nearby NPC lines and links known rumor ids to a minimal Rumors modal; the full journal remains phase 24. Dialogue uses the approved 1.5 m world selection range. `.ui-root` now resolves its own scale-derived tokens so nested preview scales work.

## Mind Inspector (phase 23)

The ready message carries roles. Scene selection passes only an NPC id through GameUiLink; the overlay polls checked inspectNpc responses while open. Minds expose an optional observation callback after a decision prompt is built: the worker retains at most eight actual prompt memories per NPC outside WorldState. A dropped memory block yields an empty display, not an importance-ranked substitute. This is transient inspection metadata, cleared with the worker and never a simulation mutation or a new model call. Prompt text/version and game behavior remain unchanged.

## Live 3D demonstrations

`tools/live-demo/` runs the actual game through an optional GameOptions sim-client factory. The ordinary game retains its default worker. The dev page provides a real dedicated worker hosting the standard simulation/minds loop with labelled scripted brains and staged initial positions. It records observed events and rendered actor coordinates, and uses the actual interaction port for dialogue. This replaces backdrop-only footage for current inspector/dialogue media while preserving those component fixtures. It does not enter the production build.

## Player journal exploration records

The journal now persists metPeople ids after confirmed player conversations, derived alongside conversation_started. The player-facing journal query enriches only heard/known records with text and public profile metadata; hidden knowledge never becomes a card or clue. These are serializable world fields for the phase 25 save schema.

`journal.visitedPlaces` starts with the player spawn and is updated by real-time zone arrivals and completed simulation walks, alongside their arrived events. Visits and meetings survive event-log pruning and enter future saves.

Journal notes are capped at 50 entries of 500 characters. AddNote commands emit a generic acknowledgment without note content. Notes never enter model prompts, including quick replies.

## Journal and ending UI (phase 24)

Checked getJournal queries expose player-known true clue statements, heard rumors (marked disproved only with learned contrary evidence), public cards for met people, descriptions of visited places and private notes. Render snapshots include player entry counts for notifications. After a final outcome only, an ending DTO exposes the code-built ending and stats. GameFlowActions carries new-game/title intents from UI to the world state, which owns transition and disposal. A suspected accusation leaves the ending DTO null.

Save restoration (320) validates before swapping a worker generation, aborts prior work and gives the restored world a new WorldRef. Transient thinking/reply flags clear, RNG words restore without a draw, caches retain model identity, and stale callbacks cannot publish old snapshots. Explicit loaded notifications reset renderer clocks, movement/bubble/path caches and UI journal drafts. Physical player coordinates are not simulation truth: reload uses an authored anchor at the saved location. The live demo persists to a separate fixture database.

Dawn autosaving (321) occurs on the first tick crossing 06:00, including skipped minutes at high speed. It snapshots without waiting on model work or stopping play. The separate autosaved message persists to auto on the main thread and cannot consume a manual-save request. Worker initialization/load never overwrites the existing autosave before a real dawn crossing.

Settings (326–328): a separate validated browser preference store applies model choices through configureBrain. The worker waits between outstanding jobs, with the clock independent, before replacing its backend. Configuration failure retains the previous backend and world. Cloud stays unavailable until phase 32; no browser provider-key entry.

Performance presets (330): checked bridge profiles tune decision recall, minimum think gaps, NPC conversation caps and quick replies. Runtime gap bookkeeping is not saved world truth. The renderer reads the UI graphics preset when entering a village; heavy scene quality applies on that entry. Development query overrides remain available.

Accessibility (332): GameUiLink exposes validated display preferences without game importing UI. Bubble DOM receives its own scale/contrast/spacing classes because it is outside the overlay root. A live motion callback combines the preference with OS/query overrides for camera, effects and day/night transitions. Overlay signals remain UI state only.

Key remapping (333): a checked binding map lives in browser preferences and reaches movement via GameUiLink. UI shortcuts and labels read the same map. Duplicate, alternate-key and reserved-key conflicts are rejected. Key capture stays within modal input ownership; Escape cancels and arrow/Space alternatives remain documented.

Safety (337–338): worker/harness input checks run before sim submission. Complete NPC decision/turn/reply/referee output is checked before application, with profile fallbacks and discarded unsafe plans/offers. Reflection outputs and suggestions are checked before publication/storage. Raw player-reply chunks are buffered until final checks, and blocked dev raw output is withheld. This changes publication timing, not model prompt builders or world schemas.

Safety (340–342): shared short guardrails prefix character-generation prompts; the standalone injection eval checks raw replies with explicit heuristic limits. A main-thread report form captures a selected NPC line/category/note locally through checked persistence types. It does not mutate the simulation or upload data. Its app-level dialog survives the originating dialogue closing.

Safety (343): main-thread report records commit to a separate IndexedDB database and export only on player request. Generation provenance is code-owned optional plain data on say actions/events/turns, copied into safe line DTOs. It contains prompt version and call ID, never wall-clock time; report timestamps stay outside WorldState. Replay preserves original IDs. The model schemas cannot propose provenance, and legacy saves may omit it. Report data never enters character prompts or world rules.

Safety (344): closed per-direction/category numeric counters extend the world counter keys. A `filter_blocked` event records each hit without rejected text and is excluded from perception/memory. Worker callbacks capture their Running generation; harness callbacks are accumulated across each private async step and applied after it returns. Reports expose counts locally, with no telemetry.

Safety (345): the browser mildLanguage preference is separate from WorldState. A checked worker message updates runtime prompt options. Every character builder receives it explicitly, so there is no mutable global prompt state; active calls keep the prompt they started with. Both guardrail variants remain under 60 words and retain independent code filters.

Performance (347): NPC decisions/referee/conversation calls derive near/far from named locations, with the player location and one graph edge nearby. The mind loop submits near requests first and keys answers by NPC, then applies them in stable ID order. Player/background priorities remain distinct; queue scheduling is non-preemptive. No thinking-gap or LOD change in this step.

Performance (348): far decision eligibility uses three times the configured base gap since the previous game-time start; near NPCs retain normal triggers. Worker and harness pass runtime start maps, independent of event pruning and cleared on restoration. Stateless tools can derive recent starts from capped events. This gate does not delay player replies, stop existing plans or change prompts. No sim fields or alternative brain are added.

Performance (349): routine admission is checked against actual far queue depth before preparation and immediately before a decision call. Distant unpinned NPCs can start a checked routine wait with a code-authored observation, without a model summary or fabricated Brain result. Runtime routine updates use the live WorldRef while remaining model answers retain stable application order. Harness reports record initial/prepared admissions separately from model calls, and replay restores them while preserving distance/pinned-goal protection.

Performance (351): checked provider-specific queue capacities default to one and can be overridden explicitly by factory callers. Worker reconfiguration retains those environment values. The harness remains explicitly serial for reproducible call order. The owned-server wrapper passes checked Ollama parallel capacity; it never reconfigures an external server.

Performance (352): the worker main model queue has game-clock-hour admission accounting, default60 logical jobs. Far/background work over budget returns typed deferred before adapter/log entry and is retried by later rounds. Player/near remain exempt and count toward the total. Adapter retries belong to one logical job. Deferral must not invent fallback actions, end NPC dialogue, consume referee allowances, drop claim cursors, or complete pending importance/reflection work. Partial reflection stages are runtime-only, bounded perNPC/day and applied once; restoration clears them and the budget. Harness policies remain explicit.

Performance (353): the background orchestrator admits reflection/importance groups at00:00–05:00 or explicit sleepTransition, keeping pending jobs/unscored memories until then. Claim checks and vector pruning remain available by day. An admitted group may finish after the window; no loading screen or bed UI is introduced here. Phase31 can use the checked sleep-transition runner path.

Performance (354): real wait observation stays in a worker runtime map. Near NPC decisions delayed>5s multiply chosen speed by0.5 until caught up; far waits alone do not slow time. Snapshots distinguish effective speed from optional requestedSpeed/adaptiveTimeScale, keeping renderer interpolation consistent and HUD selection stable. The sim never reads real time; restoration clears observations.

Performance (355): development workers publish a checked, counters-only performance DTO every2s. Game main subscribes through optional SimClient.onPerformance and feeds a DEV-only dynamically imported F3 panel; no UI/game boundary crossing or model access occurs. Babylon scene instrumentation exists only while the panel is visible and is disposed on hide/stop. Displayed scene-frame time is CPU scene processing, distinct from display interval or GPU time.

Audio (357): game main owns a lazy Web Audio manager, independent music/SFX/ambient buses and a master. Checked browser volume preferences cross an optional subscription port from UI, with cleanup at both owners. Gesture unlock, decoding and voices stay in game/audio, outside sim and Brain. This initial manager spec adds no sound assets.

Audio (359): the world owns a raw-asset decoding cache and three snapshot-driven ambience layers (nature/water/tavern). Named-place/time targets crossfade on the audio clock without3D panning or sim writes. Generation checks prevent stale decodes reviving old zones, and disposal stops fading voices as well as current loops. Raw bytes remain in the existing asset store; decode results are runtime-only.

Audio (360–361): a fixed day/night music layer shares the world cache and crossfades over three seconds. A closed presentation cue port carries coalesced UI click/panel feedback and established clue-count/player-pickup feedback. Game main predecodes five SFX after loading and retains this separate cache across title/world transitions; unavailable early cues are dropped. No model, world field or simulation rule is involved.

Audio (362): optional checked profile voicePitch is presentation-only. Local bubble queue identities and revealed text feed a runtime speech-blip controller after screen projection. It limits each audible villager to one40ms pitched cue per120ms, consumes hidden text quietly and resets on load. No speech synthesis or prompt/schema version change is involved.

Audio (363): the preference port includes optional muteUnfocused, defaulted on for old callers. Game main owns focus/blur/visibility listeners that ramp only the master, retaining bus gains and simulation timing; disposal removes them before closing audio.

Gate repairs (2026-10-26): player talk can interrupt stationary waits, while NPC encounter eligibility stays strict. Actor-free claims must name every thing/place. A pure minds speech guard deflects lexical will_lie assertions across public NPC output paths, allowing only an earned direct player question from day3 with two nonsecret required clues and nonnegative trust. Known facts outrank conversation history in turn@6/reply@7; reply grounding is explicit. This guard retains lexical limits and does not claim model-quality targets. Both long real-model batches are deferred by the author until the external GPU is available; no further local model evaluations are authorized.

Full-cast locations (364): ALL_LOCATIONS/ALL_LOCATION_EDGES compose the preserved ten-place starter graph with six new homes/workplaces. The checked graph has sixteen connected places; this data-only spec does not alter the map or runtime default. The layout pipeline remains authoritative for365 rather than rebuilding the superseded single-GLB map.

Map v2 (365): the current layout gains six existing art-kit buildings, six zones, five doors, fourteen anchors, twelve slots and eleven paths. All original item IDs and legacy files remain;22 decorations are relocated. The bridge activates ALL_LOCATIONS/ALL_LOCATION_EDGES with the starter three profiles, and map/indoor/ambience readers use those places. Layout checks explicitly receive full content; legacy GLB checks retain starter content. Runtime Recast rebuilds from the existing ground and expanded blockers, without a second map pipeline or new interiors.

The map reader recognizes the complete exact legacy zone set for historical GLB fixtures, rather than accepting arbitrary missing full-map zones. Navigation tests also route from the player spawn to every authored anchor, proving new areas are connected in3D as well as in the sim graph.


### Scheduled cast arrivals (376)

A timeline `arrive` may name an existing `npcId`. Applying that mystery stages the future arrival off-map with an optional actor `offMap` flag; its home remains a valid location ID, not a visible presence. Off-map actors cannot act, talk, witness village events, think, reflect or render. Needs remain unchanged while absent. Arrival records `presentSince` and advances the speech cursor so no pre-arrival village events become observations or overheard lines. At the due event the timeline makes the actor available at its destination and emits the existing typed arrival scene once. The seed owns this story timing, with no villager-name branch. A no-mystery sandbox has no story arrival timeline and starts profiles at home normally. Optional save fields preserve older saves without rewriting their hashes.

### Sleeping through the night (383)

The bed is ordinary fixed content tagged `bed`. A checked sleep request validates proximity by simulation location, night, and a free player. The sim records existing `used`/`waited` events and a sleeping busy interval without adding player stamina. A worker-owned transition pauses the real-time step, waits for existing model work, advances ordinary ticks to06:00 and runs the same minds/conversation/background pipeline with explicit sleep-transition permission for reflections. Runtime transition flags are not game truth or save fields. The final awake world is autosaved; presentation fades and morning cards belong to UI. Invalid requests leave the world unchanged, and termination/load guards protect an in-progress transition.

Returning to title (385) is a UI confirmation followed by the existing world exit. The menu offers an explicit save to the autosave slot, return without saving, or cancel. Save-and-return awaits main-thread durable storage before invoking the title intent; a failed save keeps the run and confirmation open. Pending completions are scoped to the mounted confirmation and current game actions. World disposal stops the simulation client and terminates its worker before the static title is presented. No save slots or assets are removed.
