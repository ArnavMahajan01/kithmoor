# 3D Art Sources (free only)

The main source list for Kithmoor's look: the game is 3D, rendered with Babylon.js (decided 2026-10-18; see the progress tracker's Architecture Decisions). Free models, animations, textures, tools, Babylon.js techniques, and how to get the vibrant, sunlit, miniature look of the references in `references/look/`. Nothing here costs money. First collected 2026-10-17, expanded 2026-10-18. The old 2D list is `art-sources-2d.md` (an archive; its vector icons and fonts still apply to the UI overlay).

**Licences, read before using anything:**
- **CC0** = use freely, even commercially, no credit needed. Safest.
- **CC BY** = free and commercial, but the creator must be credited (we keep `assets/CREDITS.md`).
- **The creator's own licence** = read it. Quaternius now publishes newer packs under the [Quaternius Asset Licence](https://quaternius.com/license.html) (free in games, commercial use, no reselling the raw files); older downloads say CC0. Record what the download page says on the day you download.
- **Free for non-commercial only** = don't use; the game will be sold on Steam.
- **Paid tiers** = never. Many packs have a free tier and a paid "extra" or "source" tier: use the free tier only.
- Keep every pack unmodified in `assets/third-party/<pack>/` with its licence file (the `asset-licensing` skill, spec 208).

**Our own models come first (2026-10-18, spec 220c).** Most of the village is now made by our own Blender scripts with the art kit (`tools/art/kit.py`, `npm run art:build`): detailed, stylised, built piece by piece, with our own generated textures and no outside files inside. Batches of them are made from the art brief (`kithmoor-art-brief/`, outside the repo) and land in `tools/art/<category>/`. The packs below are for what the kit doesn't make yet, and for quick stand-ins. Anything from outside goes through the map editor's import (spec 220j), which records its source and licence.

