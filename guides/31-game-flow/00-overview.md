# Starting and leaving an investigation

Covers: specs379–386. Last updated: 2026-10-26.

The normal entry now runs boot → loading → title. The title is a static Preact overlay with Kithmoor's text logo, New Game, Settings and Continue when a valid save exists. No animated background is added. Quit appears only when a desktop host supplies a callback. The browser does not try to close itself.

`createTitleState` installs menu intents through the existing `GameFlowActions` bridge and toggles title visibility. It creates no sim client or worker. `TitleScreen` reads checked display metadata through `listTitleSaves`, whose short-lived IndexedDB connection always closes. `latestTitleSave` picks the newest valid slot with a stable tie-break and ignores damaged saves. A storage failure leaves New Game and Settings usable.

New Game enters the world with the current start options. Continue hands a slot through `GameContext.pendingLoad`. The world starts its client paused, builds the renderer and load listeners, then loads that slot and resumes. Loading after those listeners are installed restores the saved player position rather than overwriting it with the spawn location. A failed load returns to the title with a useful message. The usual world exit disposes the client, renderer and subscriptions.

`startGame` defaults to the title for the real application. Existing dev tools that supply a client keep direct world startup unless they explicitly request `startAtTitle`. The live fixture's `?title` uses the real title and menu flow with a scripted worker and a fresh browser-context save database. No local model inference is needed to verify the menu.

Files:

- `src/ui/title-screen.tsx` and `styles/title.css`: static menu and padded panel.
- `src/bridge/title-saves.ts`: metadata loading and latest valid save choice.
- `src/bridge/game-flow.ts`: menu intents, including optional Continue and desktop Quit.
- `src/game/states/title-state.ts`: title lifecycle without a worker.
- `src/game/states/world-state.ts`: selected-slot restoration after listeners are installed.
- `src/game/main.ts` and `states/loading-state.ts`: normal startup path and explicit dev override.

The complete flow adds editable seeds, a premise intro, contextual hints, sleep/day transitions, safe quit confirmation and credits.


## A chosen seed

Spec380 opens `NewGameDialog` from both the title and ending screen. A cryptographically random unsigned32-bit seed is visible and editable, with a Randomize button. Cancel creates no world. Blank, fractional, negative, nonnumeric and out-of-range input stays in the dialog with an error. The one offered mystery is The Stolen Relic.

`parseGameSeed` checks text, and `newGameOptions` checks the numeric boundary again before `beginNewGame` installs main-thread start options and switches to a fresh world. The simulation still receives a plain seed through its checked init message. `GameContext.start` is a mutable run configuration, not mutable simulation state. Both menu entry points share the same options path. The running ending dialog yields to the seed picker and returns when it is cancelled.

Tests verify confirmation/cancellation, selected options reaching the world, input boundaries and identical starting-world hashes for the same seed. Different seeds produce different RNG state. The UI does not claim that a nondeterministic language model will repeat an entire story just because the starting world is the same.

Additional files: `src/bridge/new-game.ts`, `src/game/states/new-game.ts`, `src/ui/new-game-dialog.tsx` and `src/ui/styles/new-game.css`.


## The arrival premise

Spec381 adds the checked seed's public premise to `ready`, leaving private facts outside that message. A fresh run through the title pauses its worker, builds the scene, then displays the exact premise on parchment. Words appear in a short crawl, with Skip intro available immediately. Reduced motion shows the whole text at once, and screen readers receive the complete fixed paragraph without repeated partial announcements. The player may read at leisure and choose Begin investigation when ready.

The intro is owned by the fresh world lifecycle. Its dismiss action resumes that same client and is invalid after the world exits. Continuing a selected save, or loading within a run, does not show it again. A new run receives its own intro. Direct-start dev fixtures do not acquire a new overlay unexpectedly. No cutscene or model-generated narration is added.

Files: `src/ui/arrival-intro.tsx`, `styles/arrival-intro.css`, the optional public `ready.premise`, `GameUiLink.setArrivalIntro` and `GameFlowActions.finishIntro`. Tests cover the crawl/skip, reduced motion, pause/resume, stale callback cleanup and no repeat on Continue.


## Optional control hints

Spec382 adds a small nonblocking hint panel. Movement appears when a run is active, talk when a villager shares the place, journal when a clue/rumor exists, inspector near villagers only with always-on inspector access, and speed after the first few game minutes. One hint is shown at a time, for up to8seconds or until Got it. Modals, open panels, the intro and pause suppress it. It never pauses the world or takes keyboard focus.

`seenHints` is a checked unique list of hint IDs in browser settings. Each displayed hint is marked before another can be chosen, so it does not repeat after dismissal, remount, a new run or browser reload. Denied storage still retains the list for that session. Text uses the current key bindings. Show control hints can be disabled, and Reset control hints explicitly allows them again. Inspector hints respect its access setting.

Files: `src/ui/control-hint-text.ts`, `control-hints.tsx`, `styles/control-hints.css` and the additive defaults in `settings.ts`. Tests cover persisted history, matching context, duplicate rejection, remapped keys and nonblocking one-time rendering.


## A night at the inn

Spec383 adds an original wooden bed on the tavern porch. Interact at night to fade out and rest until06:00. The worker validates the bed, its location and player availability. The player gains no stamina system. The existing used/waited events describe the rest, and the scheduler releases the sleeping player in the morning.

`runSleepTransition` advances ordinary simulation ticks in ten-minute intervals and runs decisions, conversations and background work between them. Present villagers finish their staged reflections before the awake world is autosaved. Regular real-time stepping is suspended during this work; failure after a partial night leaves the village paused with a useful message. Invalid requests leave its previous pause state intact.

The overlay only owns the fade and a skippable two-second Day N — Morning card. Session guards discard late completions after leaving a world. The new bed is original procedural geometry; existing assets and map item IDs are preserved. The live fixture's labelled `?sleep` uses the offline harness brain to exercise real reflection stages without local model inference.


## Each dawn

Spec384 observes forward snapshot crossings of the existing05:00 dawn boundary, including ticks that skip the exact minute. A two-second, skippable Day N — Morning card marks the latest day. Initial snapshots and restored saves establish a baseline without replaying old mornings. Overnight sleep suppresses intermediate dawn presentation and supplies its own card after06:00; world replacement clears the presentation. No clock is changed by the overlay.


## Returning safely

Spec385 replaces the pause menu placeholder and ending Title button with a shared confirmation. Cancel keeps the investigation. Save and return awaits writing the current world to the autosave, with manual slots preserved; return without saving is explicit. Storage errors retain the run and show an error. Busy confirmation cannot be dismissed, and stale asynchronous completions cannot leave a replacement world. The existing world exit disposes subscriptions, render services and the simulation client, terminating its worker. The title creates no replacement worker until another run is selected.


## The people behind the assets

Spec386 makes `credits.ts` the checked display list for a scrollable Credits screen on the title and pause menu. It includes every retained third-party pack, all seven audio sources, the three terrain assets, each shipped font and its license, the icon authors and recoloring notice, plus original work and the retained UI comparison source. Links lead to original sources and license text. The screen has its own padded scroll area and uses the shared focus-trapping modal.

A filesystem coverage test checks every third-party pack, including nested audio and UI folders, every font folder and the attribution ledger. Adding a new source without adding its credit fails that check. Opening credits on the title creates no worker; opening them through pause preserves the same paused investigation.
