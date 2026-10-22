# 262c — Frame Styles

- Spec: [262c-frame-styles.md](../feature-specs/19-ui-foundation/262c-frame-styles.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`src/ui/styles/frames.css`: the eight classes (`frame-ink`, `frame-parchment`, `frame-button`, `frame-button-pressed`, `frame-slot`, `frame-tab`, `frame-chip`, `frame-modal`, plus `frame-modal-parchment`, `frame-tab-parchment`, `frame-chip-parchment` and `frame-gem`), each CSS fill, inner shadow and radius plus the SVG as a `border-image` (a 28-unit slice drawn at the 14 px radius). All sizes use `--u`. `--ui-scale` is in `tokens.css`; `styles/scale.ts` (`uiScaleFor`) picks 0.85–1.5 from the window and the text-scale setting. The art rules sit under `.ui-art`, set by `enableFrameArt` once a frame has loaded, so the plain border and radius is the fallback.

## Verified

- ✅ A plain `<div class="frame-ink">` at three sizes (64×48, 180×100, 360×160) shows clean corners and trim (screenshots of the preview page's frames section at scale 1 and 1.5 inspected).
- ✅ `--ui-scale` 1.5 keeps edges sharp: the composed screen at 1.5 on a 2× display was inspected; the art is vector.
- ✅ With the art off (the preview page's switch) every frame is the plain border and radius from `ui-context.md`, screenshot inspected; `frame-art.test.ts` checks the class is only added when the image loads.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Notes

The `border-image` source files are small SVGs, so Vite inlines them as `data:` urls; no extra requests.
