# Villagers on screen

Covers: 237–251. Last updated: 2026-10-25.

The three villagers now stand, walk, talk and think in the 3D village. Nothing here decides anything: the sim says where each villager is, when they set off, when they arrive and what they say, and the game draws it. Each villager is a copy of their own model, walks round buildings on the navmesh, timed so they arrive when the sim says, stands at an anchor of their own, goes indoors through a door, and has bubbles, an activity icon and a name label pinned over them in HTML.

[createVillagers](../../src/game/actors/villagers.ts#createVillagers) holds it all together. The [world state](../../src/game/states/world-state.ts#createWorldState) makes it once the village and its places are read, passes it every snapshot, event batch and thinking set from the sim client, and calls its `update` once a frame. It is `WorldServices.villagers`, null when there is no village (the world-state tests without one).

| File | Role |
|---|---|
| `src/game/actors/villagers.ts` | The villagers system: models, movement, clips, bubbles, labels, interaction targets, debug lines |
| `src/game/actors/npc-actor.ts` | One villager's model: copy, tint, shadows, opacity |
| `src/game/actors/npc-move-sync.ts` | Walks from `moved` / `arrived` events and snapshots, anchors, doors, facing |
| `src/game/actors/game-clock.ts` | The render-side game time from snapshots: speed and pause |
| `src/game/actors/anchor-assignment.ts` | Which anchor each villager at a place takes |
| `src/game/actors/facing.ts` | Yaw helpers: compass facing, facing a point, turning |
| `src/game/actors/animator.ts` | Clips: idle/walk blending, poses, pausing |
| `src/game/actors/activity-look.ts` | An activity label's pose and icon, from the content table |
| `src/game/map/paths.ts` | Paths on the navmesh: corners, length, the point at a distance |
| `src/game/map/path-cache.ts` | Paths between spots, asked once |
| `src/game/map/spawn-points.ts` | Anchors, the player start and (from 250) the indoor places' doors |
| `src/game/bubbles/` | The HTML layer, speech text, the bubble queue, icons, one villager's pins, the CSS |
| `src/content/activities.ts` | Activity words → pose and icon |
| `src/content/npcs/*.ts` | Each villager's `look.modelKey` |
| `src/sim/npc-profile.ts` | `NpcLookSchema` (rendering only reads it) |
| `assets/art/characters/villager-*.glb`, `NOTES.md` | The prepared villager models and their source |

## The navmesh pathfinding skill (237)

`.claude/skills/navmesh-pathfinding/SKILL.md` keeps every session to the same rules: the sim decides where, the navmesh only how to walk there; the navigation plugin V2 is created asynchronously and matches `@babylonjs/core`'s version; paths are cached between anchors; a villager is put on their anchor on `arrived`; the navmesh is built once on load. `@babylonjs/addons`, which `navmesh.ts` imports the plugin from, is now a direct dependency pinned at 9.31.0 (before, only the Inspector brought it in).

## One model per villager (238)

Each villager's profile in `src/content/npcs/` has a `look`: the `modelKey` of a model in the [manifest](../../src/game/assets/manifest.ts), and an optional `tint` (`#rrggbb`). `NpcLookSchema` in `src/sim/npc-profile.ts` checks it like the rest of the profile, but nothing in the sim or the prompts reads it. Mara and Elda keep their Meadow-palette Kenney Mini Characters models, scaled to 1.6 m with feet at zero and 32 source clips retained. Tom now uses the naturally proportioned `reference-humans/woodcutter.glb`, with tan work shirt, green trousers, beard, embedded fabric/leather maps and four compatible clips. It is one of four separate models based on the author's four supplied references. The [character README](../../assets/art/characters/reference-humans/README.md) covers Blender sources, CC0 anatomy, rebuild and review commands, and the remaining facial/hair/cloth refinement. The retained older Tom file is recorded in [asset notes](../../assets/art/characters/NOTES.md).

[createNpcActor](../../src/game/actors/npc-actor.ts#createNpcActor) copies the model with `instantiateModel` (so villagers sharing a model share its geometry, and each gets their own skeleton and animation groups), parents it under a node named after the villager, and adds its meshes to the sun's shadow casters. A tint is multiplied into the villager's own copies of the materials, so it never changes anyone else. `setOpacity` fades the whole model (250); at 0 the node is disabled, so a hidden villager costs no skinning. A villager whose model isn't loaded is skipped with a warning.

The first snapshot puts each villager down at their place: at their anchor outdoors, at the door indoors (250). At the start of a game all three are at home.

## Paths (239) and the path cache (240)

[findPath](../../src/game/map/paths.ts#findPath) asks the navmesh for the corners of the shortest walk (Recast's straight path, string-pulled round buildings, stalls and the well) and [simplifyCorners](../../src/game/map/paths.ts#simplifyCorners) keeps a short list: corners closer than 0.15 m merge, a corner the path turns less than 4° at is dropped. A path keeps each corner's distance from the start, so [pointAlong](../../src/game/map/paths.ts#pointAlong) finds the point at any distance by binary search, O(log C). If the navmesh has no path (two points not connected), the walk is a straight line: the sim still moves the villager, so the model must go too.

In this layout the walk from the river to the chapel is nearly straight, because nothing stands in its way (it passes 0.6 m from a stall, more than a villager's 0.35 m radius). The well and the buildings make detours: from one side of the well to the other is 8.2 m of path for 5 m as the crow flies, and from Elda's door to the tavern's the path goes round the houses. `src/game/map/paths.test.ts` checks both on the real village, and that every half metre of every river-to-chapel path is on walkable ground. In dev, `?paths` draws every villager's walk as a gold line, and `?paths=river,chapel` the path between two places' first anchors.

[createPathCache](../../src/game/map/path-cache.ts#createPathCache) keeps paths by `(from, to)` spot names: the same walk between two anchors asks Recast once. A villager starting away from any spot (a walk picked up from a snapshot, a correction) paths from the closest walkable point to where they stand, and that path isn't kept. The navmesh never changes after load, so nothing goes stale.

## Walking when the sim says (241)

[createNpcMoveSync](../../src/game/actors/npc-move-sync.ts#createNpcMoveSync) turns events into walks. A `moved` event gives the time a villager set off and the minutes the walk takes; the walk is the path from where the model stands to their spot at the destination, plus those two game times. Every frame the model stands at the same fraction of the path's length as the render clock is of the walk's time, and turns to face the way it goes. So the walk's speed is whatever makes the model arrive when the sim says, at any game speed.

An `arrived` event (or a snapshot saying the walk is over) puts a villager who is still walking on their spot. A snapshot that reports a walk no event announced (the first snapshot, a dropped batch) starts it from where the model stands, ending at the snapshot's `arrivesAt`; when the event comes after, the walk keeps its path and takes the event's timing. A snapshot that has a villager standing somewhere else than the model shows steps them there. The sim is always right.

Worked example: Tom leaves his cottage at 6:01 for the square, 13 minutes away. At 6:07:30 the clock is halfway through his walk, so he is halfway along the path. At 6:14 the sim's `arrived` comes; by then the model is on his anchor of the square (`src/game/actors/villagers.test.ts` checks this with the real worker; in the browser the model was 0.1–1.2 m from the spot when `arrived` landed, at five times normal speed).

## The render clock (241, 251)

[createGameClock](../../src/game/actors/game-clock.ts#createGameClock) is the game time on the drawing side. Snapshots come four times a second and the sim's minute is a whole number, so between them the clock runs on at the snapshot's `speed` (game minutes a real second) from when the minute last changed. It never goes back, runs no more than half a second of real time past the last snapshot (a stalled worker freezes it), and stands still while `paused`. Because walks read this clock, pausing stops every villager mid-path and a speed change speeds every walk, with no per-villager speed.

## Clips (242, 251)

[createAnimator](../../src/game/actors/animator.ts#createAnimator) (from the player's spec 230) now also holds a pose: what a character does standing still. `walk` plays while moving; standing, a villager plays `talk` while a speech bubble is up over them, else their activity's pose if the model has a clip for it, else `idle`. Every clip fades its weight towards its target over 0.2 seconds, so any change is a cross-fade; clips other than idle and walk start when they fade in and stop when they have faded out. `VILLAGER_ANIMATIONS` names the clips in the villagers' models: `talk` is `interact-right` and `sit` is `sit`; there is no fishing or sleeping clip, so those stay `idle`. The walk clip plays at ground speed over 2.5 m/s, capped at 3 times, so a hurried walk takes long strides instead of a blur.

[activityLook](../../src/game/actors/activity-look.ts#activityLook) reads an activity label's words against `ACTIVITY_LOOKS` in `src/content/activities.ts`; the first word in the table decides ("having a drink" → `drink` → sit and a mug icon). A label with no known word has no pose and no icon. Activities are free text, some written by a model, so it goes by words, not whole labels.

`setTimeScale(0)` while the game is paused freezes every clip mid-step (speed ratio 0) and holds the fades; walking speed and the walk clip's rate already follow the game speed through the clock. Idle, talk and sit play at their normal rate at any game speed (at 60 times they would be a blur).

## Anchors (243)

[assignAnchors](../../src/game/actors/anchor-assignment.ts#assignAnchors) gives the villagers at a place (or walking to it) its anchors in villager id order: the first id anchor 1, the next anchor 2. The same villagers always get the same anchors, whatever order they came in. When someone arrives or leaves, anyone standing whose anchor changed steps to the new one at 1.4 m/s (at most 4 seconds; while paused they are put there at once). More villagers than anchors wrap round: the tavern has 2 anchors for 3 villagers, which doesn't show because villagers at the tavern are inside (250). A standing villager faces their anchor's `facing`, or the middle of the place without one; two in a conversation face each other (from `conversation_started` until it ends).

## Bubbles (244–247)

[createBubbleLayer](../../src/game/bubbles/bubble-layer.ts#createBubbleLayer) is an HTML layer over the canvas (`.bubble-layer`, with `pointer-events: none`). Each pinned element is placed every frame where its point in the world lands on the screen, projected with the active camera and converted from render pixels to CSS pixels. It hides when the point is behind the camera or more than 80 px off the screen, and bubbles shrink a little with distance (full size at 40 m, between 0.75 and 1.1 times). Labels don't shrink. The styles in `src/game/bubbles/bubbles.css` use the token names from `ui-context.md` with their values as fallbacks, until `tokens.css` exists (261). There is no layer in Node tests (no DOM).

[createVillagerBubbles](../../src/game/bubbles/villager-bubbles.ts#createVillagerBubbles) gives each villager two pins: above the head (1.85 m) a row with the activity icon and the bubble, and under the feet the name label. It changes the DOM only when what it shows changes.

- **Thinking (245):** a small violet pill with three pulsing dots while the snapshot (or the sim client's thinking set) says the villager waits on a model call. Under reduced motion the dots hold still.
- **Speech (246):** a `said` event from a villager within 15 m of the player becomes a white bubble with ink text and a tail. [paginate](../../src/game/bubbles/speech-text.ts#paginate) wraps it at 28 characters a line, 3 lines a page; longer lines show `1/2`, `2/2` and page on. A page stays up 3 s plus a second per 10 characters, between 5 and 12 s, in real time at every game speed.
- **Queue (247):** [createBubbleQueue](../../src/game/bubbles/bubble-queue.ts#createBubbleQueue) keeps one queue per conversation, so its speakers alternate in the order they spoke, and one per villager for other lines. Speech replaces the thinking pill while it shows. Across queues each villager finishes their current line before another starts; waiting heads are chosen oldest first and only displayed pages use reading time. For example, if Mara starts a conversation while her solo line is still showing, the conversation waits and gets its full reading time afterwards. At most 3 lines wait behind each queue's head; older ones are dropped so bubbles don't fall far behind.

## Activity icons (248)

A villager standing at a long activity shows its icon beside the head: `sleep` (a big and a small Z), `fish`, `drink`, `bread`, `candle`, `hammer`, drawn by us as SVG in `src/game/bubbles/activity-icons.ts` in one stroke style, in lantern gold on a night-blue disc. The icon hides while they walk, and while a speech bubble is up (beside a wide bubble it would sit nearer a neighbour's head than theirs). Villagers sleep at home, so usually indoors; the z shows for anyone sleeping outdoors.

## Name labels (249)

A villager's name shows under their feet when the pointer is over them on the screen ([pointerOver](../../src/game/bubbles/villager-bubbles.ts#pointerOver), from the projected feet and head, with no 3D picking), when they are within talk range (the 1.5 m interaction range), or when they are the interaction target. Labels are 14 px at every zoom step. Villagers are also interaction targets now (kind `npc`, live position, only while shown), so the gold marker and E/Space work on them; E still only emits an intent.

## Indoors (250)

`readSpawnPoints` also reads each indoor place's `door:` point, snapped onto the navmesh. At an `indoors` place a villager's spot is its door: they walk to it and fade out over 0.6 s; leaving, they fade in at the door as they set off. If a visible villager reaches the door with speech still showing, the fade waits for that speech to finish, including its remaining pages. An already hidden villager stays hidden even if they speak inside. A hidden villager shows no bubble, icon or label. Sleeping villagers are at home, so they are not in the street.

Standing near a villager lets you overhear new `said` events; it does not repeat an old line or start a conversation. The player dialogue UI arrives in phase 22, and E currently only emits the interaction intent. Villagers inside stay there until a model decision sends them out; they are not despawned.

## Pause and speed (251)

All of it reads the render clock: pausing stops every villager mid-path and every clip mid-step (the browser check held a walking villager's position and walk-clip frame exactly for 2 seconds), fades hold, and on resume they go on from there. A faster game speed makes walks faster through the same clock. Bubbles keep their reading time in real seconds.

## What it costs

Three skinned models and their animation groups, one HTML element pair per villager moved each frame, a navmesh height query per walking villager per frame, and the sun's cached shadow map refreshed every frame (the player already refreshed it). Paths are asked once per pair of spots. Frame cost with the model running on the same GPU is not measured yet (phase 28).

## Try it

Run `npm run dev`. With the browser's default `mock` brain villagers stay at home doing their routine, hidden; build with `VITE_BRAIN_PROVIDER=ollama` and `VITE_OLLAMA_MODEL` (Ollama needs `OLLAMA_ORIGINS` for the page's address) to see them come out, walk, think and talk. Add `?paths` to see their walks. `npm test -- src/game/actors src/game/bubbles src/game/map/paths.test.ts src/game/map/path-cache.test.ts` runs the phase's tests, including the real village and models with the real sim worker.

`npm run characters` reviews all four new exports without running the simulation. The supplementary export tests load their real GLBs and check embedded maps, animation names, rig, forward facing, feet and metre scale. The reference iteration changes model URLs, preserving NPC identities and simulation decisions.


## Reviewing all four reference humans in the village

`npm run render` opens `/tools/map-showcase/index.html?characters=1`. The player and Tom already use the cloak and workwear designs in the real game. The preview additionally loads the tunic traveler and vest villager, so all four can be reviewed together without inventing new simulation identities. The plain showcase remains an environment view when `characters` is absent.

The preview's [character helper](../../tools/map-showcase/characters.ts) copies each real GLB through the game's asset lifecycle, registers its shadow casters and uses the shared animator and navmesh paths. Idle, Walk, Talk and Sit controls apply to the group, while the selector follows one model or shows all four. Drag or scroll changes the orbit camera. Depth-of-field focus follows that camera's radius, including close-ups. Staged routes and poses are visual review, not NPC decisions. Page exit removes actor copies, animations, shadow casters and camera before disposing the village's sources.

New 30-second landscape and portrait captures, scripts and reproduction commands are recorded in [the video progress note](../../context/progress/reference-human-videos.md). Earlier videos remain separate and unchanged.

Phase 18 now attaches the first visible held item to Tom's mapped `hand_r` joint (and the player's matching joint). Models without a hand use a PNG in the existing bubble layer. Item visibility follows the actor's fade. See [object rendering](../18-object-rendering/00-overview.md) for the snapshot contract, node map and lifecycle.

Spec 331 optionally supplies live GamePreferences to the bubble queue through createVillagers. Text reveals at the selected rate and reading duration follows the chosen minimum. Covered lines retain their reveal/reading progress. Existing callers keep the original defaults.

Spec 332 applies text scale, high contrast and reading spacing to the separate bubble layer through `applyBubbleAccessibility`. Reduced motion now includes the player's live preference as well as OS/query preferences, affecting camera smoothing, environment and lighting transitions alongside the thinking pulse.
