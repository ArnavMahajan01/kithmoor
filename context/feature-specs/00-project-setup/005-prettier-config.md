# 005 — Prettier

Add consistent formatting.

## Implementation

1. Install `prettier`.

2. Add `.prettierrc` with `printWidth: 100`, double quotes, trailing commas `all`.

3. Add `.prettierignore` for `dist/`, `runs/`, `assets/`.

4. Add `format` and `format:check` scripts.

## Scope Limits

- don't reformat `context/` Markdown

## Check When Done

- `npm run format:check` passes
