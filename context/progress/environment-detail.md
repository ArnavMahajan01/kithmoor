# Environment detail pass, 2026-10-19

Author-requested rendering work extending 220k–228. Full scope, source research, verification, measured limits and follow-ups: [environment-detail.md](../environment-detail.md). Guide: [camera, water and daylight](../../guides/15-maps/05-camera-water-and-daylight.md).

Implemented local paint-blended CC0 terrain textures (2K/4K tiers), curved grass, road grit and bank stones, moving river normals/foam/flow and inward shoreline variation, and a decorative outer hill ring. Existing GLB models and authored layout/height files remain in place. All resources are owned and disposed by the environment.

Verified: typecheck, lint, production build, 2,079 tests / 237 files with four workers, all three WebGL presets and noon/dusk/night captures. High preview averages 12.04 ms at 1600 × 1000, no local model running. Terrain memory is about 512 MiB on High, 128 MiB on Medium.

Article 25 and posts T80/R30/I06 are drafts in ignored `socials/15-maps/`, with real renderer screenshots and capture source. No publication, staging or commit. Work branch `feature/environment-detail` preserves prior uncommitted NPC changes.

## Editor follow-up

The new terrain/grass/water/scenery is now active directly in the editor viewport. Shared effect refreshes retain texture objects during painting, with deferred decoration, source restoration before mesh replacement, and cleanup on preset changes and map opens. Browser checks covered painting, river previews, quality switches, picking and actual path undo/redo, with unchanged resource counts after repeated previews. The authored map remained saved/unmodified.

Final editor follow-up checks: all 2,081 tests in 238 files pass with four workers, plus typecheck, ESLint and production build. The editor remains running via `npm run editor` at `http://localhost:5173/tools/editor/index.html`.
