# 023 — Skill: Deterministic Simulation

- **Spec:** [023-skill-deterministic-sim.md](../feature-specs/01-agent-skills/023-skill-deterministic-sim.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `.claude/skills/deterministic-sim/SKILL.md`, project-specific. Ends with `## Links` (no installed-version check: it has no package).
- Listed in `.claude/skills/README.md`.

## Verified

- Shows up in the session skill list.
- Every `## Links` URL returns 200; relative architecture links resolve.
- Checked against `code-standards.md` and `architecture-context.md` (no contradictions); Prettier passes.

## Notes

- Community skills were searched with `npx skills find`; none kept (reasons in `.claude/skills/README.md`).
