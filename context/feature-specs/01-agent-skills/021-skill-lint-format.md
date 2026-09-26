# 021 — Skill: ESLint and Prettier

Create the `lint-format` Claude Code skill so every session keeps lint and formatting passing, including import-boundary rules.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find eslint typescript` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/lint-format/SKILL.md` with frontmatter `name: lint-format` and a specific `description` that triggers on: lint errors, adding lint rules, formatting, boundary violations.

3. Cover, briefly and project-specific:
   - flat config with `typescript-eslint` type-checked rules
   - boundary rules from spec 015 and how to read a violation
   - Prettier owns formatting; ESLint owns correctness

4. Tell the agent to check the installed version first (`node_modules/eslint/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [typescript-eslint](https://typescript-eslint.io/getting-started/)
   - [ESLint docs](https://eslint.org/docs/latest/)
   - [Prettier docs](https://prettier.io/docs/)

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
