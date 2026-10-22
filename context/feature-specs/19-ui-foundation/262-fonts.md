# 262 — Self-Hosted Fonts

Display, reading, and mono fonts.

## Implementation

1. Pick a rounded, friendly display face for titles, labels and HUD numbers from 2–3 OFL candidates (for example Fredoka, Baloo 2, Nunito), shown side by side with the reading font in the preview page (272); the author picks one.

2. Add the display face, Atkinson Hyperlegible and JetBrains Mono (check licenses; all OFL) as `woff2` in `assets/fonts/`.

3. Declare `@font-face` rules and the font tokens (`--font-display`, `--font-reading`, `--font-mono`).

## Scope Limits

- no CDN

## Check When Done

- fonts load offline
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
