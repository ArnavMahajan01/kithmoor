# 007 — Source Folder Skeleton

- **Spec:** [007-folder-skeleton.md](../feature-specs/00-project-setup/007-folder-skeleton.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `src/{shared,content,sim,brain,minds,safety,persistence,bridge,game,ui}` and `tools/sim-cli`, each with an `index.ts` holding only a one-line role comment.
- `assets/{third-party,art,maps,fonts,audio}/.gitkeep`.

## Verified

- typecheck, lint, test, format:check, build pass.

## Notes

- There was no placeholder `src/index.ts` to remove.
