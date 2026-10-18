# 216 — Skill: glTF Village Scenes

- **Spec:** [216-skill-gltf-scenes.md](../feature-specs/15-maps/216-skill-gltf-scenes.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- Searched for a community skill first (`npx skills find gltf`, `npx skills find blender`). Read in full and not kept: `freshtechbro/claudedesignskills@blender-web-pipeline` (3.2K installs: recommends Draco, imports Babylon from the package root, uses the deprecated `SceneLoader.ImportMesh`) and `roble3/cc-blender-skill@blender-export` (1.1K installs: general multi-format export, needs a Blender MCP server, says not to use KTX2). The rest were Three.js / R3F loader skills. Recorded in `.claude/skills/README.md`.
- `.claude/skills/gltf-scenes/SKILL.md`: check the installed versions (Blender, glTF Transform 4.5.1 through `npx`, Babylon); the scene as data for the game (the node names from `ui-context.md` → Maps, every id must exist in content, custom properties as glTF extras, read in Babylon from `node.metadata.gltf.extras` and validated with Zod); units, axes, applied transforms, the ×2.5 Kenney scale, collections; the Blender export settings (Include › Custom Properties, Y Up, Apply Modifiers, no lights or cameras, remember settings); optimising without losing named nodes; the meshopt decoder; recolouring packs to the Meadow palette with one shared palette texture. `## Links` as the spec lists.
- Added one line to the `babylonjs` skill pointing to the meshopt decoder issue.
- Listed in `.claude/skills/README.md`.

## Verified

- All 6 links in `## Links` return 200. The Blender option names were checked against the current manual (Blender 5.2 LTS): "Custom Properties: Export custom properties as glTF extras", "Y Up", "Apply Modifiers". gltfpack's `-kn` (keep named nodes) is in its README.
- The skill appeared in this session's skill list right after it was written.
- Nothing contradicts `code-standards.md` or `architecture-context.md`; the skill points to them, and to `ui-context.md` → Maps (spec 217) for the names.
- Tested the optimisation advice on a hand-made glTF with `ground`, `spawn:player-start`, `anchor:well:1` (extras `facing`) and `zone:well` (a mesh, extras `locationId`), glTF Transform 4.5.1:
  - `optimize` with its defaults left only `ground` (the zone was joined into it, the empties pruned)
  - `--flatten false --join false --simplify false` kept the zone, still pruned the spawn and anchor
  - `prune` after `optimize` kept the nodes but removed `EXT_meshopt_compression`
  - `prune --keep-leaves true`, then `optimize --flatten false --join false --simplify false --prune false --compress meshopt --texture-compress webp`, kept all four nodes and their extras, with meshopt
- Loaded that file with Babylon 9.31.0 in a headless browser: node names intact, empties as transform nodes, extras in `metadata.gltf.extras` (`{"facing":"north"}`, `{"locationId":"loc:well"}`).
- Found while doing it: Babylon's default meshopt decoder address becomes `https://cdn.babylonjs.com/v9.31.0/meshopt_decoder.js`, which returns 404, so the load never finishes. Setting another `cdn.babylonjs.com` address is rewritten the same way; a local copy of the decoder works.
- No project code changed (the temporary check page was deleted), so typecheck/lint/test were not needed.

## Notes

- Blender is not installed on this machine yet; it is needed from spec 218.
- `.claude/` is gitignored (open follow-up), so the skill isn't in git.
