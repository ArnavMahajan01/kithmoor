# File Map and Glossary

Covers: specs 025–052e. Last updated: 2026-10-25.

## File map

Every file from this phase, what it is for, and the main things it exports. Each `x.ts` has an `x.test.ts` beside it unless noted.

### `src/sim/` — the rules

| File | Purpose | Main exports |
|---|---|---|
| [clock.ts](../../src/sim/clock.ts) | Game time and parts of the day | `GameTime`, `toTotalMinutes`, `fromTotalMinutes`, `advanceTime`, `compareTime`, `formatTime`, `timeOfDay`, `TIME_OF_DAY_STARTS`, `GameTimeSchema` |
| [locations.ts](../../src/sim/locations.ts) | Places, paths, the graph | `LocationSchema`, `LocationEdgeSchema`, `buildLocationGraph`, `LocationGraph` |
| [pathing.ts](../../src/sim/pathing.ts) | Shortest route | `findRoute`, `Route` |
| [properties.ts](../../src/sim/properties.ts) | The closed property list | `PROPERTY_VOCABULARY`, `PropertyName`, `isKnownProperty`, `propertyKind`, `PropertyNameSchema` |
| [object-look.ts](../../src/sim/object-look.ts) | Optional visual metadata (252), ignored by rules | `ObjectLooksSchema`, `ObjectLooks`, `parseObjectLooks` |
| [objects.ts](../../src/sim/objects.ts) | What an object is | `ObjectSchema`, `WorldObject`, `isContainer`, `isClosed`, `CONTAINER_TAG` |
| [placement.ts](../../src/sim/placement.ts) | Where objects are | `PlacementSchema`, `Placement`, `locationOf`, `contentsOf`, `validatePlacements`, `missingPlacements` |
| [actors.ts](../../src/sim/actors.ts) | What every actor shares | `ActorState`, `PendingAction`, `ActorId`, `PLAYER`, `actorsAt`, `getActor`, `isBusy`, `IDLE_ACTIVITY` |
| [npc-profile.ts](../../src/sim/npc-profile.ts) | A villager's fixed personality, and their look/speech pitch (read only by presentation) | `NpcProfileSchema`, `NpcProfile`, `NpcLookSchema`, `RoutineEntrySchema`, `GOALS_MAX`, limits |
| [routine.ts](../../src/sim/routine.ts) | The habit that applies now | `currentRoutine` |
| [npc-state.ts](../../src/sim/npc-state.ts) | A villager's changing condition | `NpcState`, `clampStat`, `withEnergy`, `withHunger`, `createNpcState`, `NPC_START` |
| [inventory.ts](../../src/sim/inventory.ts) | What an actor carries (derived) | `inventoryOf`, `isHolding`, `canCarryMore`, `CARRY_LIMIT` |
| [world.ts](../../src/sim/world.ts) | The whole world and how to create one | `WorldState`, `createWorld`, `START_TIME`, `PLAYER_START` |
| [snapshot.ts](../../src/sim/snapshot.ts) | Safe copies | `snapshotWorld`, `deepFreeze` |
| [events.ts](../../src/sim/events.ts) | The 19 event types | `WorldEventSchema`, `WorldEvent`, `EVENT_TYPES`, `NewEvent` |
| [event-log.ts](../../src/sim/event-log.ts) | Adding and querying events | `appendEvent`, `eventsSince`, `eventsAt`, `eventsBy`, `eventsAfter`, `eventNumber`, `EVENT_LOG_CONFIG` |
| [perception.ts](../../src/sim/perception.ts) | What a villager sees and hears | `perceive`, `markPerceived`, `visibleObjectsAt`, `Perception` |
| [perception-text.ts](../../src/sim/perception-text.ts) | Perception as prompt text | `renderPerception`, `buildNames`, `NameLookup`, `PLAYER_DISPLAY_NAME` |
| [referee-calls.ts](../../src/sim/referee-calls.ts) | Counts of referee calls per day and villager | `recordRefereeCall`, `refereeCallsFor`, `refereeCallsOn` |
| [relationships.ts](../../src/sim/relationships.ts) | Trust, affection and notes between villagers and towards the player | `createRelationships`, `adjustRelationship`, `applyRelationshipRule` |
| [goals.ts](../../src/sim/goals.ts) | Replacing goals with pinned ones kept, the opinion of the player | `setGoals`, `pinGoals`, `setOpinionOfPlayer` |
| [memory/](../../src/sim/memory/) | Memory records, observations, importance, recency, pruning, reflection jobs | see [07-memory](../07-memory/00-overview.md) |
| [conversation/](../../src/sim/conversation/) | Conversations: encounters, cooldowns, sessions, gossip topics, keeping them in step | see [09-npc-conversations](../09-npc-conversations/00-overview.md) |
| [player/](../../src/sim/player/) | Player commands, talking, the player's line, the journal | see [10-player-in-sim](../10-player-in-sim/00-overview.md) |
| [knowledge/](../../src/sim/knowledge/) | Facts, who knows them, secrets, seeing facts happen, checking claims, rumors, lies | see [08-knowledge](../08-knowledge/00-overview.md) |
| [invariants.ts](../../src/sim/invariants.ts) | Impossible-state checker | `checkInvariants`, `assertInvariants` |
| [scheduler.ts](../../src/sim/scheduler.ts) | Time passing, finishing actions, plans, and who's due | `tick`, `dueThinkers` |
| [needs.ts](../../src/sim/needs.ts) | Energy and hunger over time | `NEEDS`, `applyNeeds`, `SLEEP_ACTIVITY` |
| [event-text.ts](../../src/sim/event-text.ts) | Events as sentences | `describeEvent` |
| [think-schedule.ts](../../src/sim/think-schedule.ts) | When to think next | `scheduleNextThink`, `THINK_SCHEDULE`, `ThinkReason` |
| [thinking.ts](../../src/sim/thinking.ts) | Marking a villager as waiting on a model | `startThinking`, `finishThinking` |
| [test-world.ts](../../src/sim/test-world.ts) | Starter world for tests (no test file) | `starterWorld`, `starterWorldInput` |
| `starter-*.test.ts` | Check the content files against the schemas | (tests only) |

