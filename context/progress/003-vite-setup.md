# 003 — Vite Dev Server

- **Spec:** [003-vite-setup.md](../feature-specs/00-project-setup/003-vite-setup.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- Demo removed (`src/counter.ts`, `src/style.css`, `src/assets/`, `public/icons.svg`).
- `index.html` has `#game` and `#ui`.
- `src/main.ts` logs `kithmoor boot` (moved to the logger in 010).
- `vite.config.ts` sets `worker.format: 'es'`.

## Verified

- Dev server serves both divs and the boot module.
- `npm run build` produces `dist/`.
