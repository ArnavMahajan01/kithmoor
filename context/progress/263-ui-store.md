# 263 — UI State Store

- Spec: [263-ui-store.md](../feature-specs/19-ui-foundation/263-ui-store.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`src/ui/state.ts`: `@preact/signals` for the open panel, the selected villager, the text-focus flag, the modal count, the toast queue (three shown, the rest wait; `TOAST_MS` 4000) and the text-scale and reduced-motion settings. `createUiStore()` makes one; the app uses `ui`. No game truth in it.

## Verified

- ✅ Signals update components: a toast pushed into the store appears in the mounted overlay (`mount.test.tsx`), and the text-scale and reduced-motion signals change the root's `--ui-scale` and class.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass; seven store tests.
