# 072 — Skill: OpenAI-Compatible API

- **Spec:** [072-skill-openai-compatible-api.md](../feature-specs/04-brain/072-skill-openai-compatible-api.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `.claude/skills/openai-compatible-api/SKILL.md`: the one client (`chatCompletion`) and the one place that sends model HTTP requests (`postJson`), request and response fields, how structured output differs between Ollama, the llama.cpp server and OpenAI-style cloud providers, a short section on SSE streaming for later, and timeouts, aborts and typed errors.
- Listed in `.claude/skills/README.md`.
- Searched for an existing skill (`npx skills find openai api`): nothing relevant, none kept.

## Verified

- The skill appears in the session's skill list.
- Three of the four `## Links` URLs return 200. `platform.openai.com/docs/api-reference/chat` returns 403 to a command-line request (the site blocks scripts), so that one could not be confirmed by script; it is the official reference URL named in the spec.
- The llama.cpp row was checked against the server README (its `response_format` takes `json_schema` with the schema placed directly in `response_format.schema`); the Ollama row against the compatibility and structured-output pages.
- Nothing in it contradicts the context files.
