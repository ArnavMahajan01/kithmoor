# 023 — Skill: Deterministic Simulation

Create the `deterministic-sim` Claude Code skill so every session keeps `src/sim` pure and reproducible.

## Implementation

1. Create `.claude/skills/deterministic-sim/SKILL.md` with frontmatter `name: deterministic-sim` and a specific `description` that triggers on: any change under `src/sim`, RNG, events, world state, replays.

2. Cover, briefly and project-specific:
   - pure `(state, input) → { state, events }` functions
   - seeded RNG passed in; game clock instead of wall time
   - every change emits a typed event; ids are stable prefixed strings
   - world hash and replay as the regression check

3. Add a `## Links` section with:
   - [Architecture invariants](../../../context/architecture-context.md)
   - [structuredClone (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone)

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
