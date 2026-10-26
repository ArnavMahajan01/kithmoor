# Starting and leaving an investigation

Covers: spec379. Last updated: 2026-10-26.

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

The next specs add editable seeds, the premise intro, contextual hints, sleep/day transitions, safe quit confirmation and credits.
