# 016 — Skills Conventions and Index

One place that explains how project skills are written and which ones exist.

## Implementation

1. Create `.claude/skills/README.md` with a table of skills (name, when it triggers, spec that created it).

2. Write the conventions:
   - one skill per tool or workflow; descriptions name concrete triggers so skills don't overlap
   - every tech skill starts with "check the installed version" and ends with a `## Links` section
   - skills point to `context/` files instead of repeating their rules
   - community skills are read in full before being kept, and recorded with their source

3. Add links:
   - [Claude Code skills docs](https://code.claude.com/docs/en/skills)
   - [skills.sh directory](https://skills.sh)
   - [skills CLI](https://github.com/vercel-labs/skills)

## Scope Limits

- no new skills in this spec

## Check When Done

- README exists and lists the five existing project skills
