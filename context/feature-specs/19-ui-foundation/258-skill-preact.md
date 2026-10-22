# 258 — Skill: Preact and Signals

Create the `preact` Claude Code skill so every session builds overlay UI the same way everywhere.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find preact` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/preact/SKILL.md` with frontmatter `name: preact` and a specific `description` that triggers on: anything in `src/ui`, components, UI state, hooks.

3. Cover, briefly and project-specific:
   - components render state and emit intents; no game logic
   - `@preact/signals` for UI state only
   - Vite preset setup

4. Tell the agent to check the installed version first (`node_modules/preact/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [Preact docs](https://preactjs.com/guide/v10/getting-started)
   - [Signals](https://preactjs.com/guide/v10/signals/)
   - [Preact Vite preset](https://github.com/preactjs/preset-vite)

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
