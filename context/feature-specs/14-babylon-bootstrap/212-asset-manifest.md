# 212 — Asset Manifest

One list of assets to load.

## Implementation

1. Create `src/game/assets/manifest.ts` with typed entries (key, kind: `model` | `texture` | `environment` | `audio`, url). Model urls are `.glb` files in `assets/`, imported so Vite hashes them.

2. The loading state loads everything in the manifest with Babylon's `AssetsManager` (models through the glTF loader), keeps the loaded containers by key, and reports progress.

## Scope Limits

- no assets yet beyond one test model (a CC0 box or crate)

## Check When Done

- a missing or broken asset produces a clear error naming its key and url
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
