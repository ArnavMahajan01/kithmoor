# 198 — Skill: Web Workers

Create the `web-workers` Claude Code skill so every session moves the simulation into a worker without breaking determinism.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find web-workers` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/web-workers/SKILL.md` with frontmatter `name: web-workers` and a specific `description` that triggers on: worker setup, message protocol, transferring snapshots, worker errors.

3. Cover, briefly and project-specific:
   - module workers through Vite
   - Zod-validated messages both ways
   - snapshot size and batching
   - errors never kill the loop silently

4. Add a `## Links` section with:
   - [Web Workers API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)
   - [Vite Web Workers](https://vite.dev/guide/features#web-workers)

5. Add the skill to `.claude/skills/README.md`.

## Scope Limits

- no project code changes
- link to docs instead of copying them
- rules in `context/` win over the skill

## Check When Done

- the skill shows up in the skill list of a new Claude Code session
- every link in the skill's `## Links` section opens
- nothing in the skill contradicts `context/code-standards.md` or `context/architecture-context.md`
- `.claude/skills/README.md` lists the skill
