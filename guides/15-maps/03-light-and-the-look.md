# Light and the Look

Covers: spec 220. Files: [src/game/look/](../../src/game/look), [src/game/graphics-settings.ts](../../src/game/graphics-settings.ts), [src/game/states/world-state.ts](../../src/game/states/world-state.ts). Last updated: 2026-10-18.

How the village gets its sunlit-miniature look: a warm sun and a sky-blue fill, soft shadows that stay cool instead of black, a gentle colour grade, bloom, a tilt-shift blur, and contact shadows on High. Every piece follows the graphics settings, because the villagers' language model may share the same graphics card. Read [the village in the game](02-the-village-in-the-game.md) first. The colours come from [ui-context.md → Lighting and the look](../../context/ui-context.md#lighting-and-the-look).

## The sun and the sky fill

`addLighting` ([lighting.ts](../../src/game/look/lighting.ts)) adds two lights:

- **The sun**, a `DirectionalLight` in `#fff1c9` at intensity 1.4, standing 48° above the horizon at a bearing of 140° (south-east, late morning). `sunDirection` turns the bearing into a direction using the village's measured north, so it doesn't depend on Babylon's axes. Day and night (spec 228) will move it.
- **The sky fill**, a `HemisphericLight` at intensity 0.45: `#bfe3f5` from above, the shadow tint `#2b4566` from below.

Shadows are never black because nothing darkens them on purpose. Where the sun doesn't reach, only the fill lights a surface, so shadows take the fill's sky blue, darker towards the tint on faces that look down. The shadow generator's own darkening is off (`setDarkness(0)` in Babylon means it adds none beyond the missing sunlight).

The first intensities (sun 2.6, fill 0.75) were too bright for these physically based materials: lit and shadowed surfaces both came out at full brightness, the greens looked neon, and the shadows couldn't be seen.

## Shadows

When the shadow setting isn't `off`, a `ShadowGenerator` on the sun draws a shadow map:

| Quality | Map size | Filtering |
|---|---|---|
| `low` | 1024 | PCF, low quality |
| `medium` | 2048 | PCF, medium |
| `high` | 4096 | PCF, high |

The village's scenery (`village.scenery`: buildings, props, trees) casts shadows. The scenery and the `nav:` ground and paths receive them. `fitShadowFrustum` fits the sun's shadow camera once, by hand, around a sphere holding all of them, with the sun standing back along its direction. Babylon's automatic fitting would redo that every frame for a scene that never moves. The map is drawn **once**, when the scene is ready (`REFRESHRATE_RENDER_ONCE` inside `executeWhenReady`), because nothing moves yet. Villagers will move (spec 242), and their shadows will need redrawing.

Bias 0.0015 and normal bias 0.03 keep surfaces from shadowing themselves; with almost no bias the whole village came out speckled.

Materials are frozen only **after** the lights and shadows are added (`village.freezeMaterials()`): a frozen material doesn't take in lights or shadows added later.

## The post-processing

`addLook` ([post-processing.ts](../../src/game/look/post-processing.ts)) builds what the settings ask for on the camera.

With **post-processing** on (Medium and High), one `DefaultRenderingPipeline`, in HDR with 4× multisampling:

- **Colour grade** (`GRADE`): colour curves with saturation +8, a lean towards warm orange (hue 40°, strength 8), and the darkest tones lifted (+12), so shadows never crush.
- **Bloom** (`BLOOM`): only above a brightness of 0.82, at a low weight (0.18), so only highlights glow.
- **Tilt-shift** (`TILT_SHIFT`): depth of field focused on the middle of the village (about 110 m from the overview camera), so the far trees and the river soften and the village reads as a miniature. It takes a very long lens (1200 mm) at f/0.5 to blur anything at that distance. The first try (220 mm at f/1.1) did nothing visible.
- **The sky colour.** The pipeline renders in linear colour and converts to the screen's gamma at the end. The sky is the clear colour, given in gamma space, so `addLook` hands it over converted to linear space and puts it back on `dispose`. Without that the sky came out washed-out grey.
- **Depth.** Depth of field turns on the scene's depth renderer, which disposing the pipeline leaves running, so `dispose` turns it off (a test found the leftover texture).

With **ambient occlusion** on (High only), an `SSAO2RenderingPipeline` adds soft contact shadows where things meet the ground, at half resolution (16 samples, radius 1.5 m).

With both off (Low), nothing is added and the scene keeps plain tone mapping from [config.ts](../../src/game/config.ts).

**Tone mapping** changed with this spec from ACES to **Khronos PBR Neutral** (`RENDER_CONFIG.toneMapping`). Once the pipeline tone-maps every pixel, ACES greyed the sky and dulled the palette; PBR Neutral is designed to keep base colours true.

## The settings

| | Low | Medium (default) | High |
|---|---|---|---|
| Shadows | off | 2048, PCF medium | 4096, PCF high |
| Grade, bloom, tilt-shift | off | on | on |
| Ambient occlusion | off | off | on |
| Render scale | 0.75 | 1 | 1 |

In the dev server, `?graphics=low|medium|high` picks a preset and `?scale=` overrides the render scale.

## What it costs

`?perf` in the dev page's address logs frame times once the world has run for 4 s ([dev/perf.ts](../../src/game/dev/perf.ts), `logFrameTimes`). Measured on 2026-10-18 on an Apple M4 Pro in Chromium with vsync off, 1280 × 720, with the village and nothing else (no model running):

| Preset | Mean frame | 95th percentile |
|---|---|---|
| Low, render scale 1 (everything off) | 1.38 ms | 2.80 ms |
| Medium | 2.76 ms | 4.30 ms |
| High (everything on) | 4.23 ms | 6.60 ms |

All far under a 60 fps frame (16.7 ms) on this machine. The real test is a weaker GPU while the villagers' model is running on it (phase 28).

The look also made the start-up download bigger: Babylon's start-up chunk went from 232 KB to 483 KB (57 to 110 KB compressed), because shadows, the pipeline and SSAO now load at start. Loading them only when a setting needs them is a possible saving for later.

## Testing

`lighting.test.ts`: the sun's direction from its bearing, the palette colours, shadows off on Low, the map size per quality, casters and receivers set and cleared on `dispose`, and the shadow camera fitted around the meshes. (PCF needs WebGL 2, which the test engine lacks, so filtering was checked in the browser.) `post-processing.test.ts`: nothing on Low; on Medium the grade, bloom and tilt-shift settings, the sky in linear space and restored after; SSAO only on High; everything removed on `dispose`. `world-state.test.ts`: the world adds the sun and the fill and leaves nothing behind.
