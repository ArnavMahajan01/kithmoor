# 020 — Skill: Vitest

Create the `vitest` Claude Code skill so every session writes fast, deterministic tests.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find vitest` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/vitest/SKILL.md` with frontmatter `name: vitest` and a specific `description` that triggers on: writing or fixing tests, snapshots, test config.

3. Cover, briefly and project-specific:
   - tests next to code as `*.test.ts`; Node environment by default
   - snapshot tests for prompt builders and transcripts; review diffs before `-u`
   - never call a real model — use the mock brain
   - seeded RNG in tests, no timers

4. Tell the agent to check the installed version first (`node_modules/vitest/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [Vitest guide](https://vitest.dev/guide/)

6. Add the skill to `.claude/skills/README.md`.

## Scope Limits

- no project code changes
- link to docs instead of copying them
- rules in `context/` win over the skill

## Check When Done

- the skill shows up in the skill list of a new Claude Code session
- every link in the skill's `## Links` section opens
- nothing in the skill contradicts `context/code-standards.md` or `context/architecture-context.md`
- `.claude/skills/README.md` lists the skill
