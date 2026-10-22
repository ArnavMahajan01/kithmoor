# 262c — Frame Styles

The CSS that turns the frame art into any size of panel, button, or slot.

## Implementation

1. Create `src/ui/styles/frames.css` with one class per frame from `assets/art/ui/` (`frame-ink`, `frame-parchment`, `frame-button`, `frame-button-pressed`, `frame-slot`, `frame-tab`, `frame-chip`, `frame-modal`). Each combines CSS (fill gradient, inner shadow, radius from `ui-context.md`) with the SVG trim as a `border-image` (`border-image-slice` from the art, `stretch` is fine for vector art) or as layered backgrounds for the corner ornaments and gems.

2. Add `--ui-scale` to `tokens.css` (1 by default, any value from 0.85 to 1.5) and a small function in `src/ui/styles/scale.ts` that picks it from the window size and the text-scale setting.

3. A frame whose art is missing falls back to the CSS border and radius in `ui-context.md` → Borders and Radius, so tests and a first build still render.

## Scope Limits

- no components; the classes are applied by 265–271
- no per-component animation

## Check When Done

- a plain `<div class="frame-ink">` at three different sizes shows clean, undistorted corners and trim
- changing `--ui-scale` keeps edges sharp
- removing the art falls back to the plain border
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
