# 334 — Skill: LLM Safety

Create the `llm-safety` Claude Code skill so every session handles player input and model output safely.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find llm security prompt injection` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/llm-safety/SKILL.md` with frontmatter `name: llm-safety` and a specific `description` that triggers on: filters, moderation, prompt injection, reports, the Steam AI disclosure.

3. Cover, briefly and project-specific:
   - player text is quoted data, never instructions
   - input and output filters, in-character fallbacks
   - injection eval set before each prompt change
   - keep `docs/ai-disclosure.md` matching what is built

4. Add a `## Links` section with:
   - [OWASP Top 10 for LLM apps](https://owasp.org/www-project-top-10-for-large-language-model-applications/)
   - [Steam content survey (AI disclosure)](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)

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
