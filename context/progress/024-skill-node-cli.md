# 024 — Skill: Node CLI Tools

- **Spec:** [024-skill-node-cli.md](../feature-specs/01-agent-skills/024-skill-node-cli.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `.claude/skills/node-cli/SKILL.md`, project-specific. Starts with an installed-version check and ends with `## Links`.
- Listed in `.claude/skills/README.md`.

## Verified

- Shows up in the session skill list.
- Every `## Links` URL returns 200; relative architecture links resolve.
- Checked against `code-standards.md` and `architecture-context.md` (no contradictions); Prettier passes.

## Notes

- Community skills were searched with `npx skills find`; none kept (reasons in `.claude/skills/README.md`).
