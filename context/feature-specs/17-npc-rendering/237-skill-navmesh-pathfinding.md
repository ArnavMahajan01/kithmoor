# 237 — Skill: Navmesh Pathfinding

Create the `navmesh-pathfinding` Claude Code skill so every session keeps villagers' walking consistent with the sim.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find navmesh` and `npx skills find pathfinding` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/navmesh-pathfinding/SKILL.md` with frontmatter `name: navmesh-pathfinding` and a specific `description` that triggers on: villager paths, the navmesh, anchors, crowd agents, stuck or sliding models.

3. Cover, briefly and project-specific:
   - the sim decides *where*; the navmesh only decides *how to walk there*
   - the navigation plugin V2 (`@babylonjs/addons`, built on recast-navigation-js) is created async; its version matches `@babylonjs/core`
   - cache paths between anchors
   - snap to the anchor on `arrived`
   - rebuild the navmesh only on load, never per frame

4. Add a `## Links` section with:
   - [Babylon navigation and crowds](https://doc.babylonjs.com/features/featuresDeepDive/crowdNavigation)
   - [Navigation plugin V2 announcement](https://forum.babylonjs.com/t/navigation-plugin-v2-is-here/60751)
   - [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js)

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
