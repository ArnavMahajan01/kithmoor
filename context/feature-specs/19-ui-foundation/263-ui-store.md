# 263 — UI State Store

Shared UI state without a framework.

## Implementation

1. Use `@preact/signals` for UI state: open panel, selected NPC, focus-in-text flag, toasts.

2. Create `src/ui/state.ts`.

## Scope Limits

- no game truth in the store

## Check When Done

- signals update components
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
