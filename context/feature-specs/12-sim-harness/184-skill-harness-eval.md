# 184 — Skill: Harness Evaluation

Create the `harness-eval` Claude Code skill so every session runs and compares simulation runs the same way every time.

## Implementation

1. Create `.claude/skills/harness-eval/SKILL.md` with frontmatter `name: harness-eval` and a specific `description` that triggers on: "run the sim", "did NPCs get better", batch runs, comparing prompt versions, the phase 0 gate.

2. Cover, briefly and project-specific:
   - `npm run sim` flags, run directories, reports
   - batch runs across seeds and `sim:compare`
   - what the phase 0 gate metrics mean (spec 197)

3. Add a `## Links` section with:
   - [Harness specs](../../../context/feature-specs/12-sim-harness/)

4. Add the skill to `.claude/skills/README.md`.

## Scope Limits

- no project code changes
- link to docs instead of copying them
- rules in `context/` win over the skill

## Check When Done

- the skill shows up in the skill list of a new Claude Code session
- every link in the skill's `## Links` section opens
- nothing in the skill contradicts `context/code-standards.md` or `context/architecture-context.md`
- `.claude/skills/README.md` lists the skill
