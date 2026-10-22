# 265 — Panel Component

- Spec: [265-panel-component.md](../feature-specs/19-ui-foundation/265-panel-component.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`src/ui/components/panel.tsx`: `variant` `ink` or `parchment`, drawn with `frame-ink` / `frame-parchment`, an optional gem on ink (gold, mind violet, sim teal, verified, error), the inner shadow from the frame class and a soft drop shadow when `floating`.

## Verified

- ✅ Both variants render with the art frames, sharp at `--ui-scale` 1 and 1.5 and readable over the 3D scene (preview page, composed screen over the village at both scales).
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.