### `src/sim/actions/` — what villagers can do

See the [actions guide](../03-actions/00-overview.md): `types.ts`, `rejection.ts`, `move-to.ts`, `pick-up.ts`, `drop.ts`, `give.ts`, `say.ts`, `wait.ts`, `use-rules.ts`, `use-match.ts`, `use.ts`, `executor.ts`, `plan-state.ts`, `plan.ts`, `interrupt.ts`, `complete.ts`, `common.ts`.

### `src/content/` — the data

| File | Purpose |
|---|---|
| [locations.ts](../../src/content/locations.ts) | 10 places and 11 paths, plus id constants |
| [objects.ts](../../src/content/objects.ts) | 15 objects and `starterPlacements`, plus id constants |
| [use-rules.ts](../../src/content/use-rules.ts) | 13 rules for using things |
| [npcs/](../../src/content/npcs) | `mara.ts`, `tom.ts`, `elda.ts` (each with a `look.modelKey`), `ids.ts`, and `index.ts` exporting `STARTER_NPCS` |
| [activities.ts](../../src/content/activities.ts) | Activity words → the pose a villager plays and the icon shown over them (`ACTIVITY_LOOKS`); see [phase 17](../17-npc-rendering/00-overview.md) |

### `src/bridge/` — the sim worker and its client (phase 13)

| File | Purpose |
|---|---|
| [starting-world.ts](../../src/bridge/starting-world.ts) | The world a game starts from: `createStarterWorld`, `startingWorld` |
| [protocol.ts](../../src/bridge/protocol.ts), [render-snapshot.ts](../../src/bridge/render-snapshot.ts), [npc-mind.ts](../../src/bridge/npc-mind.ts), [worker-host.ts](../../src/bridge/worker-host.ts), [sim-worker.ts](../../src/bridge/sim-worker.ts), [sim-client.ts](../../src/bridge/sim-client.ts) | See [13-worker-bridge](../13-worker-bridge/00-overview.md) |

### `src/game/` — the 3D game (phase 14)

