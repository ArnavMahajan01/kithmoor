# 120 — Skill: Agent Memory

Create the `agent-memory` Claude Code skill so every session builds NPC memory the way the Generative Agents paper does, within this project's limits.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find agent memory retrieval` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/agent-memory/SKILL.md` with frontmatter `name: agent-memory` and a specific `description` that triggers on: memory records, retrieval scoring, reflection, relationships.

3. Cover, briefly and project-specific:
   - recency × importance × relevance retrieval
   - reflection questions → insights → goals
   - caps and pruning so prompts stay small
   - embeddings live outside sim state

4. Add a `## Links` section with:
   - [Generative Agents paper](https://arxiv.org/abs/2304.03442)
   - [Ollama docs (embeddings)](https://docs.ollama.com/)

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
