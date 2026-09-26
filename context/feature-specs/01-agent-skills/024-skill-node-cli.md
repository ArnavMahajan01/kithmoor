# 024 — Skill: Node CLI Tools

Create the `node-cli` Claude Code skill so every session builds the terminal harness and scripts consistently.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find node cli typescript` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/node-cli/SKILL.md` with frontmatter `name: node-cli` and a specific `description` that triggers on: anything in `tools/`, command-line args, interactive prompts, JSONL logs.

3. Cover, briefly and project-specific:
   - run with `tsx`
   - `util.parseArgs` + Zod for args
   - `node:readline` for interactive mode
   - JSONL append-only logs under `runs/`

4. Tell the agent to check the installed version first (`node_modules/tsx/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [tsx](https://github.com/privatenumber/tsx)
   - [util.parseArgs](https://nodejs.org/api/util.html)
   - [readline](https://nodejs.org/api/readline.html)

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
