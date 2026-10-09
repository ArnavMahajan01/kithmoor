# 039 — Three Starter Villagers

- **Spec:** [039-starter-npcs.md](../feature-specs/02-world-model/039-starter-npcs.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/content/npcs/{mara,tom,elda}.ts`, one file per villager, and `src/content/npcs/index.ts` exporting `STARTER_NPCS` (plus the id constants).
- Mara: chapel keeper, careful, proud, soft-spoken, dutiful; home beside the chapel. Tom: fisherman, chatty, early riser, observant, easygoing; home on the riverbank. Elda: tavern owner, sharp-tongued, shrewd, nosy, loyal to her regulars; home behind the tavern.
- Each has a speech style, a backstory of 250–280 characters, and three starting goals.
- The cottages in 030 were changed to match these roles (see the note in the 030 record).

## Verified

- `starter-npcs.test.ts`: all three profiles pass `NpcProfileSchema`; the ids, names, roles, and key traits match the spec.
- Backstories are under the limit and contain no `relic` / `stole` / `secret`, so the mystery seed can add those later.
- Each home exists and is the villager's own cottage; everyone who holds a starter object is a real villager.
- `npm run check` passes.

## Notes

- No secrets yet; the mystery seed adds them (per the spec's scope limits).
