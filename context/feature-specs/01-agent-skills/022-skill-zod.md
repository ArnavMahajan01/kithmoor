# 022 — Skill: Zod

Create the `zod` Claude Code skill so every session validates every external boundary the same way.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find zod` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/zod/SKILL.md` with frontmatter `name: zod` and a specific `description` that triggers on: schemas, parsing model output, save files, worker messages, env.

3. Cover, briefly and project-specific:
   - `safeParse` → `Result`; readable error messages
   - schemas shared by content, saves, and the worker protocol
   - converting schemas to JSON Schema for model structured output and what to avoid (`$ref`, unions local servers can't handle)

4. Tell the agent to check the installed version first (`node_modules/zod/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [Zod docs](https://zod.dev/)
   - [Zod JSON Schema](https://zod.dev/json-schema)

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
