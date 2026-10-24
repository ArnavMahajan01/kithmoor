# UI Context

## Art Direction

A sunlit 3D miniature village, low-poly and stylised, seen from a fixed high camera (look references: `context/references/look/`, games like Tiny Delivery, Tiny Glade and A Short Hike). Warm, lived-in, readable at a glance. Rendered with Babylon.js (decided 2026-10-18; the 2D pixel-art plan was dropped). Starting models come from free CC0 packs (Kenney, Quaternius, KayKit; see `art-sources-3d.md`), kept unmodified in `assets/third-party/` and recoloured to the Meadow palette. Our own models replace them later without changing code.

- Units: 1 unit = 1 metre, Y up. Villagers are about 1.6 m tall.
- Models: glTF 2.0 (`.glb`), low-poly, flat or softly shaded colour (one palette texture where possible), optimised with glTF Transform.
- Characters: rigged, with at least `idle` and `walk` animations, and `talk`, `wave`, `pick-up`, `sit` where the pack has them.
- Shading: soft and painterly, not plastic: toon-ramp or lambert-style materials for organic things, no shiny PBR on grass, wood or cloth.

## Theme

Vibrant and sunlit, like a summer meadow (look references: `context/references/look/`). The world is bright and saturated; the UI overlay is deep night-blue enamel panels with lantern-gold trim and gems, and warm butter-parchment for the journal and dialogue. Colours are saturated in the mid-tones, highlights lean warm, shadows lean cool blue, and nothing is plain grey or pure black. There is no light/dark mode switch; the palette is fixed.

All UI colors are CSS custom properties in `src/ui/styles/tokens.css`. Components must use these tokens — no hardcoded hex values in component styles.

| Role               | CSS Variable           | Value                       |
| ------------------ | ---------------------- | --------------------------- |
| Overlay backdrop   | `--bg-backdrop`        | `rgba(10, 18, 32, 0.55)`    |
| Panel              | `--bg-panel`           | `#17233d` (night enamel)    |
| Panel raised       | `--bg-panel-raised`    | `#22325a`                   |
| Parchment          | `--bg-parchment`       | `#fbecc6` (butter paper)    |
| Parchment shade    | `--bg-parchment-shade` | `#f0d59a`                   |
| Panel border       | `--border-panel`       | `#3a5a8c` (blue steel)      |
| Parchment border   | `--border-parchment`   | `#b4692f` (warm leather)    |
| Gold trim          | `--trim-gold`          | `#f2b840`                   |
| Gold trim light    | `--trim-gold-light`    | `#ffe08a`                   |
| Gold trim dark     | `--trim-gold-dark`     | `#a8621f`                   |
| Glint              | `--glint`              | `#fffbe8`                   |
| Primary text       | `--text-primary`       | `#fff8ec`                   |
| Secondary text     | `--text-secondary`     | `#c6d6f2`                   |
| Muted text         | `--text-muted`         | `#8ea3c4`                   |
| Ink text           | `--text-ink`           | `#3a2418` (warm brown ink)  |
| Accent (player)    | `--accent-player`      | `#ffbf3c` (lantern gold)    |
| Accent (mind / AI) | `--accent-mind`        | `#a07bff` (amethyst violet) |
| Accent (sim)       | `--accent-sim`         | `#2ec4a0` (river teal)      |
| Clue verified      | `--state-verified`     | `#6fd34f` (meadow green)    |
| Rumor              | `--state-rumor`        | `#ffa23a`                   |
| Error / danger     | `--state-error`        | `#ff5a4e` (poppy red)       |

The violet `--accent-mind` marks anything the model produced (thoughts, Mind Inspector, thinking bubbles). Teal `--accent-sim` marks game-code facts. This matches the decision-loop diagram in `Game Plan.md`. The gold trim and glint are drawn into the frame art (Visual Style below); the tokens let CSS effects (focus rings, the shine sweep) match it.

### World palette ("Meadow")

