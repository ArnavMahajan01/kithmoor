# 207 — Skill: Babylon.js

Create the `babylonjs` Claude Code skill so every session writes Babylon.js code against the installed version, not memory.

## Implementation

1. Look for an existing skill first: run the `find-skills` skill or `npx skills find babylonjs` ([skills.sh](https://skills.sh)). Keep one only if it is maintained, matches the installed version, and doesn't contradict the context files. Read it fully before keeping it; otherwise write your own.

2. Create `.claude/skills/babylonjs/SKILL.md` with frontmatter `name: babylonjs` and a specific `description` that triggers on: anything in `src/game`, the engine, scenes, meshes, materials, lights and shadows, cameras, input, animation groups, glTF loading, post-processing, the navmesh.

3. Cover, briefly and project-specific:
   - game states stay thin and compose systems (camera, village, actors, bubbles, input)
   - import from deep paths in `@babylonjs/core` (not the package root) so Vite can tree-shake, and register the glTF loader's side effects explicitly; keep every `@babylonjs/*` package on the same version
   - no game rules in Babylon code: anything that changes the world is a command to the sim
   - dispose what you create (meshes, materials, textures, observers) when a state ends
   - the GPU is shared with the local model: every heavy effect (shadows, grass, post-processing) has a setting and a cost measured with the Inspector
   - check migration notes if the installed major version differs from examples

4. Tell the agent to check the installed version first (`node_modules/@babylonjs/core/package.json`) and to prefer the linked docs and the Playground over memory when an API looks unfamiliar.

5. Add a `## Links` section with:
   - [Babylon.js docs](https://doc.babylonjs.com)
   - [ES6 packages and tree shaking](https://doc.babylonjs.com/setup/frameworkPackages/es6Support)
   - [glTF loader](https://doc.babylonjs.com/features/featuresDeepDive/importers/glTF)
   - [Animated characters](https://doc.babylonjs.com/features/featuresDeepDive/animation/animatedCharacter)
   - [Shadows](https://doc.babylonjs.com/features/featuresDeepDive/lights/shadows)
   - [Default rendering pipeline](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/defaultRenderingPipeline)
   - [Navigation and crowds](https://doc.babylonjs.com/features/featuresDeepDive/crowdNavigation)
   - [Thin instances](https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances)
   - [Inspector](https://doc.babylonjs.com/toolsAndResources/inspector)
   - [Playground](https://playground.babylonjs.com), [Sandbox](https://sandbox.babylonjs.com) (drop a `.glb` to check it), [Node Material Editor](https://nme.babylonjs.com)
   - [Babylon.js forum](https://forum.babylonjs.com)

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
