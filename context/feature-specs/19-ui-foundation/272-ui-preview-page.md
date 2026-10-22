# 272 — UI Dev Preview Page

See components without playing.

## Implementation

1. Add `ui-preview.html` (dev only) rendering every component with sample data, at `--ui-scale` 1 and 1.5, plus one composed sample screen over a screenshot of the 3D village (the inventory panel of spec 280 with six icon slots, a tooltip, and a toast) so the whole look can be judged, not just single parts.

## Scope Limits

- not included in production build

## Check When Done

- page loads in dev
- the sample screen looks like a game screen and not like a web page; the author signs it off before spec 273
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
