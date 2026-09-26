# 018 — Skill: TypeScript

Create the `typescript` Claude Code skill so every session writes strict, boundary-safe TypeScript for this repo.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find typescript` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/typescript/SKILL.md` with frontmatter `name: typescript` and a specific `description` that triggers on: editing any `.ts` file, type errors, tsconfig changes.

3. Cover, briefly and project-specific:
   - strict flags in use (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) and how to satisfy them without casts
   - branded ids, discriminated unions with `never` exhaustiveness checks, `Result` over throwing
   - `unknown` + Zod at boundaries; no `any`, no non-null `!` on external data

4. Tell the agent to check the installed version first (`node_modules/typescript/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [tsconfig reference](https://www.typescriptlang.org/tsconfig/)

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
