# 3D Art Sources (free only)

For a possible 3D (or 2.5D) version of Kithmoor: free models, textures, tools, techniques, and how to get the vibrant, sunlit, miniature look of the references in `references/look/`. Nothing here costs money. Collected 2026-10-17. The 2D list is `art-sources-2d.md`.

Not scheduled: the game is 2D for now. The 2D-or-3D decision is due before spec 207 (phase 14); see the progress tracker. The simulation, minds and UI overlay don't change either way; only the renderer and the art do.

**Licences:** CC0 = free for anything. "Own licence" = read it (usually free in games, no reselling the raw files). Sketchfab and Poly Pizza vary per model. Free-for-non-commercial is out.

---

## Part 1 — The look, broken down

What makes the reference scenes look so good, and how to get each piece. Most of it is lighting and post-processing, not expensive models.

| Ingredient | In the references | How (web, Three.js) |
|---|---|---|
| **Camera** | high isometric-ish angle, slight perspective, close enough to read characters | perspective camera with a narrow field of view (about 20–30°) from high up, or orthographic for a true diorama; fixed angle, follows the player |
| **Tilt-shift** | top and bottom of the frame blurred, so the village looks like a miniature | the `TiltShift2` effect in pmndrs `postprocessing`; keep the band wide and the blur gentle, with a setting to turn it down |
| **Dense, varied grass** | thousands of blades, lighter and yellower patches, darker roots | instanced grass blades or alpha cards with a wind shader; tint by world position (noise) between 3–4 Meadow greens; darken the root to fake ambient occlusion |
| **Flower specks** | poppy red, cornflower blue, daisy white, in clumps | a second instanced layer of tiny flower cards, scattered by a noise mask so they group in patches |
| **Soft sun, cool shadows** | warm key light, long soft shadows that are blue-green, not black | one directional light (warm `#fff1c9`), a sky-blue hemisphere fill (`#bfe3f5`), soft shadow maps; shadows tinted by the fill, never pure black |
| **Ambient occlusion** | contact darkening where props meet the grass | N8AO (fast screen-space AO) |
| **Bloom and glow** | sunlit edges and highlights gently glow | `Bloom` with a high threshold and low intensity |
| **Colour grade** | saturated, warm, slightly lifted shadows | a final colour-correction pass: a small saturation and warmth boost, lift the blacks a touch |
| **Stylised shading** | soft, painterly, not plastic | `MeshToonMaterial` with a 3–4 step gradient, or a lambert material with a ramp texture; no shiny PBR on organic things |
| **Grouped props** | fences, crates, hay and flower boxes in clusters | place props in groups around anchors; don't spread them evenly (even spacing looks artificial) |
| **Life** | goats, chickens, butterflies, falling leaves | small animated critters and particle sprites; cheap and makes the scene feel alive |
| **Dark accents** | dark wooden fences and posts against bright grass | use the darkest wood ramp for fences; contrast is what makes the greens pop |

How Tiny Delivery's environment was made (in Unity, but the ideas carry over): terrain with painted paths, dense instanced grass with world-position colour variation and fake root shading, flowers in single-colour patches with yellow grass patches for contrast, rocks sunk into the grass, bushes grouped behind rocks, butterflies and leaves as particles, and tilt-shift on the camera. Source: [Building the environment in Tiny Delivery (DTF, Russian)](https://dtf.ru/indie/4982575-sozdanie-okruzheniya-v-tiny-delivery-s-pomoshchyu-unity).

**The GPU budget matters more for us than for most games:** the local villager model may share the player's GPU. Keep grass instanced, keep shadow maps small, make tilt-shift, AO and bloom switchable in settings, and measure frame time with the model running (phase 28).

---

## Part 2 — Engines and libraries (all free)

