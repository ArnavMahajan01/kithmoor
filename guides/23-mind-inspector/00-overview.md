# Looking inside a villager's mind

Covers: specs 298–305. Last updated: 2026-10-24.

Press M to toggle the right-side enamel panel. Click a visible villager to select them, or use the keyboard-accessible selector inside the panel. The header shows their name and role with the existing violet mind accent. Escape closes the inspector; typing in a field never toggles it.

[MindInspector](../../src/ui/mind-inspector.tsx) reads selection from [UI state](../../src/ui/state.ts) and names/roles from the [sim feed](../../src/ui/sim-feed.ts). Roles arrive in the worker's checked ready message. Selection is local UI state and cannot change the simulation. The selected mind arrives on demand through `inspectNpc`, with current thought, intent, plan and thinking state.

[createNpcSelection](../../src/game/interaction/npc-selection.ts) listens for left-click picks on the closest scene surface, then identifies its villager ancestor. Buildings occlude villagers. Its observer is removed on world exit. The [world state](../../src/game/states/world-state.ts) connects it through `GameUiLink`, keeping Babylon out of the overlay. Picking searches N actors in O(N) time and O(1) extra space per click; no per-frame search is added.

For example, click Tom and press M: the header reads Tom and his role. Close it and reopen it: the selection remains until another villager is selected. The simulation keeps running.

[useNpcMind](../../src/ui/use-npc-mind.ts) refreshes every half second only while the panel is open, never overlaps requests for a selection, and ignores responses after closing or changing villager. No history is retained. [describePlanStep](../../src/ui/inspector-plan.ts) turns the seven action types into readable labels using ready metadata.

Goals mark pinned entries explicitly. Mood and accessible 0–100 energy/hunger meters read the same mind response, so a refresh cannot mix needs from one villager with another. Energy 100 means rested; hunger 100 means starving. All values are read-only.

The memory list contains up to eight records actually included in the last decision prompt, in the prompt’s chronological order, with relative time and accessible importance dots. An optional `onMemories` observation in [decide](../../src/minds/decide/decide.ts) reports the recalled records after prompt budgeting. The worker keeps these separately from world truth. If the memory block was dropped, the list is empty. Opening the inspector never retrieves new memories or calls a model.

Relationships reuse the prompt’s `feelingWords` bands, supplied as phrases by the bridge. Player mode displays those words and the villager’s note, never trust/affection scores. Opinion of the player reads the reflection result; until then it says no opinion has formed. Polling refreshes both after reflection.

[createThoughtBubbles](../../src/game/bubbles/thought-bubbles.ts) pins violet italic clouds above visible villagers on `thought` events. Each replaces that villager’s previous cloud and lasts six real seconds. Closing the inspector clears every cloud on the next frame. Hidden villagers produce no clouds; leaving the world disposes every pin and observer. The real-time display timer does not affect sim time or speech queues.

The inspector has Now, Goals, Memories and People tabs. Development builds add Debug with the selected villager’s last decision prompt, raw response, latency, prompt version and recent claim results. `onDebug` observes the existing decision call after it completes. Production builds neither capture these calls nor render the Debug tab. Inspection never starts a new call.

The `inspectorAccess` UI setting defaults to `always`. `off` hides and closes the panel and disables its key. `item` also locks it until a later spec defines and implements the mind-reading item. No item is invented here. The setting will be persisted and exposed by phase 26.

## Live 3D demonstration

Open `/tools/live-demo/index.html?graphics=medium`. This uses `startGame` and a real Web Worker, the village map, navmesh, actor animation, conversation simulation, bubbles and overlay. The initial positions and brains are scripted for repeatable footage. Villagers walk from the square to the well and converse while inspection remains open. This differs from the earlier backdrop-only UI fixture, which is retained. `?manual` leaves the worker paused until the capture tool starts it. The inspector's thought clouds now pin higher above the head so live speech remains legible.

Inspector content uses 24 design pixels of inner padding, scaled with the UI, with spaced paragraphs and list entries. The larger inset keeps text clear of the illustrated trim.
