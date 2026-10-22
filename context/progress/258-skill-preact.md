# 258 — Skill: Preact and Signals

- Spec: [258-skill-preact.md](../feature-specs/19-ui-foundation/258-skill-preact.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

Wrote `.claude/skills/preact/SKILL.md` for this project: components render state and emit intents, signals for UI state only, the Vite preset and tsconfig setup, testing with happy-dom, and the Preact 11 differences found while building (types exported from `preact`, passive-effect cleanup after paint). Listed in `.claude/skills/README.md` with the search record.

## Verified

- ✅ `npx skills find preact` was run: seven community skills (3 to 21 installs each) were found and none kept (Preact 10 only, generic, one buildless, none knows Preact 11 or the project rules); the reasons are in the skills README.
- ✅ All four links in `## Links` return HTTP 200 (Preact docs, Preact 11 docs, Signals, the Vite preset).
- ✅ The skill says to check the installed version first (`node_modules/preact/package.json`, 11.0.1) and points to the docs and type files over memory.
- ✅ Nothing contradicts `code-standards.md` or `architecture-context.md` (the UI section of the standards was updated from the same findings).
- ✅ `.claude/skills/README.md` lists it, and it appears in this session's skill list. (Appearing in a *new* session's list can only be seen in a new session; the folder and frontmatter match the other skills.)

## Notes

`.claude/` is gitignored, so the skill is not in git.
