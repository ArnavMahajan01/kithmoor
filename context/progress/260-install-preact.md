# 260 — Mount the Preact Overlay

- Spec: [260-install-preact.md](../feature-specs/19-ui-foundation/260-install-preact.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

Installed `preact` 11.0.1, `@preact/signals` 2.11.3, `@preact/preset-vite` 2.10.6 (and `happy-dom` for component tests). `vite.config.ts` has `preact()`, `tsconfig.json` the Preact JSX settings and the lint boundary rules now cover `.tsx`. `src/ui/mount.tsx` (`mountUi`) renders `<App />` into `#ui` inside a `.ui-root` that takes no clicks (`pointer-events: none`); panels and controls take them back. `src/main.ts` mounts it beside the game and passes the game a `GameUiLink` (`setSimClient`, `inputBlocked`) so `src/game` never imports `src/ui`.

## Verified

- ✅ The overlay renders above the game without blocking clicks: in Brave on the running game (`npm run dev`) `elementFromPoint` at the empty middle of the screen is the game canvas, and the same call on the debug clock panel returns the panel; `#ui` and `.ui-root` are `pointer-events: none`.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass; `mountUi` has six tests (mount, toasts, settings, blocked input, sim client hand-over, dispose).

## Notes

Preact 11's passive-effect cleanup runs after the next paint, so the modal and text input use `useLayoutEffect` for the cleanup that must happen at once. App entry after the phase: 543.70 kB (147.59 kB gzip), up from 330.73 kB (114.73 kB gzip) at the end of phase 18: Preact, signals, the 47 inlined icons and the frame SVGs; the CSS file is 50.69 kB (7.75 kB gzip).
