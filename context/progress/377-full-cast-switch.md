# 377 — Switch to the Full Cast

Spec: [377](../feature-specs/30-full-cast/377-full-cast-switch.md)
Status: Done
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Activated ten profiles with relationship composition and full seed. Preserved createStarterWorld and explicit starter selection. Added checked CastSelection, optional init/start field, sim/batch --cast flag and stored run/batch selection. Replays read recorded casts; absent legacy cast selects starter. Worker init/load derive profiles from actual NPC IDs. Rendering, blips, held items, journal and endings use full profile catalog. Fixed mock multiword-name parsing. Original live fixture stays starter; full fixture starts at scattered homes, shows Pip/Jory conversation and Day2 arrival. Guides/story/scene/walkthrough/type example updated; legacy tests explicitly select starter. Removed unnecessary presence assertions caught by lint without changing behavior.

## Verified

Typecheck/lint/build pass. Full325 files/2435 tests pass. Full3-day offline960 calls,0 fallbacks, hash166c1075662599 at runs/2026-10-26-42-1c2813; exact replay2494e0. Starter2-day160 calls,0 fallbacks, hash1431de0259f162 at2197db; exact replay867b96. Initial full mock35 failed Old Cass decisions fixed by multiword parsing, not hidden; retained f4344e. Native scripted browser starts9 distributed actors, actual Pip/Jory conversation and Day2 07:59 count9→08:01 count10,0 errors; /tmp/npc377-browser-final.log and inspected screenshots. Existing large-bundle warning only. No local model inference or performance preset tuning.