**Formats:** Babylon.js loads glTF 2.0 (`.glb` / `.gltf`) best, with animations; also OBJ and STL. FBX is converted in Blender first. Check every model in the [Babylon Sandbox](https://sandbox.babylonjs.com) (drag the file in) before using it: does it load, is it the right scale (1 unit = 1 metre), do its animations play?

---

## Part 1 — The look, broken down

What makes the reference scenes look so good, and how to get each piece in Babylon.js. Most of it is lighting and post-processing, not expensive models.

| Ingredient | In the references | How (Babylon.js) |
|---|---|---|
| **Camera** | high, slightly isometric angle, a little perspective, close enough to read characters | a camera at a fixed angle (about 50° down) with a narrow field of view, following the player with smoothing; no rotation |
| **Tilt-shift** | top and bottom of the frame blurred, so the village looks like a miniature | the depth-of-field effect in the [default rendering pipeline](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/defaultRenderingPipeline) ([depth of field and lens effects](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/dofLenseEffects)) focused on the player, or a cheaper custom blur band; a setting to turn it down |
| **Dense, varied grass** | thousands of blades, lighter and yellower patches, darker roots | [thin instances](https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances) of a blade mesh with a wind sway in a shader; tint by world position between 3–4 Meadow greens; darken the root ([stylised reactive grass on the forum](https://forum.babylonjs.com/t/stylized-animated-and-reactive-grass/62558)) |
| **Flower specks** | poppy red, cornflower blue, daisy white, in clumps | a second thin-instance layer of tiny flower meshes, scattered by a noise mask so they group in patches |
| **Soft sun, cool shadows** | warm key light, long soft shadows that are blue-green, not black | one directional light (warm `#fff1c9`), a hemispheric fill (`#bfe3f5`) with a green ground colour, soft [shadows](https://doc.babylonjs.com/features/featuresDeepDive/lights/shadows) (PCF), [cascaded shadows](https://doc.babylonjs.com/features/featuresDeepDive/lights/shadows_csm) only if the village is large; shadows lifted by the fill so they stay blue |
| **Ambient occlusion** | contact darkening where props meet the grass | the [SSAO pipeline](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/SSAORenderPipeline), High preset only; or baked AO in Blender (free at runtime) |
| **Bloom and glow** | sunlit edges and highlights gently glow | bloom in the default pipeline with a high threshold and low weight; a [glow or highlight layer](https://doc.babylonjs.com/features/featuresDeepDive/mesh/highlightLayer) for lit lanterns |
| **Colour grade** | saturated, warm, slightly lifted shadows | the pipeline's image processing: tone mapping, contrast, exposure, colour curves (a little saturation and warmth) |
| **Stylised shading** | soft, painterly, not plastic | the [cell shading material](https://doc.babylonjs.com/toolsAndResources/assetLibraries/materialsLibrary/cellShadingMat) (`@babylonjs/materials`), a toon ramp built in the [Node Material Editor](https://nme.babylonjs.com) ([node materials](https://doc.babylonjs.com/features/featuresDeepDive/materials/node_material)), or the [MToon port for Babylon.js](https://github.com/noppefoxwolf/babylon-mtoon-material); no shiny PBR on organic things |
| **Grouped props** | fences, crates, hay and flower boxes in clusters | place props in groups around anchors in Blender; don't spread them evenly (even spacing looks artificial) |
| **Life** | goats, chickens, butterflies, falling leaves | small animated animals (Part 3) and [particle systems](https://doc.babylonjs.com/features/featuresDeepDive/particles) for butterflies and leaves; cheap and makes the scene feel alive |
| **Dark accents** | dark wooden fences and posts against bright grass | use the darkest wood ramp for fences; contrast is what makes the greens pop |
| **Water** | soft cartoon water with foam edges | a stylised water node material (scrolling noise, banded colour, foam at the edge from depth); see the forum's [NME water shader](https://forum.babylonjs.com/t/node-material-nme-water-shader/31989) and [ocean node material](https://forum.babylonjs.com/t/ocean-node-material/13554) |

How Tiny Delivery's environment was made (in Unity, but the ideas carry over): terrain with painted paths, dense instanced grass with world-position colour variation and fake root shading, flowers in single-colour patches with yellow grass patches for contrast, rocks sunk into the grass, bushes grouped behind rocks, butterflies and leaves as particles, and tilt-shift on the camera. Source: [Building the environment in Tiny Delivery (DTF, Russian)](https://dtf.ru/indie/4982575-sozdanie-okruzheniya-v-tiny-delivery-s-pomoshchyu-unity).

**The GPU budget matters more for us than for most games:** the local villager model may share the player's GPU. Keep grass thin-instanced, shadow maps small, freeze static meshes, make tilt-shift, AO and bloom switchable in settings, and measure frame time with the model running (phase 28). Babylon's guide: [optimising your scene](https://doc.babylonjs.com/features/featuresDeepDive/scene/optimize_your_scene).

---

## Part 2 — Babylon.js: what we use and where to read about it

The engine (chosen over Three.js, which is a drawing library, and Godot, which would mean rewriting the TypeScript simulation). Version 9.31 on 2026-10-18; check the installed version first.

- **Getting started and packages:** [docs](https://doc.babylonjs.com), [ES6 packages and tree shaking](https://doc.babylonjs.com/setup/frameworkPackages/es6Support) (import from deep paths; keep every `@babylonjs/*` package on one version), [releases](https://github.com/BabylonJS/Babylon.js/releases), [WebGPU support](https://doc.babylonjs.com/setup/support/webGPU) (later, if needed)
- **Loading models:** [glTF loader](https://doc.babylonjs.com/features/featuresDeepDive/importers/glTF), [asset containers](https://doc.babylonjs.com/features/featuresDeepDive/importers/assetContainers) (load once, instantiate many villagers)
- **Characters:** [animated characters](https://doc.babylonjs.com/features/featuresDeepDive/animation/animatedCharacter) (animation groups, blending), [bones and skeletons](https://doc.babylonjs.com/features/featuresDeepDive/mesh/bonesSkeletons) (attaching a held item to a hand)
- **Walking:** [navigation and crowds](https://doc.babylonjs.com/features/featuresDeepDive/crowdNavigation), the [navigation plugin V2 announcement](https://forum.babylonjs.com/t/navigation-plugin-v2-is-here/60751) (in `@babylonjs/addons`, created async, built on [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js)); [navcat](https://github.com/isaac-mason/navcat) is the same author's engine-neutral alternative
- **Look:** [default rendering pipeline](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/defaultRenderingPipeline), [post-processes](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/usePostProcesses), [shadows](https://doc.babylonjs.com/features/featuresDeepDive/lights/shadows), [materials library](https://doc.babylonjs.com/toolsAndResources/assetLibraries/materialsLibrary), [Node Material Editor](https://nme.babylonjs.com)
- **Tools in the browser:** [Playground](https://playground.babylonjs.com) (try an idea in seconds), [Sandbox](https://sandbox.babylonjs.com) (check a model), [Inspector](https://doc.babylonjs.com/toolsAndResources/inspector) (see every mesh, light and frame cost while the game runs), [Babylon.js Editor](https://editor.babylonjs.com) ([source](https://github.com/BabylonJS/Editor)), a free scene editor
- **Help:** the [Babylon.js forum](https://forum.babylonjs.com), where the core team answers
- **Shipping on Steam:** the web build in [Electron](https://www.electronjs.org/docs/latest) (phase 36) with [steamworks.js](https://github.com/ceifa/steamworks.js) (phase 37) and Steam's [upload guide](https://partner.steamgames.com/doc/sdk/uploading); a forum thread on [Babylon.js games on Steam](https://forum.babylonjs.com/t/babylonjs-based-games-on-steam/26691)

---

## Part 3 — Free models

All low-poly. Mix packs with care: pick one main style (Kenney's, Quaternius's or KayKit's) and recolour everything to the Meadow palette so it looks like one world.

### Village buildings and pieces
- [Quaternius Medieval Village MegaKit](https://quaternius.com/packs/medievalvillagemegakit.html) — 300+ modular pieces (walls, roofs, doors, windows, stairs, vines) that snap to a grid; the free Standard version has 176 of them; glTF, FBX, OBJ; CC0 ([itch.io](https://quaternius.itch.io/medieval-village-megakit))
- [Kenney Fantasy Town Kit](https://kenney.nl/assets/fantasy-town-kit) — 160+ modular medieval town pieces; glTF; CC0
- [Kenney Castle Kit](https://kenney.nl/assets/castle-kit) — walls, towers, gates, for the chapel or a manor; CC0
- [KayKit Medieval Builder Pack](https://kaylousberg.itch.io/kaykit-medieval-builder-pack) — 10+ buildings and props, glTF; CC0 (free tier)
- [KayKit Medieval Hexagon Pack](https://kaylousberg.itch.io/kaykit-medieval-hexagon) — 200+ hex tiles, buildings and props, one gradient atlas texture (easy to recolour); CC0 (free tier)
- [Kenney Graveyard Kit](https://kenney.nl/assets/graveyard-kit) — fences, gates, stones, lanterns, for the chapel yard; CC0
- [Kenney Holiday Kit](https://kenney.nl/assets/holiday-kit) — snowy pieces for winter (phase 38); CC0

### Nature (grass, flowers, trees, rocks, water)
- [Quaternius Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) — trees, plants, flowers, rocks, grass, bushes; free Standard version, glTF ([itch.io](https://quaternius.itch.io/stylized-nature-megakit))
- [Quaternius Textured LowPoly Trees](https://quaternius.itch.io/textured-lowpoly-trees) — 45 trees, CC0
- [KayKit Forest Nature Pack](https://kaylousberg.itch.io/kaykit-forest) — trees, rocks, bushes; free tier, glTF
- [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) — 330+ trees, rocks, plants, terrain bits, waterfalls; CC0
- [Kenney Watercraft Kit](https://kenney.nl/assets/watercraft-kit) — boats and a dock, for the river; CC0

### Props and interiors
- [Quaternius Fantasy Props MegaKit](https://quaternius.com/packs/fantasypropsmegakit.html) — barrels, crates, candles, books, potions, tools ([itch.io](https://quaternius.itch.io/fantasy-props-megakit))
- [KayKit Furniture Bits](https://kaylousberg.itch.io/furniture-bits) — 50+ furniture models for cottages; glTF; CC0
- [KayKit Restaurant Bits](https://kaylousberg.itch.io/restaurant-bits) — 140+ kitchen and food models, for the tavern; glTF; CC0
- [KayKit Halloween Bits](https://kaylousberg.itch.io/halloween-bits) — lanterns, candles, pumpkins, for autumn festivals; CC0
- [Kenney Survival Kit](https://kenney-assets.itch.io/survival-kit) — 70+ props (crates, tools, campfire), glTF; CC0
- [Kenney Furniture Kit](https://kenney.nl/assets/furniture-kit), [Food Kit](https://kenney.nl/assets/food-kit), [Mini Market](https://kenney.nl/assets/mini-market) — interiors, market stall goods; CC0

### Villagers (rigged and animated)
- [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) — 5 rigged, animated characters with 25+ accessories; glTF; CC0; animated by the free [KayKit Character Animations](https://kaylousberg.itch.io/kaykit-character-animations) (idle, walk, run, cheer, wave, sit…)
- [KayKit Skeletons](https://kaylousberg.itch.io/kaykit-skeletons) — same rig and animations, for a spooky festival or a later mystery
- [Kenney Mini Characters](https://kenney.nl/assets/mini-characters) and [Blocky Characters](https://kenney.nl/assets/blocky-characters) — small, cute, animated; CC0
- Quaternius character packs — many rigged villagers and townsfolk; check each pack's current licence (CC0 or QAL)
- [Gobkit freebies](https://gobkit.com/freebies) — 79 glTF models under CC0, 58 of them rigged and animated characters (check the style fits)
- **Faces and hands:** low-poly kits keep faces simple; expressions come from the speech bubbles, portraits (spec 408) and emotes (410)

### Animations
- [Quaternius Universal Animation Library](https://quaternius.itch.io/universal-animation-library) — a universal humanoid rig, Mixamo-compatible, made for retargeting; free Standard version with 45 animations; CC0
- [Universal Animation Library 2](https://quaternius.itch.io/universal-animation-library-2) — adds farming, fishing and more (useful for villagers' activities); CC0
- [Mixamo](https://www.mixamo.com) — free animations and auto-rigging from Adobe, but **not CC0**: read Adobe's current terms before using one, and never ship the raw files on their own (the `asset-licensing` skill)

### Animals
- [Quaternius Ultimate Animated Animals](https://quaternius.com/packs/ultimateanimatedanimals.html) and [LowPoly Animated Animals](https://quaternius.itch.io/lowpoly-animated-animals) — farm animals with idle, walk, run (FBX/Blend: convert to glTF in Blender); CC0

### Textures, skies, lighting
- [Poly Haven](https://polyhaven.com) — CC0 [HDRIs](https://polyhaven.com/hdris), textures and [models](https://polyhaven.com/models); an HDRI gives soft sky light and nice reflections on water and metal
- [ambientCG](https://ambientcg.com/list) — CC0 materials and HDRIs (for paper grain on parchment too)
- Low-poly packs mostly use flat colours or one palette texture, which is the easiest thing to recolour to the Meadow palette

### Large catalogues (check every model's licence)
- [Kenney 3D assets](https://kenney.nl/assets/category:3D) — everything CC0, one consistent style
- [itch.io CC0 3D assets](https://itch.io/game-assets/assets-cc0/tag-3d) — each creator declares the licence; open the page and check
- [Poly Pizza](https://poly.pizza) — thousands of low-poly models, mixed CC0 and CC BY ([its Medieval Village bundle](https://poly.pizza/bundle/Medieval-Village-Pack-NsHhjhlrfY) is Quaternius's, CC0)
- [OpenGameArt CC0 3D low poly](https://opengameart.org/content/cc0-assets-3d-low-poly)
- [Sketchfab free models](https://sketchfab.com/features/free-3d-models) — filter by downloadable and CC0 or CC BY
- [AssetHoard free game assets](https://assethoard.com/free-game-assets) — a curated CC0 catalogue
- Overviews: [Best free 3D model sites](https://app.cinevva.com/guides/free-3d-model-sites), [Where to find free game assets in 2026](https://app.cinevva.com/guides/game-assets-guide), [Free 3D animal models](https://app.cinevva.com/game-assets/free-3d-animal-models), [Free rigged character models](https://app.cinevva.com/game-assets/free-3d-character-models), [Free medieval 3D models](https://app.cinevva.com/game-assets/free-medieval-3d-models), [Free PBR textures and HDRIs](https://app.cinevva.com/guides/free-textures-hdris-materials)

---

## Part 4 — Tools (all free) and the asset pipeline

- **[Blender](https://www.blender.org)** — model, recolour, merge, rig, pose, bake AO, lay out the village, and export glTF ([Blender's glTF 2.0 manual](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html), [glTF-Blender-IO](https://github.com/KhronosGroup/glTF-Blender-IO)). A Blender MCP lets Claude drive Blender from a session; worth trying for blocking out buildings.
- **[Blockbench](https://blockbench.net)** — a simple low-poly modeller with painting and animation; free and open source (GPL); good for quick props and icons
- **[Cascadeur](https://cascadeur.com)** — character animation with physics help; has a free tier (check its limits and licence for commercial use before relying on it)
- **[Material Maker](https://www.materialmaker.org)** — free node-based texture maker, for stylised ground and paper textures
- **[glTF Transform](https://gltf-transform.dev)** — optimise every `.glb` from the command line: `meshopt` (best for animated models; Draco doesn't compress animations), textures to KTX2 or WebP, prune, dedupe, resize
- **[meshoptimizer / gltfpack](https://github.com/zeux/meshoptimizer)** — another optimiser; fast, good defaults
- **[Babylon Sandbox](https://sandbox.babylonjs.com)** — drop a model in to check it before it goes into the game
- **[PureRef](https://www.pureref.com)** — a free reference board for collecting look references before modelling
- The [glTF format](https://www.khronos.org/gltf/) itself, from Khronos

**Pipeline, step by step:** download the pack (free tier) → keep it unmodified in `assets/third-party/` with its licence → open in Blender, recolour to the Meadow palette, merge what belongs together, set 1 unit = 1 metre → export `.glb` to `assets/art/` or `assets/maps/` → optimise with glTF Transform → check in the Sandbox → add to the asset manifest (spec 212).

---

## Part 5 — Making our own in Blender

The free kits are low-poly and look like each other. To get our own look, recolour everything to the Meadow palette (`ui-context.md`), model the hero pieces ourselves (the chapel, the well, Mara's cottage, the relic), and let lighting and post-processing do the rest.

- **Stylised grass in Blender:**
  - [Grass in 10 minutes (Tawan Sunflower)](https://bazaar.blendernation.com/listing/grass-in-10-minutes-blender-tutorial/) — free Geometry Nodes tutorial
  - [How to create anime grass in Blender](https://www.blendernation.com/2024/10/29/186136/) — free anime-style setup
  - [Anime grass tutorial](https://trungduyng.substack.com/p/anime-grass-tutorial-blender)
  - [Stylized Grass Fields with Geometry Nodes (retroshaper)](https://retroshaper.itch.io/stylized-grass-fields-in-blender-with-geometry-nodes) — free project file
- **Ghibli-style rocks:** [Tutorial (80.lv)](https://cdn.80.lv/articles/tutorial-ghibli-style-procedural-rocks-in-blender/)
- **Toon water in Blender:** [Toon water shader tutorial (BlenderNation)](https://www.blendernation.com/2020/08/19/toon-water-shader-tutorial/)
- **More free tutorials:** [BlenderNation](https://www.blendernation.com)
- **Workflow tip from the Tiny Delivery breakdown:** collect references on a board first (PureRef), block out big shapes before details, and hide vegetation while shaping the ground.

---

## Part 6 — UI over a 3D scene

The HTML overlay (Preact) stays 2D, drawn over the 3D canvas. With the pixel-art plan gone, its frames are smooth vector art (`ui-context.md` → Visual Style):

- **Frames:** our own SVG enamel and parchment frames with gold trim and gems, in the palette (spec 262b, drawn by `tools/ui-art`, chosen on 2026-10-22 over a lantern-rim style and a recoloured Kenney UI Pack Adventure). Kenney's CC0 UI packs and the archived list in `art-sources-2d.md` are fine as references and starting shapes.
- **Icons:** [game-icons.net](https://game-icons.net) — 4,000+ vector icons, CC BY 3.0 (credit them), recolourable. 47 are used, recoloured by `tools/ui-art` (chosen 2026-10-22); inventory item icons are rendered from our own models (spec 256) so they match the world's lighting
- **Fonts:** Fredoka (OFL, chosen over Baloo 2 and Nunito, spec 262) for titles, labels and HUD numbers, Atkinson Hyperlegible for reading, JetBrains Mono for debug
- **Reference:** [Game UI Database](https://www.gameuidatabase.com/about.php) — HUDs and in-world labels over 3D scenes

---

## Part 7 — References and inspiration (look, don't copy)

- Our saved references: `references/look/` (Tiny Delivery screenshots) and `references/README.md`
- Games to study for the sunlit, miniature, cosy 3D look: Tiny Delivery, Tiny Glade, A Short Hike, Botany Manor, Fae Farm, Dorfromantik, Townscaper, Lil Gator Game, Ooblets
- Studio Ghibli backgrounds, for colour: saturated greens, warm light, blue shadows, white cumulus skies

---

## Part 8 — What carries over from the 2D plan

- The simulation, minds, brain, mystery, harness, worker bridge, saves and UI overlay structure: unchanged.
- Content stays renderer-neutral: villagers and objects name a `modelKey` (specs 238, 252), and the village layout (zones, anchors, object spots) comes from named nodes in the village scene (specs 217, 222–225), checked against content (223).
- Speech and thinking bubbles and name labels are HTML elements pinned to a character's screen position (spec 244).
- The UI tokens and the Meadow palette in `ui-context.md` apply unchanged; in 3D the Meadow ramps become material colours and the light and shadow tints.

### Imported own-art batches B–D (2026-10-18)

The author's `kithmoor-art-B/C/D-2026-10-18.zip` files supplied 61 source assets. Splitting component sets produced 82 catalog models (18 B, 30 C, 34 D), all generated geometry/textures under the existing own-work art-kit credit. Source kits/scripts are isolated in `tools/art/batches/`; reports, reference credits and per-asset notes are in `tools/art/references/batch-b/`, `batch-c/`, `batch-d/`. No third-party binary was added. Optimised outputs are in `assets/models/<category>/`, with thumbnails in `assets/models/thumbs/`.

## Terrain assets adopted (2026-10-19)

Poly Haven Leafy Grass, Grass Path 3 and Grassy Cobblestone now supply CC0 diffuse and OpenGL normal maps. Originals, author names, download hashes and the licence record are retained in `assets/third-party/polyhaven-terrain/`; derived WebP maps in `assets/art/terrain/`. No paid pack. See [environment detail](environment-detail.md) for the research, implementation and next art steps.

## Audio sources verified on 2026-10-25

Audio is not model geometry, but shares the same licensing/provenance policy. These free CC0 pages supply the phase29 source files, with original licence evidence and hashes under `assets/third-party/audio/`. Edited playback copies belong under `assets/art/audio/`.

- [kenney-interface](https://kenney.nl/assets/interface-sounds) — Kenney, CC0 1.0.
- [day-overworld](https://opengameart.org/content/overworld-bgm) — IntelligentGene / Another Page Studio, CC0 1.0.
- [night-forest](https://opengameart.org/content/forest-ambience) — TinyWorlds, CC0 1.0.
- [river](https://opengameart.org/content/sea-and-river-wave-sounds) — RandomMind, CC0 1.0.
- [birds](https://opengameart.org/content/ambient-bird-sounds) — isaiah658, CC0 1.0.
- [crickets](https://opengameart.org/content/crickets-ambient-noise-loopable) — Wolfgang_, CC0 1.0.
- [crowd](https://opengameart.org/content/crowd-shoutingspeaking-ambience) — StarNinjas, CC0 1.0.
