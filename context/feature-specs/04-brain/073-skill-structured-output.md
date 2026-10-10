# 073 — Skill: Structured Output from Small Models

Create the `structured-output` Claude Code skill so every session gets reliable JSON from 3–8B models.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find llm structured output json` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/structured-output/SKILL.md` with frontmatter `name: structured-output` and a specific `description` that triggers on: new model calls, output schemas, parse failures, fallbacks.

3. Cover, briefly and project-specific:
   - small, flat schemas with length limits; enums from game data
   - one retry with the validation error, then fallback
   - measure schema pass rate with the eval tools before and after changes

4. Add a `## Links` section with:
   - [Ollama structured outputs](https://docs.ollama.com/capabilities/structured-outputs)
   - [llama.cpp server (grammars, JSON schema)](https://github.com/ggml-org/llama.cpp/tree/master/tools/server)
   - [Zod JSON Schema](https://zod.dev/json-schema)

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
