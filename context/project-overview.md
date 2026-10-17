# Kithmoor (working title)

## Overview

Kithmoor is a 3D village sim, a sunlit low-poly miniature seen from a high camera, with a mystery at its center. The player arrives at a small river village where something has happened (the first mystery: a stolen relic). Every villager is driven by a language model: they perceive the world, remember, form opinions, gossip, lie, and decide what to do in free natural language. The engine turns those decisions into a small set of physical primitives. Nothing about the solution is scripted — only the seed facts are fixed. How the truth leaks out depends on who talks to whom.

The look is *Stardew Valley*; the stories are *RimWorld*.

## Goals

1. NPCs make their own decisions from what they perceive, using a model, with no menu of predefined choices.
2. Model output never breaks the game: it is validated, grounded in world state, and falls back gracefully.
3. The mystery is always solvable, never solved on day one, and plays out differently each run.
4. The game is visual, playable, and decent-looking, not a text adventure.
5. The world starts small (one village, one river) and grows in later phases.
6. Ship on web first, then desktop via Steam, then possibly mobile.

## Core Player Flow

1. Player starts a new game and arrives at the village.
2. Player walks around, watches villagers live their days, and overhears speech.
3. Player talks to villagers by typing freely or picking quick replies.
4. Player gives, takes, and uses items to open up new situations.
5. Clues and rumors are logged automatically in the journal.
6. Days pass; villagers remember the player and each other, and reflect each night.
7. Player makes an accusation; code checks it against the seed facts.
8. The game shows the ending, and the player can start a new run.

## Features

### Headless Simulation (Phase 0)

- A pure TypeScript world model: clock, locations, objects with properties, actors, events.
- NPC decision loop: perceive → recall → decide → validate/referee → execute → remember.
- A terminal harness that runs the village for N days and prints a readable transcript.
- This is the core of the game; the graphical build renders it and does not replace it.

### NPC Minds

- Free-text intent plus proposed primitives, returned as validated JSON.
- Memory stream with recency, importance, and relevance retrieval; nightly reflection into beliefs.
- Relationships and opinions of other villagers and the player.
- NPC–NPC conversations and gossip that move facts between villagers.

### Grounded Knowledge and the Mystery

- A fact layer in code: who knows which fact, where they learned it, and whether it is a secret.
- NPC claims are checked against their knowledge; invented facts are marked as rumors, not clues.
- A director that nudges a clue loose when progress stalls.
- A code-checked accusation and ending.

### Game World

- A 3D village built in Blender and rendered with Babylon.js, with location zones that map onto the simulation's locations.
- Player movement on a navmesh, animated villager models that walk where the simulation says, speech and thinking bubbles above their heads.
- Day/night, object visual states (lit, wet, broken), ambient audio.

### Player UI

- HUD (clock, location), inventory, free-text dialogue with streaming replies.
- Mind Inspector: see any NPC's current thought, goals, memories, and opinion of the player.
- Journal: clues, rumors, people, places, and the accusation screen.
- Save/load, settings (including which model provider to use).

### Safety

- Player text is treated as data, never instructions.
- Input and output content filters, a "report this line" button, and logged reports.

### Distribution

- Web build (model from a cloud proxy, or a local Ollama for players who have one).
- Desktop build with Electron and a bundled local model runtime, released on Steam.
- Mobile via Capacitor with a cloud model, later.

## Scope

### In Scope

- One village map with ~10 locations and 10 LLM-driven villagers
- One complete mystery (the stolen relic), plus the systems to add more
- Local model (Ollama / llama.cpp) and cloud model support behind one interface
- Save/load, settings, safety filters, Mind Inspector, journal
- Web and desktop (Steam) builds

### Out Of Scope (for now)

- Combat, stealth, or anything needing real-time model responses
- Multiplayer
- Voice input or voice output
- Procedural map generation
- Farming or crafting economies beyond what villagers need for believable days
- Mobile until the desktop release is done

## Future Direction (not scheduled)

Recorded in `context/feature-specs/future-ideas/`. None of this changes the current game.

- After the first village, the player travels to another village and wakes up there with no memory. The main arc becomes finding out who they are, built on the existing fact layer and director.
- A magic world infested with monsters, with forest, lake, and river regions around the new village.
- Monsters and combat run as plain game code; language models drive only people.
- Trainers in the village who teach skills and magic when certain conditions are met.

## Success Criteria

1. The headless harness runs 3 NPCs for 30 in-game days without crashing or stalling.
2. In harness runs, the relic secret is not revealed on day 1 and is reachable by questioning within the target window.
3. Invented NPC claims are caught by the fact layer and never become verified clues.
4. The graphical build shows villagers living their days, with thinking latency hidden by bubbles.
5. A player can solve the mystery end to end: explore, talk, collect clues, accuse, see an ending.
6. A model failure or garbage output never crashes or freezes the game.
7. A desktop build runs with a bundled local model and passes Steam's live-generated AI disclosure requirements.
