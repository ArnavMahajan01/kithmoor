# 072 — Skill: OpenAI-Compatible API

Create the `openai-compatible-api` Claude Code skill so every session talks to every model backend through one client.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find openai api` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/openai-compatible-api/SKILL.md` with frontmatter `name: openai-compatible-api` and a specific `description` that triggers on: the model HTTP client, adapters, streaming, provider errors.

3. Cover, briefly and project-specific:
   - chat completions request/response shape and `usage`
   - `response_format` / JSON schema differences between Ollama, llama.cpp, and cloud providers
   - SSE streaming and partial output
   - timeouts, aborts, and typed errors

4. Add a `## Links` section with:
   - [OpenAI chat API reference](https://platform.openai.com/docs/api-reference/chat)
   - [Ollama OpenAI compatibility](https://docs.ollama.com/api/openai-compatibility)
   - [llama.cpp server](https://github.com/ggml-org/llama.cpp/tree/master/tools/server)
   - [Server-sent events (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)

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
