# Camera, water and daylight

Covers: 226–228. Last updated: 2026-10-19. Builds on [places and walking](04-places-and-walking.md) and [light and the look](03-light-and-the-look.md).

The village now has a follow camera, moving water and plants, and light from the simulation clock. These are rendering systems. They never advance the simulation or decide where somebody walks.

## Following without turning

[createFollowCamera](../../src/game/camera/follow-camera.ts#createFollowCamera) looks north at 50 degrees. Wheel up or `+` zooms in, wheel down or `-` zooms out. There are three distances: 26, 40 and 60 metres, limited further if the village or window is too small. Text inputs and browser modifier shortcuts keep their keys.

The target can move 1.5 metres inside a deadzone. Beyond that, exponential easing follows it. The world follows `WorldServices.player.position` when the player actor is available (229), otherwise `places.spawns.playerStart`. There is no camera rotation or cinematic mode.

[groundFootprint](../../src/game/camera/follow-camera.ts#groundFootprint) projects the top and bottom view edges onto ground height zero. The far edge is wider. That footprint limits both zoom distance and target position. Clamping runs again during easing and after resizing. Tests independently cast the actual camera's four corner rays onto the ground at village edges, for wide, portrait and rotated-north cases.

[addLook](../../src/game/look/post-processing.ts#addLook) returns `setFocus`, which updates focus distance and lens length as the camera zooms. Scaling the old overview lens prevents the closer view becoming mostly blurred.

## Water and wind

[addEnvironment](../../src/game/look/environment.ts#addEnvironment) copies materials used by water and plants. Materials shared by name with buildings remain rigid. The PBR plugins add downstream ripple colour, a light bank rim carried by a dedicated vertex attribute, even on untextured water, and a vertex bend anchored at each plant's base. River and well water keep normal lighting. No reflection camera or downloaded texture is required.

[meadowMatrices](../../src/game/look/meadow.ts#meadowMatrices) makes repeatable decorative positions on walkable grassy ground. It avoids authored paths, painted plazas, buildings and water. Ground data supplies the exact height, including sculpted ground. [addMeadow](../../src/game/look/meadow.ts#addMeadow) draws three tapered crossed blades per clump in one thin-instanced mesh, without shadows. Existing editor scatter remains separate.

The `windGrass` graphics switch is off on Low. Medium draws 3,000 clumps, High 5,000. `grassDensity` still thins the map's authored grass and flower scatter to 25/60/100 percent. The showcase's `?grass=0` removes the extra meadow for a fair frame-time comparison.

## One clock, two lights

[daylightAt](../../src/game/look/day-night.ts#daylightAt) interpolates a small palette across the worker snapshot's minute. Dawn warms, noon is neutral, dusk turns orange, and night becomes blue. [addDayNight](../../src/game/look/day-night.ts#addDayNight) eases the displayed light and exposure, moves the sun using the map's north, fades its shadows and refreshes the shadow map after enough movement. Materials receiving changing light stay unfrozen, while world matrices remain frozen.

Windows and authored lantern glow surfaces get isolated emissive copies at night. There are still only the sun and sky-fill lights. This does not implement the later object-state lighting system. Small vegetation bends do not redraw static shadow silhouettes every frame.

[reducedMotion](../../src/game/motion.ts#reducedMotion) reads the live OS preference or `?motion=reduced`. Camera movement and lighting switch immediately, and decorative water/wind animation stops. Changing the OS preference is picked up without reloading.

## Look and measure

Run `npm run dev`. The game uses real worker time. For an accelerated visual preview, open `/tools/map-showcase/`: Noon, Dusk, Night and Accelerate clock use the same renderer with a local preview clock. This tool has no actors, no model calls and never writes a map. `?ui=0` hides its controls for recording. `?perf&graphics=high&grass=0` measures without meadow grass. Compare with `?perf&graphics=high` at the same window size. Records [227](../../context/progress/227-water-and-wind.md) and [228](../../context/progress/228-day-night-lighting.md) hold measured results and limits.
