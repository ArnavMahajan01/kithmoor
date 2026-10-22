# 261 — Design Tokens

Colors, radii, and fonts as CSS variables.

## Implementation

1. Create `src/ui/styles/tokens.css` with every token in `ui-context.md`.

2. Import it once in `mount.tsx`.

## Scope Limits

- no component styles

## Check When Done

- tokens are available in devtools
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
