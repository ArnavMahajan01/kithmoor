# 315 — Skill: IndexedDB Saves

Create the `indexeddb` Claude Code skill so every session stores saves safely in the browser.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find indexeddb` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/indexeddb/SKILL.md` with frontmatter `name: indexeddb` and a specific `description` that triggers on: save/load code, storage errors, migrations, tests for storage.

3. Cover, briefly and project-specific:
   - small wrapper (`idb`) behind the persistence interface
   - Zod-validate on load; migrations chain
   - `fake-indexeddb` in tests

4. Tell the agent to check the installed version first (`node_modules/idb/package.json`) and to prefer the linked docs over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [IndexedDB (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
   - [idb](https://github.com/jakearchibald/idb)
   - [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB)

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