| File | Purpose |
|---|---|
| [main.ts](../../src/game/main.ts), [config.ts](../../src/game/config.ts), [graphics-settings.ts](../../src/game/graphics-settings.ts), [states/](../../src/game/states), [assets/](../../src/game/assets), [loading-bar.ts](../../src/game/loading-bar.ts), [dev/inspector.ts](../../src/game/dev/inspector.ts), [test-context.ts](../../src/game/test-context.ts) | See [14-babylon-bootstrap](../14-babylon-bootstrap/00-overview.md) |
| [map/](../../src/game/map) | The village in the game: names, `addVillage`, the overview camera, the meshopt decoder; see [15-maps](../15-maps/02-the-village-in-the-game.md). The layout file, the model catalog, `createLayoutScene` and the layout loading; see [15b-map-editor](../15b-map-editor/01-the-layout-village.md) |
| [actors/player-actor.ts](../../src/game/actors/player-actor.ts) | Player model, animation, movement, input and interaction; see [phase 16](../16-player-movement/00-overview.md) |
| [actors/villagers.ts](../../src/game/actors/villagers.ts), [actors/npc-actor.ts](../../src/game/actors/npc-actor.ts), [actors/npc-move-sync.ts](../../src/game/actors/npc-move-sync.ts), [actors/game-clock.ts](../../src/game/actors/game-clock.ts), [actors/anchor-assignment.ts](../../src/game/actors/anchor-assignment.ts), [map/paths.ts](../../src/game/map/paths.ts), [map/path-cache.ts](../../src/game/map/path-cache.ts), [bubbles/](../../src/game/bubbles) | The villagers on screen: models, timed walks on the navmesh, anchors, doors, clips, bubbles, icons and name labels; see [phase 17](../17-npc-rendering/00-overview.md) |
| [look/](../../src/game/look) | The sun, sky fill, shadows, post-processing, terrain textures (`terrain-material.ts`), curved meadow, river effects, landscape ring (`landscape.ts`) and road/bank stones (`ground-details.ts`); see [15-maps](../15-maps/03-light-and-the-look.md) |
| [src/main.ts](../../src/main.ts) | The page's entry: calls `startGame` on `#game` |

### `tools/maps/` and `assets/maps/` — the village scene (phase 15)

| File | Purpose |
|---|---|
| [build_village.py](../../tools/maps/build_village.py), [build-village.ts](../../tools/maps/build-village.ts), [scene-nodes.ts](../../tools/maps/scene-nodes.ts), [village-content.ts](../../tools/maps/village-content.ts), [check-village.ts](../../tools/maps/check-village.ts) | `npm run map:build` / `map:check`; see [15-maps](../15-maps/00-overview.md) |
| [assets/maps/](../../assets/maps) | `village.layout.json` (the village the game loads, spec 220d), and the older `village.glb` with its source `village.blend` |
| [village-to-layout.ts](../../tools/maps/village-to-layout.ts), [village-parts.ts](../../tools/maps/village-parts.ts) | `npm run map:to-layout`: the old village as the first layout; see [15b-map-editor](../15b-map-editor/01-the-layout-village.md) |

### `tools/art/` and `assets/models/` — the model library (phase 15b)

| File | Purpose |
|---|---|
| [kit.py](../../tools/art/kit.py), [buildings/](../../tools/art/buildings) | The art kit and the scripts that build our models in Blender |
| [build-art.ts](../../tools/art/build-art.ts), [check-art.ts](../../tools/art/check-art.ts), [catalog-tools.ts](../../tools/art/catalog-tools.ts), [catalog-file.ts](../../tools/art/catalog-file.ts), [measure-model.ts](../../tools/art/measure-model.ts), [optimise.ts](../../tools/art/optimise.ts) | `npm run art:build` / `art:check`; see [15b-map-editor](../15b-map-editor/01-the-layout-village.md) |
| [references/](../../tools/art/references) | Each art batch's credits, report and per-asset notes |
| [assets/models/](../../assets/models) | The optimised models by category and `catalog.json` |

### `src/shared/` — small tools

See [11-shared-helpers.md](11-shared-helpers.md).

### `src/ui/` — the HTML overlay (phase 19)

| File | Purpose |
|---|---|
| [mount.tsx](../../src/ui/mount.tsx), [app.tsx](../../src/ui/app.tsx), [debug-clock.tsx](../../src/ui/debug-clock.tsx), [state.ts](../../src/ui/state.ts), [sim-feed.ts](../../src/ui/sim-feed.ts), [sim-context.tsx](../../src/ui/sim-context.tsx), [icons.ts](../../src/ui/icons.ts), [styles/](../../src/ui/styles/tokens.css) | The mount, tokens, fonts, frame classes, UI store and sim hooks; see [19-ui-foundation](../19-ui-foundation/00-overview.md) |
| [hud.tsx](../../src/ui/hud.tsx), [styles/hud.css](../../src/ui/styles/hud.css) | The HUD (phase 20): clock, place, speed, pause menu, action bar, the model status dot; see [20-hud](../20-hud/00-overview.md). The status rules are in [bridge/model-status.ts](../../src/bridge/model-status.ts) |
| [components/](../../src/ui/components/panel.tsx), [preview/](../../src/ui/preview/preview.tsx), [item-icons.ts](../../src/ui/item-icons.ts) | The component primitives and the dev preview page; see [components and preview](../19-ui-foundation/01-components-and-preview.md). Item icons: [phase 18](../18-object-rendering/00-overview.md) |

