# 261 — Design Tokens

- Spec: [261-tokens-css.md](../feature-specs/19-ui-foundation/261-tokens-css.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`src/ui/styles/tokens.css`: every colour of the `ui-context.md` table as a custom property, fonts, text sizes, radii and border widths, icon sizes, spacing, depth shadows, motion lengths (zero under reduced motion, by setting and by the OS preference), layer numbers and `--ui-scale` with `--u` (one scaled pixel). Imported once in `mount.tsx`.

## Verified

- ✅ Tokens are available in devtools: read from the running game's `.ui-root` with `getComputedStyle` (`--bg-panel` `#17233d`, `--trim-gold` `#f2b840`, `--accent-mind` `#a07bff`, `--ui-scale` 1).
- ✅ A test reads the colour table out of `context/ui-context.md` and compares every value with `tokens.css`; another checks no hex colour is used in `components.css` apart from the shadow tint.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.
