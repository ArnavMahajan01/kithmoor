# 262 — Self-Hosted Fonts

- Spec: [262-fonts.md](../feature-specs/19-ui-foundation/262-fonts.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

Fredoka, Baloo 2 and Nunito were offered beside Atkinson Hyperlegible; the author chose **Fredoka** on 2026-10-22. Fredoka (400–700), Atkinson Hyperlegible (regular and bold, with italics) and JetBrains Mono (400, 500) are `woff2` Latin subsets from `@fontsource` 5.3.0 in `assets/fonts/<family>/`, each with its OFL text. `fonts.css` declares the faces; `--font-display`, `--font-reading` and `--font-mono` name them. The two unchosen families were removed.

## Verified

- ✅ The author picked the display face (Fredoka).
- ✅ Fonts load without any outside request: on the preview page in Brave all eight Fredoka, Atkinson and JetBrains faces load and the page made 0 requests to any host but the local server. (A literal offline reload cannot be emulated against a local dev server, so this is the same evidence.)
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass; the production build bundles only the three chosen families (hashed `woff2` files in `dist/assets`).

## Notes

Latin subset only; add `latin-ext` files when the game is translated. Credits are in `assets/CREDITS.md`.
