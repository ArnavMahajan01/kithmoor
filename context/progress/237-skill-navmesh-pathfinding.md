# 237 — Skill: Navmesh Pathfinding

- Spec: [237-skill-navmesh-pathfinding.md](../feature-specs/17-npc-rendering/237-skill-navmesh-pathfinding.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

Searched with `npx skills find navmesh` and `npx skills find pathfinding` (2026-10-19): only Unity NavMesh skills (3 installs or fewer), a 1-install `nav-mesh` skill, and Godot, roguelike, Minecraft and generic graph skills (the most installed, `outfitter-dev/agents@pathfinding`, 23 installs). None covers Babylon.js or recast-navigation-js, so none was kept; the search is recorded in `.claude/skills/README.md`.

Wrote `.claude/skills/navmesh-pathfinding/SKILL.md`: check the installed Babylon and Recast versions; the sim decides where, the navmesh only how; the V2 plugin is created asynchronously and only `navmesh.ts` talks to Recast; corners kept short, height from the navmesh; build once on load; cache paths between spots; snap on `arrived`; anchors, doors, no crowd avoidance; what stuck, sliding, floating and early or late villagers mean. `## Links` has the three links the spec asks for. Added its row to `.claude/skills/README.md`.

## Verified

- ✅ The skill showed up in this session's skill list right after the file was written (`navmesh-pathfinding` with its description).
- ✅ Every link opens: `curl` returned 200 for the Babylon crowd navigation page, the forum announcement and the recast-navigation-js repository.
- ✅ Nothing contradicts `code-standards.md` or `architecture-context.md` (read side by side: deep imports, sim authority, no game rules in Babylon code, rules in `context/` win).
- ✅ `.claude/skills/README.md` lists it.

## Notes

The skill names the files phase 17 then built (`paths.ts`, the path cache, `npc-move-sync.ts`); they exist. `.claude/` is gitignored, so the skill isn't in git.
