# 269 — Toasts

- Spec: [269-toast-component.md](../feature-specs/19-ui-foundation/269-toast-component.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`toast.tsx`: `Toast` and `ToastHost` over the store's queue (`ui.toast(message, kind)`): at most three on screen, the rest wait; 4 s each; an icon and a coloured edge for clue, rumour, warning and info (never colour alone); a pop-in with a small overshoot.

## Verified

- ✅ Toasts appear top right: the host is `position: absolute; top/right` (seen in the composed screen); tests check three at most, the four-second dismissal with fake timers and the waiting one coming in.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.