### `tools/` — terminal and browser tools

| File | Purpose |
|---|---|
| [tools/shared/starter-world.ts](../../tools/shared/starter-world.ts) | Re-exports `createStarterWorld(seed)` from [src/bridge/starting-world.ts](../../src/bridge/starting-world.ts) |
| [tools/worker-page/](../../tools/worker-page) | `npm run worker:page`: the dev page that starts the sim worker and logs what comes back ([worker bridge](../13-worker-bridge/01-worker-and-client.md)) |
| [tools/demo/](../../tools/demo) | `npm run demo`: [demo.md](../dev-tools/demo.md) |
| [tools/viewer/](../../tools/viewer) | `npm run viewer`: [viewer.md](../dev-tools/viewer.md) |
| [tools/ui-art/](../../tools/ui-art/build.ts) | `npm run ui:art`: draws the UI frames and recolours the icons; `npm run ui:options`: the frame-style comparison page ([phase 19](../19-ui-foundation/00-overview.md)) |

Player runtime: [input](../../src/game/input), [interaction](../../src/game/interaction), and [player location sync](../../src/sim/player/location.ts); see [phase 16](../16-player-movement/00-overview.md).

## Glossary

| Term | Meaning |
|---|---|
| **Actor** | Anything that can act or carry things: a villager or the player |
| **Adjacency list** | A graph stored as "for each place, the places next to it" |
| **Binary search** | Finding something in a sorted list by repeatedly checking the middle |
| **Branded id** | A text id that TypeScript treats as its own type, so an object id can't be used as a villager id |
| **Closed vocabulary** | A fixed list nothing outside it may join (properties, event types) |
| **Content** | Game data in `src/content`: the places, objects, and villagers |
| **Cursor** | A number remembering "how far I have got". Here: `heardUpTo` |
| **Derived data** | Information worked out from the single source of truth when needed, never stored separately |
| **Determinism** | The same starting point always gives the same result |
| **Dijkstra's algorithm** | The standard method for shortest routes on a graph with positive distances |
| **Discriminated union** | A type that is one of several variants, each tagged with a `type` field |
| **Event** | A record that something happened. Every change should produce one |
| **Invariant** | A rule that must always be true (e.g. "every object has exactly one placement") |
| **Immutable / pure** | A function that doesn't change its inputs and depends on nothing hidden |
| **NPC** | "Non-player character": a villager |
| **Perception** | What one villager can see and hear right now |
| **Placement** | Where an object is: at a place, held by someone, or inside a container |
| **Plain data** | Only numbers, text, true/false, null, lists, and plain objects: safe to save as JSON |
| **Profile / state** | A villager's fixed personality / their changing condition |
| **Property** | A named fact about an object from the closed list (`locked`, `wet`, `value`, …) |
| **Result** | A return value that is either `{ ok: true, value }` or `{ ok: false, error }` |
| **Schema** | A Zod description of what valid data looks like; also produces the TypeScript type |
| **Seed** | A number that fixes the sequence of "random" numbers |
| **Signal** | A small piece of UI state that re-renders whatever reads it when it changes (`@preact/signals`) |
| **Snapshot** | A safe, separate copy of the world for something to read |
| **Tick** | One step of the clock, advancing time by some minutes |
| **Token (design)** | A named colour, size or motion length in `tokens.css` that every UI style uses instead of a literal value |
| **Visible** | In the room, not `hidden`, and not inside a closed or hidden container |
| **Zod** | The library used for schemas |

Map editor additions: [shared checks](../../src/game/map/checks), [linked prefabs](../../src/game/map/prefabs.ts), and [draft play-test URLs](../../src/game/map/playtest.ts); see [Edit the village](../15b-map-editor/04-edit-the-village.md).

Editor environment preview: [viewport.ts](../../tools/editor/viewport/viewport.ts) owns the shared effects, and [meadow-surface.ts](../../tools/editor/viewport/meadow-surface.ts) supplies a blocker-footprint sampler for decorative grass. See [the editor](../15b-map-editor/02-the-editor.md).


## Dialogue additions

See [phase 22](../22-dialogue/00-overview.md) for `src/ui/dialogue.tsx`, `src/bridge/dialogue-state.ts`, `src/sim/player/offers.ts`, `src/brain/partial-say.ts`, streaming in `openai-compatible-client.ts`, and `src/minds/prompts/quick-replies.ts`. Pending offers are proposals retained in a conversation until the player resolves them.
