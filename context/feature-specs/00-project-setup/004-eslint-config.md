# 004 — ESLint

Add linting with type-aware rules.

## Implementation

1. Install ESLint with `typescript-eslint` using the flat config format.

2. Enable the recommended type-checked preset.

3. Turn `@typescript-eslint/no-explicit-any` into an error.

4. Add a `lint` script.

## Scope Limits

- don't add formatting rules to ESLint (Prettier owns formatting)
- no boundary rules yet (spec 015)

## Check When Done

- `npm run lint` passes on the current files
