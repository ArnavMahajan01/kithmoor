# 019 — Skill: Vite

- **Spec:** [019-skill-vite.md](../feature-specs/01-agent-skills/019-skill-vite.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `.claude/skills/vite/SKILL.md`, project-specific. Starts with an installed-version check and ends with `## Links`.
- Listed in `.claude/skills/README.md`.
- Written against Vite 8: `build.rolldownOptions` (`rollupOptions` is deprecated).

## Verified

- Shows up in the session skill list.
- Every `## Links` URL returns 200; relative architecture links resolve.
- Checked against `code-standards.md` and `architecture-context.md` (no contradictions); Prettier passes.

## Notes

- Community skills were searched with `npx skills find`; none kept (reasons in `.claude/skills/README.md`).
