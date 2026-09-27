# 016 — Skills Conventions and Index

- **Spec:** [016-skills-readme.md](../feature-specs/01-agent-skills/016-skills-readme.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `.claude/skills/README.md`: skills table (name, triggers, spec), four conventions, and links to the Claude Code skills docs, skills.sh, and the skills CLI.
- Conventions: one skill per tool with concrete triggers; tech skills check the installed version first and end with `## Links`; point to `context/` instead of repeating rules; community skills read in full and source recorded.

## Verified

- README lists all five existing skills; Prettier check passes.

## Notes

- The file is git-ignored by the `.claude/` entry. See Follow-ups in the tracker.
