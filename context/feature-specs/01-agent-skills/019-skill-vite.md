# 019 — Skill: Vite

Create the `vite` Claude Code skill so every session configures Vite correctly for a game with a Web Worker.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find vite` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/vite/SKILL.md` with frontmatter `name: vite` and a specific `description` that triggers on: editing `vite.config.ts`, env variables, workers, asset imports, build problems.

3. Cover, briefly and project-specific:
   - `VITE_` env prefix and `import.meta.env`
   - worker imports with `new Worker(new URL(...), { type: 'module' })`
   - static assets in `assets/` vs `public/`
   - dev-only pages excluded from the production build

4. Tell the agent to check the installed version first (`node_modules/vite/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [Vite guide](https://vite.dev/guide/)
   - [Vite config](https://vite.dev/config/)
   - [Vite Web Workers](https://vite.dev/guide/features#web-workers)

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