The models and materials use one palette built from these ramps (each listed dark → light; dark ends lean blue, light ends lean yellow). Models from packs are recoloured to it.

| Ramp | Colours |
| --- | --- |
| Grass | `#24503a` `#2e6b3a` `#4e9a3c` `#7fc24a` `#c4e36a` |
| Dirt path | `#7a4e3a` `#9c6a45` `#d39a62` `#ecc489` |
| Wood | `#3e2a2a` `#5a3a26` `#8a5a34` `#b98552` |
| Stone | `#3b4a63` `#5d6f86` `#93a3b5` `#d2dbe2` |
| Water | `#1f5a73` `#2f8f9a` `#49b8b5` `#dff6ee` |
| Foliage dark | `#1c3a35` `#2a5a3a` `#3f7f3a` |
| Flowers | poppy `#ef4a3c`, cornflower `#4f83f0`, daisy `#fbf6ea`, buttercup `#ffd53d`, lavender `#b38cf0` |
| Light | sun `#fff1c9`, sky fill `#bfe3f5` |
| Shadow tint | `#2b4566` at about 35% (never grey or black) |

Rules taken from the references: dense grass with colour variation (lighter and yellower patches, darker at the roots), flowers scattered as small specks and grouped in patches rather than spread evenly, props grouped around rocks, fences and trees, and soft warm sunlight with cool blue shadows. Any outline uses the darkest step of the object's own ramp, not black.

## Typography

| Role                         | Font                 | CSS Variable     |
| ---------------------------- | -------------------- | ---------------- |
| Titles, labels, HUD numbers  | Fredoka (chosen in spec 262 from Fredoka, Baloo 2 and Nunito on 2026-10-22) | `--font-display` |
| Dialogue, journal, inspector | Atkinson Hyperlegible | `--font-reading` |
| Debug / call logs            | JetBrains Mono       | `--font-mono`    |

Long text uses the reading font, never the display font. Fonts are self-hosted in `assets/fonts/`, not loaded from a CDN, so desktop builds work offline.

Base sizes: reading text `16px`, labels `14px`, HUD numbers `18px`. Users can scale UI text in settings (90%–140%).

## Visual Style

The overlay must look like a finished game, not a styled web page, and sit well over a live 3D scene. Flat rectangles with a border and a radius are the **fallback** only (see Borders and Radius below); the real look comes from art:

- **Drawn frames, not boxes.** Panels, buttons, slots, tabs, chips, and the dialogue box use our own frame art: smooth enamel with a gold trim line, a soft glint, corner ornaments and a gem in an accent colour, drawn as SVG (or high-resolution PNG) so it stays sharp at any scale. CSS supplies the fill, inner shadow and radius; the art supplies the trim. Where a frame comes from, and its slice sizes, are recorded in `assets/art/ui/README.md`.
- **Two material families, matching the two panel variants:** `ink` (night-blue enamel with lantern-gold trim and a gem, over `--bg-panel`, slightly translucent over the scene) for HUD, inspector, menus, and `parchment` (butter-yellow paper with a leather edge) for dialogue and journal. Trim colours stay on the palette above.
- **Real icons, not labels.** Action bar, inventory, clue/rumour marks, mood, and weather use icons from one set: vector icons recoloured to the palette, or icons rendered from our own 3D models with a fixed light (spec 256). Text-only buttons are for settings and menus.
- **Depth and texture.** Inner shadow on panels, a bevel and a small press offset on buttons, paper grain on parchment, a soft drop shadow under floating panels so they read over a bright meadow.
- **Motion, short and smooth** (all off under reduced motion): panels slide and fade in over about 150 ms with an ease-out, buttons press down, new clues and toasts pop in with a small overshoot, the thinking dots pulse.
- **Any scale.** The UI scales smoothly with `--ui-scale` (about 0.85 to 1.5, from the window size and the text-scale setting); frames are vector, so nothing blurs.
- **No stock look.** No default browser controls, no system-looking buttons or scrollbars, no flat white "card" panels, no purple-gradient anything. Every control is skinned.

