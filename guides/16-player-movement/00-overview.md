# The player in the village

Covers: 229–236. Last updated: 2026-10-25.

The player walks with WASD or arrows, blends idle and walk, stays on the navigation mesh and reports named location changes to the simulation. E/Space emits an interaction intent for the same target shown by the gold marker. This covers the whole phase.

[createPlayerActor](../../src/game/actors/player-actor.ts#createPlayerActor) receives the loaded asset store, a `modelKey` (default `player`), the village's north and its player spawn. It asks the navmesh for the closest walkable point within four metres. An unusable spawn fails with a named error rather than displaying a player in water. The caller skips creation when navigation or the model is unavailable.

The [manifest](../../src/game/assets/manifest.ts) now loads `assets/art/characters/reference-humans/cloaked-traveler.glb`, a naturally proportioned, clothed human with an embedded texture set and the same clip names. Its 53-bone Blender rig exports idle, walk, talk (`interact-right`) and sit. The [character README](../../assets/art/characters/reference-humans/README.md) records the four supplied references, CC0 anatomical source, editable Blender files and first-pass limitations. The original Kenney player is retained with its historical [preparation notes](../../assets/art/characters/NOTES.md).

[instantiateModel](../../src/game/assets/instantiate.ts#instantiateModel) copies the loaded container into the scene. A separate `player` transform holds the position and marker facing, measured clockwise from village north. The actor stops other clips and creates an idle/walk animator when the model has animation groups. Render meshes receive shadows and join the existing sun's caster list when shadows are enabled. No extra light or shadow map is created. The actor setup costs O(M + A) for its meshes and animation groups with O(1) animation work each frame.

The [world state](../../src/game/states/world-state.ts#createWorldState) exposes the actor as `WorldServices.player`. The camera reads the actor's position, falling back to the spawn when there is no actor. On exit, the actor removes its shadow casters, copied model and transform before the world removes navigation and lighting. The source container remains available for another entry. The simulation keeps named locations rather than coordinates; the player reports zone changes through a checked bridge command.

Run `npm run dev` and look at `spawn:player-start`; `?navmesh` shows walkable ground. `npm test -- src/game/actors/player-actor.test.ts` loads the current cloaked human and village with Babylon's real loader, checks placement, physical height, shadow registration, idle animation and removal/re-entry. A GPU browser check on Brave/Chromium with Apple M4 Pro Metal confirmed the character is visible at spawn; overview and close-up screenshots were inspected. The executable guide walkthrough uses a simple box as a schematic model to make the same input, movement, zone reporting, selection and ownership code runnable in the guide browser.

| File | Role |
|---|---|
| `src/game/actors/player-actor.ts` | The player instance, placement and cleanup |
| `src/game/assets/manifest.ts` | The shipped player asset key and hashed URL |
| `src/game/states/world-state.ts` | Actor lifetime, sampled input, zone reports, interaction and camera target |
| `src/game/actors/animator.ts` | Per-model clip names, weight fades and playback speed |
| `src/game/actors/player-controller.ts` | Camera-relative steps and facing |
| `src/game/actors/player-zone-sync.ts` | Debounced zone reports |
| `src/game/input/input-state.ts`, `movement-input.ts` | Input contract and keyboard source |
| `src/game/interaction/` | Target registration, intent events and gold marker |
| `src/sim/player/location.ts` | Player-only immediate named arrival |
| `assets/art/characters/reference-humans/cloaked-traveler.glb` | Current player with embedded textures and clips |
| `assets/art/characters/NOTES.md` | Source, palette and scale |

## Animation blending (230)

[createAnimator](../../src/game/actors/animator.ts#createAnimator) resolves the names in `PLAYER_ANIMATIONS` against the copied groups. Idle and walk run together with complementary weights, reaching the new pose over 0.2 seconds. Reversing during a fade starts from the current weights. The walk clip's nominal stride rate is tuned for 2.5 metres/second; playback scales by actual ground speed divided by that value. A blocked player therefore returns to idle. Optional names reserve talk, wave and pick-up for later, without playing emotes. The sun's cached shadow map is refreshed for animated silhouettes.

## Keyboard movement (231)

[createMovementInput](../../src/game/input/movement-input.ts#createMovementInput) reads WASD and arrows, cancels opposing directions and normalises diagonals. Blur, focus changes and hidden tabs clear held keys. Text fields and browser shortcuts keep their key events. `WorldServices.setInputSuspended` is the future UI hook.

[createPlayerController](../../src/game/actors/player-controller.ts#createPlayerController) projects the camera direction onto the ground and derives screen-right from it. At 2.5 m/s, one second travels the same distance in any direction. Turning uses the shortest angular difference with exponential easing. Frames longer than 0.1 seconds discard excess time to avoid jumping after a background tab. The world owns and removes the frame observer and input listeners.

## Staying on walkable ground (232)

`Navmesh.moveAlong` in [createNavmesh](../../src/game/map/navmesh.ts#createNavmesh) starts from the current polygon, moves across connected surface polygons and clamps against boundaries. It then reads the final polygon height. This retains wall sliding and prevents closest-point snapping across a narrow blocked strip. Every frame moves at most 0.25 metres. If navigation fails, the player stays put. Only actual horizontal displacement drives the animator, so pushing into a wall becomes idle.

The real village test repeatedly walks into building and well blockers, tests the river bank and checks sliding along it. No physics engine or NPC pushing is used.

## Sending the player location (233)

[createPlayerZoneSync](../../src/game/actors/player-zone-sync.ts#createPlayerZoneSync) samples `zoneAt` after movement. Spawn sends immediately; a new zone must remain stable for 0.15 seconds before another command. Edge flicker resets that timer. Unzoned paths retain the last location, because the simulation has named places rather than coordinates.

The checked bridge `PlayerCommand` now includes `setPlayerLocation`. [setPlayerLocation](../../src/sim/player/location.ts#setPlayerLocation) accepts any existing destination for the player only, cancels a pending simulated walk, ends a conversation left behind, and emits ordinary moved/arrived events with zero travel minutes. NPC primitives still use graph travel times. Duplicate reports do nothing and unknown destinations are refused. Worker integration tests confirm the updated snapshot and arrival event.

## Interaction intent (234)

[createPlayerInteraction](../../src/game/interaction/player-interaction.ts#createPlayerInteraction) selects the nearest enabled target within 1.5 metres and a 60-degree half cone around the model's facing. Stable id order breaks distance ties. The state exposes `interaction.register` for future villager/object renderers, with live position callbacks and a removal function. Current fixed scenery uses authored object points only while its object appears directly at a location in the latest snapshot. No invisible villagers or loose-object positions are invented.

E or Space emits one `InteractEvent` per press through `interaction.onInteract`. Holding a key cannot repeat it. Selection is recalculated when a press is handled. This is a state event only, with no simulation action, tooltip or dialogue. Focus and UI suspension also clear queued interactions.

## Highlighting the target (235)

[createInteractHighlight](../../src/game/interaction/interact-highlight.ts#createInteractHighlight) draws one small emissive gold marker above the selected object or villager. It follows the exact live target used by E, with a small bob unless reduced motion is on. Selection loss hides it immediately. The marker adds one cheap mesh and material, with no extra light, shadow caster or post-processing pass. World exit removes both.

## Input abstraction (236)

[InputState and InputSource](../../src/game/input/input-state.ts) define a single sample with screen-axis movement and an interaction press edge. The world reads once per frame, passes that sample to the movement controller, then handles its interaction flag. Keyboard input implements the source contract; an injected analog sample also works in tests. Future touch or gamepad sources can replace the keyboard source. No touch controls or new devices are added now.

The phase is complete. Phase 17's villagers register themselves as live `npc` targets with this interaction system ([villagers on screen](../17-npc-rendering/00-overview.md)); loose-object renderers in phase 18 will do the same.

The supplementary `src/game/assets/reference-humans.test.ts` loads all four current exports and checks embedded textures, clip names, skinning, scale, feet and forward facing. `npm run characters` opens a dev-only orbit viewer of the actual exports with Idle/Walk/Talk and a face view. `npm run art:characters` rebuilds editable sources and compressed exports.

Spec 333 passes validated live key bindings through GameUiLink into movement input. Remapped primary movement/interact keys replace the originals; arrows and Space remain alternatives. The source still clears held keys on focus loss and respects overlay ownership.
