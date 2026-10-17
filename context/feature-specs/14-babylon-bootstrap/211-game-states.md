# 211 — Game States

Name every screen up front.

## Implementation

1. Create `src/game/states/` with `boot-state.ts`, `loading-state.ts`, `title-state.ts`, `world-state.ts`, each with `enter()` and `exit()`; a small `state-machine.ts` switches between them. Each state owns its Babylon `Scene` (or reuses one) and disposes what it created on `exit`.

2. Boot → Loading → World for now (the title comes later).

## Scope Limits

- no logic

## Check When Done

- states start in order (log lines)
- leaving a state disposes its meshes (the Inspector shows none left)
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
