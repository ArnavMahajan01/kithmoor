# Camera, water and daylight

Covers: 226–228 and the 2026-10-19 environment detail pass. Last updated: 2026-10-19. Builds on [places and walking](04-places-and-walking.md) and [light and the look](03-light-and-the-look.md).

The village now has a follow camera, moving water and plants, and light from the simulation clock. These are rendering systems. They never advance the simulation or decide where somebody walks.

## Following without turning

[createFollowCamera](../../src/game/camera/follow-camera.ts#createFollowCamera) looks north at 50 degrees. Wheel up or `+` zooms in, wheel down or `-` zooms out. There are three distances: 26, 40 and 60 metres, limited further if the village or window is too small. Text inputs and browser modifier shortcuts keep their keys.

The target can move 1.5 metres inside a deadzone. Beyond that, exponential easing follows it. The world follows `WorldServices.player.position` when the player actor is available (229), otherwise `places.spawns.playerStart`. There is no camera rotation or cinematic mode.

[groundFootprint](../../src/game/camera/follow-camera.ts#groundFootprint) projects the top and bottom view edges onto ground height zero. The far edge is wider. That footprint limits both zoom distance and target position. Clamping runs again during easing and after resizing. Tests independently cast the actual camera's four corner rays onto the ground at village edges, for wide, portrait and rotated-north cases.

[addLook](../../src/game/look/post-processing.ts#addLook) returns `setFocus`, which updates focus distance and lens length as the camera zooms. Scaling the old overview lens prevents the closer view becoming mostly blurred.

## Water and wind

[addEnvironment](../../src/game/look/environment.ts#addEnvironment) copies materials used by water and plants. Materials shared by name with buildings remain rigid. The PBR plugins add moving water normals, deep-to-shallow colour, view-angle tint, broken bank foam and a vertex bend anchored at each plant's base. River UVs carry cumulative distance along the line so flow still works on east-west and bent rivers. Pond and well water use separate round-edge material copies. The carved shore varies slightly inward, staying within the existing water blocker. River and well water keep normal lighting. No reflection camera or downloaded texture is required.

[meadowMatrices](../../src/game/look/meadow.ts#meadowMatrices) makes repeatable decorative positions on walkable grassy ground. It avoids authored paths, painted plazas, buildings and water. Ground data supplies the exact height, including sculpted ground. [addMeadow](../../src/game/look/meadow.ts#addMeadow) draws nine curved, tapered blades per clump (45 shared triangles), with darker roots, lighter tips and broad patches of instance colour in one thin-instanced mesh, without shadows. Existing editor scatter remains separate.

The `windGrass` graphics switch is off on Low. Medium draws up to 10,800 clumps, High up to 18,000. Placement uses the effective ground after paths and river carving, so roots meet the surface. `grassDensity` still thins the map's authored grass and flower scatter to 25/60/100 percent. The showcase's `?grass=0` removes the extra meadow for a fair frame-time comparison.

## Ground detail and scenery

[TerrainPlugin](../../src/game/look/terrain-material.ts) blends three photographed materials using the `terrainBlend` attribute from [buildGroundMesh](../../src/game/map/ground.ts#buildGroundMesh). Grass and flower layers use grass, stone uses cobblestone, soil/sand/mud use the path texture. Painting updates the colour and blend attribute together. The editor, live world and showcase share this detailed material. The editor refreshes bindings immediately after painting and defers grass/stone regeneration until a 180 ms pause. No texture lookup decides navigation.

Albedo and OpenGL normal maps come from Poly Haven, CC0. [Credits](../../assets/CREDITS.md) name the authors. Original JPGs stay unmodified in `assets/third-party/polyhaven-terrain/`. [prepare-terrain.py](../../tools/art/prepare-terrain.py) makes 2K and 4K WebP copies with Pillow. Vite hashes the local URLs. World-space tiling uses the source's physical metres, blends a rotated secondary sample to soften repetition, and preserves more Meadow green than photographic brown on grass. Surface roughness stays matte.

| Preset | Terrain textures | Extra meadow | Distant hills / pebbles |
| --- | --- | --- | --- |
| Low | none | none | off |
| Medium (default) | six 2048-square maps | up to 10,800 clumps | on |
| High | six 4096-square maps | up to 18,000 clumps | on |

Only the chosen texture tier is requested. Six 4K RGBA maps with mipmaps occupy approximately 512 MiB of GPU memory, versus 128 MiB at 2K. WebP saves storage and transfer, not GPU allocation. The local model still needs its own memory.

[addGroundDetails](../../src/game/look/ground-details.ts#addGroundDetails) scatters small stones along roads and riverbanks, sunk into effective ground. Their shared rounded geometry is thin-instanced with varied tints. [addLandscape](../../src/game/look/landscape.ts#addLandscape) draws a matte hill ring outside the playable boundary. Neither is pickable or included in navigation. The camera remains clamped to the village, so the distant ring is mainly useful at the boundary and in wider tooling views. Existing authored trees and buildings are unchanged.

The environment owns cloned ground/plant/water materials, downloaded texture instances, grass, stones, landscape and its animation observer. Disposal restores source materials and frees only owned resources. `suspendMaterials` restores borrowed source materials before editor mutations dispose or replace meshes. `refresh` reuses the terrain material and texture set, prunes unused copies, updates the water attributes and can defer decorative geometry during brush strokes. These shaders extend PBR, so the existing sun, sky fill and shadows still light them.

## One clock, two lights

[daylightAt](../../src/game/look/day-night.ts#daylightAt) interpolates a small palette across the worker snapshot's minute. Dawn warms, noon is neutral, dusk turns orange, and night becomes blue. [addDayNight](../../src/game/look/day-night.ts#addDayNight) eases the displayed light and exposure, moves the sun using the map's north, fades its shadows and refreshes the shadow map after enough movement. Materials receiving changing light stay unfrozen, while world matrices remain frozen.

Windows and authored lantern glow surfaces get isolated emissive copies at night. There are still only the sun and sky-fill lights. This does not implement the later object-state lighting system. Small vegetation bends do not redraw static shadow silhouettes every frame.

[reducedMotion](../../src/game/motion.ts#reducedMotion) reads the live OS preference or `?motion=reduced`. Camera movement and lighting switch immediately, and decorative water/wind animation stops. Changing the OS preference is picked up without reloading.

## Look and measure

Run `npm run dev`. The game uses real worker time. For an accelerated visual preview, open `/tools/map-showcase/`: Noon, Dusk, Night and Accelerate clock use the same renderer with a local preview clock. The default view has no actors or model calls and never writes a map. `npm run render` adds `?characters=1` for a staged four-human review, using the real character assets, navmesh routes and animation clips without simulation decisions. That mode has an orbit camera whose focus follows its radius. `?ui=0` hides its controls for recording. `?perf&graphics=high&grass=0` measures without meadow grass. Compare with `?perf&graphics=high` at the same window size. Records [227](../../context/progress/227-water-and-wind.md) and [228](../../context/progress/228-day-night-lighting.md) hold measured results and limits.
