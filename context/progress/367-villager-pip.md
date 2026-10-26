# 367 — Villager: Pip

Spec: [367](../feature-specs/30-full-cast/367-villager-pip.md)
Status: Implemented; real-model behavior evaluation deferred by author
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Added Pip to ALL_NPCS only, with cottage home, curious/restless persona, river-spirit beliefs, ring/boat goals, four daily habits, warm tint and1.65 blip pitch. Added1.248m Kenney-derived child model retaining32 clips; source unchanged. Witness hook explicitly reserved for seed375 rather than permanent persona. Guide/story/scene/walkthrough and asset provenance updated.

## Verified

Typecheck/lint pass. Full318 files/2423 tests plus added Pip asset test1/1 pass (total2424). Three-day expanded-cast offline mock reaches Day4 06:00,1262 events, hash14ed6711ea12fb, /tmp/npc367-mock.json. Schemas/home/routine/voice uniqueness and actual model stature/skeleton/clips pass. No local model inference. Believable routine behavior requires external GPU and remains deferred by author; offline mechanics are not quality evidence.
