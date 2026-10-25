# 334 — Skill: LLM Safety

Spec: [334](../feature-specs/27-safety/334-skill-llm-safety.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Searched the skill catalog, retained none of the generic audit/agent security packages, and created the project-specific llm-safety skill. It covers quoted player data, input/output checks before publication, in-character fallback, injection evals with prompt changes, local reports and an accurate disclosure. Added the skill index entry. No game code changed.

## Verified

Skill validator passes. The same project skill-directory/frontmatter discovery enumerates 27 skills including exactly one llm-safety entry. Both required official links opened successfully. Rules agree with existing boundaries and prompt standards. Files are in the standard .claude/skills discovery path for new sessions, but no second Claude Code model session was launched. The skill/index remain gitignored under repository policy.
