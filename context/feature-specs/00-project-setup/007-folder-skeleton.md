# 007 — Source Folder Skeleton

Create the folders named in `architecture-context.md` so boundaries exist before code does.

## Implementation

1. Create these folders, each with an `index.ts` that exports nothing:
   - `src/shared`
   - `src/content`
   - `src/sim`
   - `src/brain`
   - `src/minds`
   - `src/safety`
   - `src/persistence`
   - `src/bridge`
   - `src/game`
   - `src/ui`
   - `tools/sim-cli`

2. Create `assets/third-party/`, `assets/art/`, `assets/maps/`, `assets/fonts/`, `assets/audio/` with `.gitkeep` files.

3. Remove the placeholder `src/index.ts`.

## Scope Limits

- no real code in any folder

## Check When Done

- every folder listed in the architecture doc exists
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
