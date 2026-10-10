# 071 — Skill: Ollama

Create the `ollama` Claude Code skill so every session runs and debugs the local dev model correctly.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find ollama` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/ollama/SKILL.md` with frontmatter `name: ollama` and a specific `description` that triggers on: Ollama setup, model choice, `keep_alive`, browser CORS, slow or failing local calls.

3. Cover, briefly and project-specific:
   - OpenAI-compatible endpoint at `/v1`
   - structured output with a JSON schema
   - `keep_alive` warm-up, `OLLAMA_NUM_PARALLEL`, `OLLAMA_ORIGINS`
   - embeddings endpoint for memory

4. Add a `## Links` section with:
   - [Ollama docs](https://docs.ollama.com/)
   - [OpenAI compatibility](https://docs.ollama.com/api/openai-compatibility)
   - [Structured outputs](https://docs.ollama.com/capabilities/structured-outputs)
   - [FAQ (env vars, CORS)](https://docs.ollama.com/faq)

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
