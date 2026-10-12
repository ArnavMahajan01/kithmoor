# 120 — Skill: Agent Memory

- **Spec:** [120-skill-agent-memory.md](../feature-specs/07-memory/120-skill-agent-memory.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `.claude/skills/agent-memory/SKILL.md`: where memory code lives (pure records in `src/sim/memory`, model and vector work in `src/minds/memory` and `src/minds/reflection`), recency × importance × relevance retrieval, reflection questions → insights → goals, caps and merging to keep prompts small, and why embeddings live outside sim state. `## Links`: the Generative Agents paper and the Ollama docs.
- Listed in `.claude/skills/README.md`.
- Searched for an existing skill (`npx skills find agent memory retrieval`: nothing; `generative agents`: only unrelated media-generation and tool skills). None kept.

## Verified

- The skill shows up in the session's skill list (it appeared as `agent-memory` right after it was written).
- Both links return 200 (`arxiv.org/abs/2304.03442`, `docs.ollama.com`).
- Nothing in it contradicts the context files: it points to them and repeats the boundaries (sim pure, embeddings in minds, all model calls at background priority through `Brain`).

## Notes

- The skill describes the design as built in 121–139, so it was written first and checked again at the end.
