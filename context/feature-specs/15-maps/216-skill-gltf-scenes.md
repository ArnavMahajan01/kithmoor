# 216 — Skill: glTF Village Scenes

Create the `gltf-scenes` Claude Code skill so every session builds and exports village scenes that match the sim's locations.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find gltf` and `npx skills find blender` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed versions, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/gltf-scenes/SKILL.md` with frontmatter `name: gltf-scenes` and a specific `description` that triggers on: building or editing the village in Blender, exporting `.glb`, node naming (zones, anchors, spawns, object points, nav), recolouring packs, optimising models.

3. Cover, briefly and project-specific:
   - the node naming rules from `ui-context.md` → Maps (spec 217); every zone's `locationId` must exist in content
   - 1 unit = 1 metre, Y up, the village centred on the origin
   - export from Blender as one `.glb` (glTF 2.0, apply transforms, include custom properties) to `assets/maps/`
   - optimise every export with glTF Transform (`meshopt` geometry, KTX2 or WebP textures, prune and dedupe), and check it in the Babylon Sandbox
   - recolour pack materials to the Meadow palette; one shared palette texture where possible

4. Add a `## Links` section with:
   - [Blender manual: glTF 2.0 export](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html)
   - [glTF-Blender-IO](https://github.com/KhronosGroup/glTF-Blender-IO)
   - [glTF Transform](https://gltf-transform.dev)
   - [meshoptimizer / gltfpack](https://github.com/zeux/meshoptimizer)
   - [Babylon glTF loader](https://doc.babylonjs.com/features/featuresDeepDive/importers/glTF)
   - [Babylon Sandbox](https://sandbox.babylonjs.com)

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
