# 207 — Skill: Babylon.js

- **Spec:** [207-skill-babylonjs.md](../feature-specs/14-babylon-bootstrap/207-skill-babylonjs.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- Searched for a community skill first (`npx skills find babylonjs`): `terminalskills/skills@babylonjs` (4 installs; read in full: it imports from the `@babylonjs/core` package root, which defeats tree shaking and contradicts the deep-import rule), `discover-dmc/motionstack@babylonjs-engine` (5 installs; its SKILL.md was not reachable at its repository path), and generic Three.js / Blender / WebXR skills. None kept; recorded in `.claude/skills/README.md`.
- `.claude/skills/babylonjs/SKILL.md`: check the installed version first (9.31.0), where things live in `src/game`, thin states that dispose what they create, deep imports and the side-effect imports that fail only at runtime (loaders, mesh builders, shadows, the Inspector), the `.pure` twins in v9, chunk sizes in the build, no game rules in Babylon code (commands to the sim, `import type` only from `@sim`), the GPU shared with the local model (every heavy effect in `graphics-settings.ts`, measured with the Inspector), models (self-contained `.glb`, 1 unit = 1 m, Sandbox first, `instantiateModel`), the Inspector (dev only, `ShowInspector`, `StartInspectable` and the Inspector CLI), and testing on `NullEngine`. `## Links` as the spec lists.
- Updated after 209–212 with what the build taught: `registerBuiltInLoaders()` instead of the static glTF import, the entries-aware Babylon chunk group, packing textures with `gltf-transform copy`.
- Listed in `.claude/skills/README.md`.

## Verified

- All 13 links in `## Links` (11 lines) return 200.
- The skill appeared in this session's skill list right after it was written.
- Checked against `code-standards.md` (Game) and `architecture-context.md`: nothing contradicts them; the skill points to them as the rules that win.

## Notes

- `.claude/` is gitignored (open follow-up), so the skill isn't in git.
