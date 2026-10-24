# 318 — IndexedDB Store

Browser storage for saves.

## Implementation

1. Create `src/persistence/idb-store.ts` with a small wrapper (or `idb` package): `list`, `get`, `put`, `delete` on a `saves` store keyed by slot.

## Scope Limits

- no cloud saves

## Check When Done

- works in the browser; unit tested with `fake-indexeddb`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
