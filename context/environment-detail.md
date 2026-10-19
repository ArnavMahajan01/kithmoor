# Environment detail pass

Requested: 2026-10-19. Branch: `feature/environment-detail`.

The author requests substantially better grass, river, roads and background, using online references and detailed textures. This rendering-only pass extends 220k–228 independently of the pending object/UI phases. Existing NPC work stays intact. It permits matte photographic terrain detail alongside the Meadow palette, keeping the high camera, existing layout, navigation and simulation.

Implementation sequence: (1) locally bundled terrain textures blended using painted layer weights; (2) curved, shaded, varied grass clumps; (3) water normals, shallow-bank colour, foam and flow; (4) distant landscape beyond the playable bounds. Medium/High get detailed surfaces; Low retains vertex-colour terrain. Heavy detail is governed by graphics settings. Dispose every texture, cloned material, mesh and observer on exit.

## Research

- Supplied https://www.youtube.com/watch?v=-BfQ3vl1Y54 and https://www.youtube.com/watch?v=-tbSCMbJA6o : attempted retrieval; video/transcript unavailable. The second page was labelled “Blender Donut Tutorial Part 1 (2026)” by the search tool; no claim to have watched either video.
- https://polyhaven.com/a/leafy_grass — Charlotte Baglioni, CC0; 2 m photographed grass tile.
- https://polyhaven.com/a/grass_path_3 — Rob Tuytel, CC0; 1 m compacted dirt/gravel tile.
- https://polyhaven.com/a/grassy_cobblestone — Charlotte Baglioni and Dario Barresi, CC0; 2 m worn stone tile.
- https://polyhaven.com/license — asset licence verified on 2026-10-19. Original JPG maps retained, source metadata and hashes recorded. No paid assets.
- https://polyhaven.com/our-api — API metadata used at development time with an identifying User-Agent; no live API dependency in the game.
- https://doc.babylonjs.com/features/featuresDeepDive/materials/using/materialPlugins/ — extend the existing PBR lighting rather than bypass shadows/daylight.
- https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances/ — share repeated blade geometry in one draw call.
- https://polyhaven.com/a/grass_medium_01 — useful Blender/geometry-nodes grass reference, but its listed source mesh has millions of triangles. Do not import it wholesale into this browser game.

## Verification

Implemented and inspected in the real WebGL renderer. Typecheck and ESLint pass. Production build passes (Babylon startup chunk 694.65 kB, 152.80 kB gzip at this workspace state, which includes pre-existing NPC changes). All 2,079 tests in 237 files pass with `npx vitest run --maxWorkers=4`, including paint updates, water UVs, scenery geometry, disposal and navigation. The first unrestricted full run had three timeouts while a browser capture was running. Reducing test concurrency resolved them without changing test timeouts. An earlier sandboxed run could not bind the fake-server tests. No known failing check remains.

Final browser checks: High requests exactly six 4096 maps, Medium six 2048 maps, Low none. Grass counts 18,000 / 10,800 / 0, with two lights on every preset. No browser exceptions, shader errors or HTTP failures. River, dusk and night captures inspected. At 1600 × 1000, headless Brave with Metal and vsync disabled, the five-second preview sample averaged 12.04 ms / 83 fps on High (p95 17.90 ms), 8.21 ms / 122 fps on Medium (p95 9.70 ms), 3.29 ms / 304 fps on Low at render scale 1 (p95 5.60 ms). No local model was running, so these figures are not an integrated game/model performance claim.

Terrain transfers: Medium 10.13 MiB, High 34.86 MiB, WebP across the six chosen maps. GPU allocation including mipmaps is about 128 / 512 MiB. Medium remains default.

Captures: `socials/15-maps/images/environment-detail-square.png` and `environment-detail-river.png` (real renderer showcase, no actors/model calls). Browser record and capture source: `socials/15-maps/images/source/environment-detail/`. These and article 25 / posts T80, R30, I06 are local drafts in gitignored `socials/`, not published or committed. The implementation and assets are on `feature/environment-detail`, with all earlier uncommitted work preserved.

## Further primary artist references

- https://jesshiderue4.wordpress.com/materials/stylized-wind-blown-grass/ — Jess Hider's own tutorial: upward-facing blade normals, roots anchored during wind, colour gradients and matte roughness. These principles match the curved geometry and shading used here. No shader or image was copied.
- https://80.lv/articles/meadows-creating-stylized-nature-in-ue4 — David Holland's first-person breakdown: subtle broad colour patches, hand-shaped foliage, simple readable colour maps and authored composition. Applicable principles, not an Unreal-specific dependency.
- https://80.lv/articles/breakdown-how-to-create-a-peaceful-fantasy-nature-environment — Antonin Pardon's first-person breakdown: mixed plant sizes and types, curved foliage geometry and ground/grass colour continuity. Supports replacing uniform triangular blades with varied curved clumps.
- https://twitter.com/SaralieWagstrom/status/1574797115477434375 — original stylized-water thread discovered through https://80.lv/articles/breakdown-making-stylized-water-in-unreal-engine . Direct X/Twitter access returned 403, so its detailed contents were not relied on.

## Next steps for individual models

1. Trees and shrubs: author a small coherent family of trunk/branch meshes and leaf clusters/cards, with varied silhouettes and transferred canopy normals. Judge from the actual gameplay camera before making a whole forest. Keep the existing model catalog keys and shared materials.
2. Rocks and bridge: sculpt or source a few rounded, weathered forms, bake high-resolution normals to an economical game mesh, then import through the existing model importer with source and licence records. Road/bank pebbles in this pass are generated decoration, not replacement hero rocks.
3. Buildings and props: retain current detailed models while judging the new terrain. Replace one representative cottage only after comparing shape, texel scale, weathering, roof thickness and material consistency. Avoid importing an unrelated pack across the whole village at once.
4. Characters: handle rigging, animation and silhouette as a separate step. Increasing texture size does not fix a weak mesh or rig.

The existing Blender source and GLB pipeline remain available. Runtime grass, scenery-ring and pebble meshes are engine-generated decorations, not new Blender library exports. No existing character, house or tree model is replaced in this first environment pass.

## Editor integration follow-up

The author requested the new environment directly in the editor. `Viewport` now uses the shared `addEnvironment` for ground textures, wind grass, water, stones and background hills. The graphics selector chooses the same 2K/4K tiers. Material bindings update during brush/feature previews, while decorative scattering waits for a 180 ms pause. Committed changes and undo/redo refresh immediately.

The shared environment now exposes `suspendMaterials` and `refresh`. The editor restores borrowed sources before destructive layout updates, reuses its existing terrain material/textures, and releases replaced water material copies. Opening another map, switching quality and disposal clear owned resources and pending timers. A grid of rotated blocker footprints places editor-only grass without rebuilding Recast during a drag. The game retains its actual navmesh sampler. Empty/model-only layouts omit the landscape ring.

Browser verification exercised repeated ground/river previews, actual path edit/undo/redo, and Low/Medium/High switching. Painting changed the actual texture-blend attribute and reused the ground material. After five repeated preview cycles and restoration, scene counts remained 534 meshes, 248 materials, 194 textures and 6 before-render observers, matching the starting Medium scene. High selected six 4096 maps and 18,000 clumps. Decorative meshes remain unpickable, authored ground remains pickable, and the test map was not saved. No browser runtime/shader errors. Records: `socials/15-maps/images/source/environment-detail/editor-verification.json`; screenshot: `socials/15-maps/images/environment-detail-editor.png`.

Final integration checks: 2,081 tests / 238 files passed with four workers, plus typecheck, lint and build. `npm run editor` remains running. No commits or publications.
