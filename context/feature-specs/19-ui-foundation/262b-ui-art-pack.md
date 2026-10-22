# 262b — UI Art and Icons

Make the art that gives the overlay its look, before any component is styled.

## Implementation

1. Decide between drawing our own frames as SVG (enamel panel, gold trim with a glint, gems in the accent colours, parchment with a leather edge; `context/art-sources-3d.md` → UI over a 3D scene) and starting from a free high-resolution pack recoloured to the palette. Shortlist 2–3 options either way, plus one icon set (vector icons such as game-icons.net, or icons rendered from our own models by spec 256). **Free assets only** (CC0 preferred, CC BY with credit allowed); nothing paid and nothing non-commercial.

2. Make one sample of the inventory panel (spec 280) from each shortlisted option in `ui-preview.html` or a throwaway page, over a screenshot of the 3D village, same size and same fake items, so they can be compared side by side. The author picks one; the result must look vibrant and finished (ui-context.md → Visual Style), not like a stock kit.

3. Put any chosen pack unmodified in `assets/third-party/ui/<pack-name>/` with its licence text, and write `assets/third-party/ui/README.md`: name, URL, licence, date downloaded, and what is used from it.

4. Put our own frames and recoloured icons in `assets/art/ui/` (frames for `ink` and `parchment`, the icon set), keeping to the palette. Note each change in `assets/art/ui/README.md`.

## Scope Limits

- no components yet
- no paid assets, and no asset that forbids use in a commercial game
- CC BY assets are listed in a credits file (`assets/CREDITS.md`)
- unmodified originals stay untouched in `third-party/`

## Check When Done

- the author has chosen the frame style and icon set
- both READMEs exist and name every licence
- `assets/art/ui/` has an `ink` and a `parchment` frame set
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