- **Three.js** — the standard web 3D library; light and flexible. Recommended if we go 3D, because the rest of the game is already plain TypeScript.
- **pmndrs postprocessing** — tilt-shift, depth of field, bloom, N8AO, colour grading, merged into few passes. Docs (React wrapper, same effects): [TiltShift](https://react-postprocessing.docs.pmnd.rs/effects/tilt-shift), [N8AO](https://react-postprocessing.docs.pmnd.rs/effects/n8ao).
- **Babylon.js** — a fuller web engine (physics, navmesh, inspector built in); heavier.
- **Three.js tutorials and examples:**
  - [How to make the fluffiest grass with Three.js (Codrops)](https://tympanus.net/codrops/?p=83092) — alpha cards, base-to-tip colour blend, wind from sine plus scrolling noise
  - [Simple instanced grass example (Three.js forum)](https://discourse.threejs.org/t/simple-instanced-grass-example/26694) — minimal instanced grass with a wind shader
  - [Meadow FPS prototype](https://learnwithhasan.com/prototypes/meadow-fps/) — instanced grass plus daisies and poppies, as a finished reference
  - [Creating stylized water effects (Codrops)](https://tympanus.net/codrops/?p=88608) — cartoon water
  - [Creating toon water for the web, part 1](https://code.tutsplus.com/creating-toon-water-for-the-web-part-1--cms-30447t) and [part 2](https://code.tutsplus.com/creating-toon-water-for-the-web-part-2--cms-30485t) — waves, foam lines from the depth buffer; includes a Three.js version
  - [Tilt-shift on a 3D scene (Three.js forum)](https://discourse.threejs.org/t/how-to-have-a-tilt-shift-effect-on-a-3d-scene/40606)

---

## Part 3 — Free models

### Nature (grass, flowers, trees, rocks)
- [Quaternius Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) — trees, plants, flowers, rocks, grass, bushes; free Standard version, glTF ([itch.io](https://quaternius.itch.io/stylized-nature-megakit), [OpenGameArt](https://opengameart.org/content/stylized-nature-megakit))
- [Quaternius Textured LowPoly Trees](https://quaternius.itch.io/textured-lowpoly-trees) — 45 trees, CC0
- [KayKit Forest Nature Pack](https://kaylousberg.itch.io/kaykit-forest) — trees, rocks, bushes; free tier, glTF; no reselling raw files
- [Kenney Nature Kit](https://opengameart.org/content/nature-kit) — 330+ trees, rocks, plants, terrain bits; CC0
- [Nature landscape blocks](https://opengameart.org/content/nature-landscape-blocks-asset-forge-game-engine-optimized) — check licence

### Village and props
- [Kenney Fantasy Town Kit](https://opengameart.org/content/fantasy-town-kit) — 160+ modular medieval town pieces, glTF; CC0
- [Kenney Survival Kit](https://kenney-assets.itch.io/survival-kit) — 70+ props (crates, tools, campfire), glTF; CC0
- Kenney 3D kits in general — CC0, one consistent style, easy to mix
- KayKit kits (dungeon, medieval, furniture) — free tiers, low-poly, matching style

### Villagers (rigged and animated)
- KayKit Character Pack: Adventurers — 5 rigged, animated characters, glTF, free; plus [KayKit Character Animations](https://opengameart.org/content/kaykit-character-animations) (idle, walk, run, cheer, wave…) for all KayKit characters
- Quaternius Ultimate Animated Character Pack — 50+ rigged characters; now under the Quaternius Asset Licence (free in games, no reselling); check the current licence
- 100 Avatars (R1 and R2) — 160+ rigged humanoids, CC0, glTF, Mixamo-compatible
- Mixamo — free character animations from Adobe; read Adobe's current terms before shipping
- An overview: [Best free rigged 3D character models](https://app.cinevva.com/game-assets/free-3d-character-models)

### Textures, skies, lighting
- [Poly Haven](https://polyhaven.com/corporate) — CC0 HDRIs, textures and models; an HDRI gives soft sky light and nice reflections on water and metal
- ambientCG — CC0 PBR materials (listed as CC0 in guides; check the site)

### Large catalogues (check every model's licence)
- Sketchfab — filter by "downloadable" and CC0 or CC BY
- Poly Pizza — mixed licences
- Overviews: [Best free 3D model sites](https://app.cinevva.com/guides/free-3d-model-sites), [Sketchfab vs Poly Haven vs Kenney](https://app.cinevva.com/guides/sketchfab-polyhaven-kenney), [Free 3D tree models](https://app.cinevva.com/game-assets/free-3d-tree-models), [Free medieval 3D models](https://app.cinevva.com/game-assets/free-medieval-3d-models)

---

## Part 4 — Making our own in Blender (free)

The free kits are low-poly and look like each other. To get our own look, recolour everything to the Meadow palette (`ui-context.md`), model the hero pieces ourselves (the chapel, the well, Mara's cottage, the relic), and let lighting and post-processing do the rest.

- **Blender** (free) — model, rig, paint, export glTF. A Blender MCP lets Claude drive Blender (create objects, set materials, export) from a session; worth trying for blocking out buildings and props.
- **Stylised grass in Blender:**
  - [Grass in 10 minutes (Tawan Sunflower)](https://bazaar.blendernation.com/listing/grass-in-10-minutes-blender-tutorial/) — free Geometry Nodes tutorial
  - [How to create anime grass in Blender](https://www.blendernation.com/2024/10/29/186136/) — free anime-style setup
  - [Anime grass tutorial](https://trungduyng.substack.com/p/anime-grass-tutorial-blender)
  - [Stylized Grass Fields with Geometry Nodes (retroshaper)](https://retroshaper.itch.io/stylized-grass-fields-in-blender-with-geometry-nodes) — free project file
- **Ghibli-style rocks:** [Tutorial (80.lv)](https://cdn.80.lv/articles/tutorial-ghibli-style-procedural-rocks-in-blender/)
- **Toon water in Blender:** [Toon water shader tutorial (BlenderNation)](https://www.blendernation.com/2020/08/19/toon-water-shader-tutorial/)
- **Workflow tip from the Tiny Delivery breakdown:** collect references on a board first (PureRef is free), block out big shapes before details, and hide vegetation while shaping the ground.

---

## Part 5 — References and inspiration (look, don't copy)

- Our saved references: `references/look/` (Tiny Delivery screenshots) and `references/README.md`
- [Game UI Database](https://www.gameuidatabase.com/about.php) — for the in-world icons and HUD over a 3D scene
- Games to study for the sunlit, miniature, cosy 3D look: Tiny Delivery, Tiny Glade, A Short Hike, Botany Manor, Fae Farm, Dorfromantik, Townscaper, Lil Gator Game, Ooblets
- Studio Ghibli backgrounds, for colour: saturated greens, warm light, blue shadows, white cumulus skies

---

## Part 6 — What carries over from the 2D plan

- The simulation, minds, brain, mystery, harness, worker bridge, saves and UI overlay: unchanged.
- Content stays renderer-neutral if villagers and objects name a `look` instead of a sprite (proposed change to specs 238 and 252), and the village layout (zones, anchors, object spots) lives as data both renderers match (specs 222–225).
- Speech and thinking bubbles and name labels as UI-overlay elements pinned to a character's screen position work in both (spec 244).
- The UI tokens and the Meadow palette in `ui-context.md` apply to both; in 3D the Meadow ramps become material colours and the light and shadow tints.