### Art pipeline

Starting models and any UI art from packs are kept unmodified in `assets/third-party/`; our recoloured, merged or optimised copies go in `assets/art/` with a note of what changed. Our own art can replace any of it without code changes, because code only references model keys, frame names and icon names.

- **Models:** Blender (free) for recolouring, merging, posing and making our own pieces; exported as `.glb`; optimised with glTF Transform; checked in the Babylon Sandbox. Free assets only (see `art-sources-3d.md`).
- **Frames and icons:** SVG drawn by us (or a free pack recoloured); item icons and portraits can be rendered from the models so the lighting is consistent across a set.

### Lighting and the look

- One warm directional sun (`#fff1c9`) and a sky-blue hemisphere fill (`#bfe3f5`); shadows soft and tinted cool (`#2b4566`), never black.
- A gentle colour grade (a little saturation and warmth, lifted blacks), bloom only on bright highlights, and a tilt-shift band (depth of field) for the miniature look. Ambient occlusion only on the High preset.
- Dense grass as thin-instanced blades with colour variation and wind, flowers in patches. Grass, shadows and post-processing are graphics settings (the GPU may be shared with the local model).

## Borders and Radius

Used for the fallback style (before the frame art is in, in tests, and in the debug panels) and for the shapes the frames follow. Corners are softly rounded.

| Context               | Style                                 |
| --------------------- | ------------------------------------- |
| Buttons, chips, slots | `1.5px` border, `8px` radius          |
| Panels                | `1.5px` border, `14px` radius         |
| Modals                | `2px` border, `16px` radius, backdrop |

## Game View

- Main view: the 3D village from a fixed high angle (about 50° down, narrow field of view), following the player with a small deadzone and smoothing; three zoom steps; no free rotation.
- Day/night: the sun's direction and colour, the fill light, the sky and the exposure follow the sim clock (dawn warm, noon neutral, dusk orange, night blue); windows and lit things glow at night.
- NPC name labels appear on hover or when within talk range.
- Dialogue talk range is 1.5 m, matching the existing interaction range (confirmed by the author, 2026-10-24).
- Bubbles, labels and activity icons are HTML elements pinned above each character's head (projected from 3D every frame), not part of the 3D scene, so they stay sharp and use the UI tokens.

### Bubbles

| Bubble   | Look                                          | When                                   |
| -------- | --------------------------------------------- | -------------------------------------- |
| Thinking | Small violet pill with three pulsing dots     | While the NPC's model call is pending  |
| Speech   | White rounded box, ink text, tail to speaker  | When an NPC `say` event is in range    |
| Thought  | Violet cloud, italic, only in inspector mode  | When the Mind Inspector is on          |
| Activity | Small icon (fish, sleep, hammer), beside any animation the model plays | While a long action runs |

Speech bubbles wrap at 28 characters per line, show at most 3 lines, and page through longer lines.

## Maps

How a village scene is built (spec 217), so the game can find every sim location in it. The sim has no coordinates: everything spatial comes from named nodes in the scene. Tooling and export steps are in the `gltf-scenes` skill; these rules win over it.

**Units and axes.** 1 unit = 1 metre. Y up in the game and in glTF (Z up in Blender; the exporter converts). The village sits around the origin, with the Village Square at the origin. North is Blender's +Y (up in Blender's top view); the game's fixed camera looks north. The first village is about 80 × 60 metres.

**Ids in names.** A node name uses an id's name part, without its prefix: `well` for `loc:well`, `reliquary` for `obj:reliquary`. The game adds the prefix back and checks the id exists in `src/content` (`zone:well` → `loc:well`). Name parts are lowercase letters, digits, `_` and `-` (as `src/shared/ids.ts` requires), so names split cleanly on `:`.

