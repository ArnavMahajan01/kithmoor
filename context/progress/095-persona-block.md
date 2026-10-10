# 095 — Persona Block

- **Spec:** [095-persona-block.md](../feature-specs/05-npc-decisions/095-persona-block.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/prompts/blocks/persona.ts`: `personaBlock(profile, state)` writes the name, age, role, traits, how they speak, a short backstory (cut at a sentence boundary, 280 characters), and the mood, energy, and hunger in words. Energy: rested / a little tired / tired / exhausted. Hunger: not hungry / a little hungry / hungry / starving. No secrets.

## Verified

- `persona.test.ts` (10 tests). The spec's check: the block is under 120 words for every starter villager (Mara 112, Tom 103, Elda 101), with a snapshot per villager. Also the word thresholds, and no ids.
- `npm run check` passes.
