# 001 — Initialize the Repository

Create the empty project so every later spec has a place to land. The project was scaffolded with `npm create vite@latest . -- --template vanilla-ts` ("Ignore files and continue"), which covered part of this spec.

## Progress

- [x] `package.json` exists with name `kithmoor`, `"type": "module"`, and `"private": true` (from the Vite scaffold)
- [x] `.gitignore` covers `node_modules/`, `dist/`, and OS files like `.DS_Store` (from the Vite scaffold)
- [x] `Game Plan.md` and `context/` left untouched
- [x] `git init` in the repo root (branch `master`, pushed to `origin`)
- [x] add `runs/`, `saves/`, and `.env*` (with `!.env.example`) to `.gitignore`
- [x] add a short `README.md` pointing to `context/AGENTS.md`

## Implementation

1. Run `git init` in the repo root.

2. Keep the scaffolded `package.json` (`name: kithmoor`, `type: module`, `private: true`).

3. Extend the scaffolded `.gitignore` with `runs/`, `saves/`, `.env*`, and `!.env.example`.

4. Add a short `README.md` pointing to `context/AGENTS.md`.

5. Move nothing else yet. Leave `Game Plan.md` where it is.

## Scope Limits

- don't install any extra dependencies
- don't create source folders yet

## Check When Done

- `git status` shows the project files and none of the ignored paths
- `package.json` is valid JSON