**Nodes the game reads.** Everything else is scenery: shown, never read, free to rename.

| Name | What it is | Rules |
|---|---|---|
| `zone:<location>` | The area that counts as being at a location: an invisible box mesh standing on the ground, about 3 m tall, covering the location's area | Exactly one per location, every location has one. Zones don't overlap. An indoor location's zone covers its building's footprint and a doorstep strip (about 2.8 m) in front of its door, where its door and anchors stand |
| `spawn:player-start` | An empty where the player starts | Exactly one, inside `zone:square` |
| `anchor:<location>:<n>` | An empty where a villager stands while at a location, `n` from 1 | At least 4 per outdoor location, at least 2 per indoor one (on its doorstep, outside the building). Inside the location's zone, on walkable ground, at least 1.2 m apart. Optional custom property `facing`: compass degrees, 0 = north, 90 = east; without it the villager faces the zone's centre |
| `point:<object>` | An empty where a fixed object sits (one that never moves, such as the reliquary) | Only for objects that never move. The well is a location, not an object, so it has no point |
| `slot:<location>:<n>` | An empty where a movable object is shown while it is at a location | At least as many per location as objects that start there without a `point:`, plus 2 spare at outdoor locations. Inside the zone (an indoor location's slots are inside the building) |
| `door:<location>` | An empty just outside an indoor location's door, where people go in and out | Exactly one per indoor location (`indoors: true` in content), on walkable ground. `facing` points out of the door |
| `nav:<name>` | A mesh the navmesh is built from: ground, paths, bridges, floors | Visible or not; the ground and paths can be both scenery and `nav:` |
| `block:<name>` | An invisible box that cuts walkable ground out of the navmesh | Around every building, the well, fences, water, and anything else feet must not cross |

Names are unique. Blender adds `.001` to a duplicate name; the game treats a name with a `.NNN` ending as an error, not as a second node.

**Custom properties** (Blender's Object Properties › Custom Properties) export as glTF `extras` and reach the game in `node.metadata.gltf.extras`. Only `facing` is read so far; the game validates every read property with Zod.

**Collections in Blender.** `scenery` (everything seen), `zones` (`zone:`), `points` (`spawn:`, `anchor:`, `point:`, `slot:`, `door:`), `nav` (`nav:` and `block:`). A `nav:` mesh that is also scenery (the ground) lives in `nav`.

**Paths and layout.** A dirt path connects two locations only if the content has an edge between them (`starterLocationEdges` in `src/content/locations.ts`), so walking distances in the scene follow the same graph as the sim's travel times. Props are grouped around anchors and doors (fences, crates, flower beds), not spread evenly.

**Files.** Since spec 220d an area is a **layout file**, `assets/maps/<area>.layout.json` (`src/game/map/layout.ts`): the models placed in it (from the model library, `assets/models/catalog.json`) and its markers, which follow every rule above. A marker in a layout is written by kind and parts (`{"kind":"anchor","location":"well","index":1}`) and becomes the node `anchor:well:1` in the game. Models are made by our art scripts in Blender (`tools/art/`, `npm run art:build`) and placed with the map editor (`npm run editor`, from 220e). Before 220d an area was one `.glb` in `assets/maps/` (`village.glb` first), with its Blender source (`village.blend`) beside it. Built and checked with `npm run map:build` (the Blender script `tools/maps/build_village.py`, then glTF Transform as the `gltf-scenes` skill says, so the named nodes survive); `npm run map:check` checks a scene against these rules.

## Overlay Layout

- **HUD (top):** clock + day on the left, current location name in the center, notification toasts on the right.
- **Action bar (bottom center):** interact, talk, give, inventory, journal.
- **Mind Inspector (right side panel, toggleable):** selected NPC's thought, intent, goals, top memories, opinion of the player.
- **Dialogue (bottom, full width):** parchment box, NPC portrait/name on the left, history above, input below, quick replies as chips.
- **Journal (center modal):** parchment book with tabs: Clues, Rumors, People, Places, Notes, Accuse.
- **Menus (center modal):** title, pause, settings, save/load.

When any text input has focus, game keyboard input is suspended.

## Component Library

No third-party component kit. Small Preact components in `src/ui/components/` (Panel, Button, Modal, Tabs, Tooltip, Toast, TextInput, Chip, Slot, plus Icon), skinned with the frame art above. Build new UI from these primitives, and look at the result in the UI preview page (`ui-preview.html`) before building the next screen on it.

## Icons

One icon style (recorded in `assets/art/ui/README.md`): vector icons recoloured to the palette, or rendered from our own models. Sizes: `16px` inline, `24px` action bar, `40px` inventory slots, all scaled by `--ui-scale`.

## Accessibility

- All overlay controls are reachable by keyboard.
- Text scale setting, reduced-motion setting (disables bubble pulse, camera smoothing and lighting transitions), and colorblind-safe clue/rumor states (icon + color, never color alone).
- Graphics settings (render scale, shadows, grass, post-processing) so the game runs on modest GPUs and beside the local model; the tilt-shift blur can be turned off for players it bothers.

## Implemented map view (226–228)

- Camera: fixed north and 50 degree pitch, narrow perspective, 1.5 m deadzone, eased follow. Wheel or + / - selects 26 / 40 / 60 m, limited by the village footprint. It follows the visible player actor when available, otherwise player-start (229). Text entry keeps its keys. Tilt-shift focus and lens length follow zoom.
- Low omits the extra wind-grass mesh. Medium draws up to 10,800 curved grass clumps and High up to 18,000, with no grass shadows. Authored scatter still uses 25/60/100 percent cover. Ground paint, paths and navigation keep meadow grass out of plazas, buildings and water.
- Water has lit scrolling ripples and a light bank rim. Plants have gentle shader bends with separate materials, so buildings sharing wood or foliage names stay rigid.
- Dawn is warm, noon neutral, dusk orange and night blue with emissive authored windows/lanterns. Two lights remain. The worker minute owns the real game time, and static shadow maps redraw as the sun moves.
- The live OS reduced-motion preference or `?motion=reduced` removes camera/light easing and stops water and wind animation. The local showcase at `/tools/map-showcase/` has time controls for judging the look and capturing videos. It is a renderer preview with no actors.


## Implemented player controls (229–236)

- WASD/arrows move in camera axes at 2.5 m/s with even diagonals and smooth facing. The character blends idle/walk over about 0.2 seconds and stays on walkable ground. The following camera reads its live position.
- E/Space emits one intent per press for the nearest facing registered target within 1.5 m. A small gold marker shows that exact target, with no tooltip or action UI. Reduced motion removes the bob.
- Text fields and browser shortcuts retain their keys. Blur/focus/visibility changes and the UI suspension hook clear held movement and queued interaction. Future gamepad/touch sources use `InputState`; no touch controls are visible yet.

## Implemented villagers (237–251)

- Each villager has their own model at human metre scale. Mara and Elda use Meadow-palette Kenney Mini Characters, while Tom uses the reference-based human workwear model; they walk round buildings where the sim sends them, arriving when it says, at their own anchor, and fade out at the door of an indoor place. A visible villager finishes their displayed speech before fading indoors; speech never brings an already hidden villager back outside.
- Standing clips: `talk` (`interact-right`) while a speech bubble is up, `sit` for resting or drinking, else `idle`; the models have no fishing or sleeping clip. Pausing freezes walks and clips mid-step.
- Bubbles are HTML pinned 1.85 m above the feet, full size at 40 m and 0.75–1.1 times otherwise: a violet thinking pill with three pulsing dots (still under reduced motion), and white speech bubbles with ink text and a tail for `said` events within 15 m of the player, 28 characters a line, 3 lines a page, 5–12 seconds a page (3 s plus a second per 10 characters). A conversation's bubbles alternate in order. Each villager shows one speech page at a time across all queues; a covered line waits without using its reading time.
- Activity icons are our own SVGs (sleep Z, fish, drink, bread, candle, hammer) in lantern gold on a night-blue disc, beside the head while the villager stands, hidden during speech.
- Name labels sit under the feet at 14 px at every zoom step, shown on hover, within the 1.5 m talk range, or for the interaction target. Colours use the token names with fallbacks until `tokens.css` (261).

## Terrain detail direction (2026-10-19)

The author requested more detailed environment surfaces. Ground now combines Meadow vertex colours with locally bundled CC0 photographic grass, dirt and stone albedo/normal detail. Grass keeps most of its green palette. Surfaces remain matte. Low keeps flat colour, Medium uses 2K maps and High uses 4K. Rounded road grit and bank stones add relief, river shores vary slightly inward, and water uses moving normals, shallow colour and broken foam. A decorative hill ring sits beyond playable bounds. Existing authored models retain their style. This refines the environment without changing the high camera or simulation. Sources and measurements: [environment-detail.md](environment-detail.md).

The editor now uses these same terrain/grass/water effects, replacing its simpler ground preview. Its graphics selector chooses the texture tier. Ground paint updates the texture blend immediately, with grass/stone regeneration after a 180 ms pause. Decorations do not block picking or change saved maps.

### Human character direction (2026-10-20)

The author requested natural human proportions and separate models for all four supplied medieval outfit references. The player now wears the brown cloak/jerkin design, and Tom wears the tan shirt and green trousers. The long-tunic traveler and light-haired vest villager are available for review without assigning them to other identities. Original 2K colour maps and 1K micro normals describe cloth, leather, skin and hair. These are first-pass game models, with further face, hair and garment deformation refinement remaining. Buildings retain the existing miniature style. Review with `npm run characters`; editable sources and provenance are in `assets/art/characters/reference-humans/README.md`.

## Implemented objects (252–257)

World objects use original low-poly Meadow-palette models at their fixed markers or numbered location slots. Visible open-container contents sit beside their container. Wet/dirty materials, warm lit emission, opening lids and removable broken details follow snapshot flags. Medium and High add local lights and small drip emitters; Low omits those costs. The first visible held item attaches at 65 percent scale to a mapped hand, with a 28 px icon above actors that lack one. Hover scene picking shows the object's name and a soft gold surface highlight. All fifteen starter items have static 128 px transparent PNG icons, generated from the same models. `npm run objects` provides a scripted rendering preview.

## Implemented UI foundation (258–272)

- **Mount and tokens.** The overlay mounts into `#ui` (`mountUi`), takes no clicks except on panels and controls, and reads every colour, radius, size and motion length from `src/ui/styles/tokens.css` (the colour table above is tested against it). Sizes are `calc(N * var(--u))`; `--ui-scale` is set from the window (1 at 1280 × 720) and the text-scale setting, clamped to 0.85–1.5.
- **Fonts.** Fredoka for titles, labels and HUD numbers, Atkinson Hyperlegible for reading, JetBrains Mono for debug text. Latin subsets, self-hosted in `assets/fonts/`.
- **Frames.** Style "enamel and gem", our own SVG (chosen 2026-10-22 over a thick "lantern rim" and a recoloured Kenney pack): ink panels with a bevelled gold band, a blue-steel line, four rivets, thin gold corner arcs and an accent-colour gem on top (gold for the player, violet for the model, teal for the sim); parchment with a stitched leather edge, a brass line and studs over a paper grain; buttons with a thin bevelled rim and a pressed variant; slots with gold corner brackets; tabs open at the bottom so the active one joins its panel; chips; a richer modal frame. Classes: `frame-ink`, `frame-parchment`, `frame-button`, `frame-button-pressed`, `frame-slot`, `frame-tab`, `frame-chip`, `frame-modal` (+ `frame-gem`). Without the art (`.ui-art` missing) they fall back to the plain border and radius above.
- **Icons.** 47 game-icons.net icons recoloured to the palette (gold with a dark outline on ink panels, dark brown on parchment); item icons from spec 256 are separate.
- **Components.** Panel (ink or parchment, optional gem, floating shadow), Button (primary, secondary, ghost; an 80 ms press, a glint sweep on hover, a gold focus ring), Modal (focus trap, `Esc`, focus returned, a stepped fade and 4 px rise over about 150 ms, game keys blocked while open), Tabs (arrow keys, Home/End, ARIA tab roles), Toast stack (top right, at most three, 4 s each, an icon and a coloured edge per kind), TextInput (sets `focusInText`, `Esc` returns focus to the game), Tooltip, Chip and Slot (a new item pops in). All motion is off under reduced motion (the setting or the OS preference).
- **Preview.** `npm run ui:preview` opens every component at scale 1 and 1.5, with the frame art on or off, and one composed screen (HUD clock and place, an action bar, the inventory panel with six slots, a held-open tooltip and a toast) over a screenshot of the village. `npm run ui:options` shows the three frame-style options.

## Implemented HUD (273–279)

- **Layout.** Top left: a floating ink panel with the clock (`Day 3 · 07:40` and a moon, dawn, sun or dusk icon from the sim's day boundaries) and, under it, the speed buttons 1×, 2×, 4×, the pause button and the model status dot. Top centre: the place name, fading in when the player crosses into another place. Bottom centre: the action bar, five icon buttons with their keys E, T, G, I, J. Top right: the toast stack. On a window under 700 px wide the place name moves below the clock group.
- **Model status dot.** A round 28 px indicator: green with a check (ready), amber with a clock (busy), red with an alert (down), grey with an info mark (checking) or the mind icon (offline). The state is an icon as well as a colour, and the dot has a spoken label. Hover or focus shows the words and the queue ("qwen2.5:1.5b is busy. 4 waiting, 1 running, calls take about 12 s.").
- **Stubs.** The action bar and the pause menu's Save, Load, Settings and Quit to Title show a "not available yet" toast; they open nothing and send nothing. Keys are ignored while a text field has focus, a modifier is held or a modal is open.


## Dialogue behavior (286–297)

Talk uses the existing 1.5 m facing selection and opens after sim confirmation. The parchment panel has a portrait placeholder, live turn history, 280-character input/counter, Send, Give and Goodbye. Thinking dots and provisional spoken text share the history; only final validated speech commits. Suggested replies are keyboard-accessible chips. Movement is suspended while the panel is visible; Escape ends even from the input. Reduced motion disables the dots.

An NPC's final line remains for three seconds. An unresolved item offer keeps the panel open until Accept or Decline, including when the NPC wishes to end. Goodbye dismisses both. Gift selection rechecks the nearby target. The collapsed overheard log retains 20 NPC lines and links known rumors to an unverified-rumor detail panel. J opens that minimal list pending phase 24. Approved 2026-10-24.

## Mind Inspector (298–305)

M toggles a right-side ink panel with a violet name/role header. Click a visible villager or use the keyboard selector. Now, Goals, Memories and People tabs show current thought/intent/plan, pinned goals and needs, up to eight actual prompt memories, and relationship phrases. Debug exists only in development. Thought clouds appear on visible NPC thought events only while inspecting and last six real seconds. Access defaults to always, with off and reserved item modes locked. Phase 26 supplies the persisted controls.

## Journal and ending (306–314)

J opens a six-tab parchment book. Verified clues and unverified/disproved rumors have explicit icons and words, sources and dates. Met-people and visited-place cards reveal player-known information. Notes are private, up to 50 of 500 characters. New clue/rumor toasts and a J star mark unread entries. Accuse selects a villager and supporting clues, then uses a confirmation screen that preserves the case on cancel. A final result opens a full-screen parchment ending with the code summary, stats, New Game and Title. Suspected remains open.
