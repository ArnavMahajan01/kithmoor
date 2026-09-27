# 022 — Skill: Zod

- **Spec:** [022-skill-zod.md](../feature-specs/01-agent-skills/022-skill-zod.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `.claude/skills/zod/SKILL.md`, project-specific. Starts with an installed-version check and ends with `## Links`.
- Listed in `.claude/skills/README.md`.
- Written against Zod 4.6: `z.toJSONSchema` with `reused: "inline"`, `cycles: "throw"`, `unrepresentable: "throw"` was probed; it inlines reused objects and throws on dates.

## Verified

- Shows up in the session skill list.
- Every `## Links` URL returns 200; relative architecture links resolve.
- Checked against `code-standards.md` and `architecture-context.md` (no contradictions); Prettier passes.

## Notes

- Community skills were searched with `npx skills find`; none kept (reasons in `.claude/skills/README.md`).
