# 2D Art Sources (free only)

**Archive (2026-10-18):** the game is now 3D with Babylon.js, so the pixel-art world and the pixel UI frames below are no longer the plan. The main list is `art-sources-3d.md`. This file is kept because some of it still applies to the HTML overlay over the 3D scene: the vector icon sets, the fonts, the palette tools, and Part 6 (rendering icons from 3D models).

A browsing list for the 2D version (spec 262b and the pixel-art world): free UI packs, icons, fonts, palettes, tools, references, and how to make our own. The 3D list is `art-sources-3d.md`; the look we aim for is in `references/look/` and `ui-context.md` → Theme. Nothing here costs money. Collected 2026-10-17.

**Read before using anything:**
- **CC0** = use freely, even commercially, no credit needed. Safest.
- **CC BY** = free and commercial, but the creator must be credited (we keep a credits list).
- **"Free" with no licence named** = read the page or the licence file in the download first.
- **Free for non-commercial only** = don't use; we may sell the game (see "Avoid" at the end).
- itch.io's "CC0" filter shows what each creator declared; still open the page and check.
- Everything here is a *starting point*. The look we want is our own (see Part 1); packs are bases, references, and icon sources.

---

## Part 1 — Make our own look (recommended)

The UI needs surprisingly few drawn pieces: about 10 frames and ~40 icons. That is a weekend of pixel art, and it is the only way to get a look nobody has seen before. Packs below are good for studying how others build frames, and for icons.

### The pieces to draw (each tiny, at 1×)

| Piece | Size to draw | Notes |
|---|---|---|
| Ink panel frame | 24×24 (8px corners) | night-blue enamel, lantern-gold trim |
| Parchment panel frame | 24×24 | paper with a leather or wood edge |
| Modal frame | 32×32 | heavier gold trim, a gem at the top centre |
| Button (normal, hover, pressed, disabled) | 4 × 24×16 | bevel up; pressed = bevel down + 1px lower |
| Slot | 20×20 | inset, dark well, light lip at the bottom edge |
| Tab (active, inactive) | 2 × 24×16 | active joins the panel below |
| Chip | 16×12 | for quick replies and tags |
| Tooltip | 16×16 | small ink frame, no gem |
| Dialogue box | 32×32 | parchment, with a portrait notch on the left |
| Toast | 24×16 | ink, with a coloured gem for its kind |

### How to make it vibrant, with "reflections", not flat

These are the pixel-art tricks that make a UI look rich:

1. **Hue-shift every colour ramp.** Highlights lean warm (towards yellow), shadows lean cool (towards blue or purple), instead of just lighter and darker. This alone makes it look vibrant instead of muddy.
2. **One light, top-left.** Every frame gets a bright 1px rim on its top and left edges and a dark 1px rim on the bottom and right. Consistent light is what reads as "polished".
3. **Specular glints.** A single white or near-white pixel (or a 2–3px streak) on the gold trim and on every gem. That's the "reflection" — it's one pixel, placed carefully.
4. **Metal = high contrast, close together.** Gold trim uses 4–5 colours: deep brown, orange-gold, gold, pale yellow, white glint. Shiny things jump between dark and light quickly; matte things (parchment, wood) use soft, close steps.
5. **Gems as colour accents** that match our meaning colours: amethyst (`--accent-mind` violet) for anything the model produced, a teal stone (`--accent-sim`) for game facts, an amber stone (`--accent-player`) for the player. A gem = 3 shades + 1 glint pixel.
6. **Outlines in a dark hue, never pure black.** Use a deep purple or deep brown outline; black looks flat.
7. **Ambient shadow in inner corners** (one darker pixel where two edges meet), and a soft 1–2px drop shadow under floating panels.
8. **Texture with restraint.** Parchment gets a few scattered lighter and darker pixels (grain); wood gets 2–3 horizontal grain lines. No noise everywhere.
9. **Animated shine.** A diagonal light streak that sweeps across the gold trim when a panel opens or a clue is added (a CSS mask animation over the frame; off under reduced motion). This is the moving "reflection" that makes it feel premium.
10. **Glow only where something is alive.** The thinking dots, a new clue, the selected slot: a soft pulse in the accent colour. Everything else stays still.

### Palette

Our palette is set in `ui-context.md`: the UI tokens (night-blue enamel, lantern gold, butter parchment, amethyst, teal, poppy red) and the **Meadow** world palette (saturated grass ramps that go yellow in the light and blue in the shade, warm dirt paths, poppy, cornflower, daisy and buttercup flower specks). It was made more vibrant after the look references in `references/look/`. Load it into the drawing tool first and draw only with it.

To compare or borrow ramps, vibrant palettes on [Lospec](https://lospec.com/palette-list/tag/cheerful):
- **Jehkoba32 / Jehkoba64**: vibrant, rainbow, smooth ramps; Jehkoba32 is aimed at SNES-style art.
- **WoodSpark** (Anubi): 16 saturated colours, good for wood and gold.
- **Homeyhoney**: 12 warm "cabin" colours, for parchment and wood.
- **Hiddenlibrary**: 14 warm autumn colours.
- **HoneyGB** (Anubi): cosy, very limited.
- Browse tags: [cheerful](https://lospec.com/palette-list/tag/cheerful), [wood](https://lospec.com/palette-list/tag/wood), [earthy](https://lospec.com/palette-list/tag/earthy), [brown](https://lospec.com/palette-list/tag/brown), [snes](https://lospec.com/palette-list/tag/snes), [moody](https://lospec.com/palette-list/tag/moody).

**Making it vibrant, not garish:** keep the mid-tones saturated and the darkest and lightest steps calmer; shift hue along every ramp (green ramps run blue-green → yellow-green); keep big areas (grass, panels) one family and spend the loud colours (poppy red, gold, gems) on small things the eye should land on.

### Free tools to draw with

| Tool | What for |
|---|---|
| Pixelorama | free, open source (MIT), the most-recommended Aseprite alternative |
| LibreSprite | free, open source, the closest to Aseprite's feature set |
| PixiEditor | open source; pixel art plus vector |
| Piskel | free, in the browser |
| PikoPixel | free, open source, Mac |
| GraphicsGale | free, Windows, good for animation |
| Krita | free painting app, for the parchment texture before reducing it to pixels |
| Blender | free; for item icons (see Part 6) |
| [9-slicer](https://leanrada.com/wares/9-slicer/) | mark a frame's corners, get the CSS `border-image` |
| [Pixel Art 9-Slicer 4-CSS](https://alanrobinsondev.itch.io/9slice-pixel-art-4css) | the same, made for pixel-art HTML game UIs, with a pixel-scale preview |

---

## Part 2 — Free UI kits (panels, buttons, frames)

Fantasy and cosy styles first. Use for parts, recolouring, or study.

### Kenney (all CC0)
- [UI Pack - Pixel Adventure](https://kenney.nl/assets/ui-pack-pixel-adventure) — pixel adventure panels and buttons
- [Pixel UI Pack (750 assets)](https://opengameart.org/content/pixel-ui-pack-750-assets) — panels, buttons, cursors, bars, checkmarks, scrollers; 9-slice PNGs
- [UI Pack](https://opengameart.org/content/ui-pack) — 430+ sprites, vectors, 2 fonts, 6 UI sounds (not pixel)
- [UI Pack: RPG Extension](https://opengameart.org/content/ui-pack-rpg-extension) — RPG panels and bars (not pixel)
- [Fantasy UI Borders](https://kenney-assets.itch.io/fantasy-ui-borders) — 130+ ornate borders and a vector source ([OpenGameArt copy](https://opengameart.org/content/fantasy-ui-borders))
- [Minimap Pack](https://kenney.nl/assets/minimap-pack)
- [Mobile Controls](https://kenney.nl/assets/mobile-controls)
- [1-Bit Pack](https://opengameart.org/content/1-bit-pack) — 1,000+ tiles, objects, items; also UI bits

### itch.io, fantasy and RPG
- [Fantasy RPG UI Pixel Pack](https://veyroa.itch.io/fantasy-minimal-pixel-art-gui) (Veyroa) — listed as free CC0, 16×16 grid, buttons, bars, sliders, icons; ice and crystal theme
- [Free Basic Pixel User Interface for Fantasy Game](https://free-game-assets.itch.io/free-basic-pixel-art-ui-for-rpg) (Free Game Assets) — 32×32, shop, equipment and crafting screens; check its licence
- [Complete UI Essential Pack](https://crusenho.itch.io/complete-ui-essential-pack) (Crusenho) — free file is the Flat theme; CC BY 4.0 (credit)
- [Wooden Pixel Art GUI 32x32](https://soulofkiran.itch.io/pixel-art-wooden-gui-v1) (Narik) — 70+ wood buttons with click animations; CC0
- [Tiny RPG - Mana Soul GUI](https://tiopalada.itch.io/tiny-rpg-mana-soul-gui) (tiopalada) — CC0
- [Tiny RPG - Dragon Regalia GUI](https://tiopalada.itch.io/tiny-rpg-dragon-regalia-gui) (tiopalada) — CC0, gold and red
- [Tiny RPG - Dark Dwellers GUI](https://tiopalada.itch.io/tiny-rpg-dark-dwellers-gui) (tiopalada) — CC0
- [Tiny RPG - Emoji Pack I](https://tiopalada.itch.io/tiny-rpg-emoji-pack-i) (tiopalada) — CC0, mood icons for villagers
- [RPG UI Set 1 - Diablo Style](https://foozlecc.itch.io/rpg-ui-set-1) (Foozle) — CC0
- [Critters - Pixel UI](https://foozlecc.itch.io/critters-pixel-ui) (Foozle) — CC0, cute style
- [Foozle All Assets Collection](https://foozlecc.itch.io/foozle-all-assets-collection) — CC0 bundle
- [2D Pixel Art GUI Asset Pack Elements](https://joytree-studios.itch.io/2d-pixel-art-gui-asset-pack-elements) (JoyTree Studios) — CC0
- [Pixel User Interface](https://henrysoftware.itch.io/pixel-interface) (Henry Software) — CC0
- [UI assets pack](https://dogobongocat.itch.io/ui-assets-pack-srt) (Dogobongocat) — CC0
- [UI assets pack 2](https://dogobongocat.itch.io/ui-assets-pack-2) (Dogobongocat) — CC0
- [UI inventory assets mini pack](https://dogobongocat.itch.io/ui-inventory-assets-mini-pack) (Dogobongocat) — CC0, inventory slots
- [Pixel Heart and Mana UI](https://hochupitsu.itch.io/heart-and-mana) (HochuPitsu) — CC0, bars
- [Portrait Frame Pack](https://screamingbrainstudios.itch.io/portrait-frame-pack) (Screaming Brain Studios) — CC0, for the dialogue portrait
- [Simple Interface Button Pack](https://screamingbrainstudios.itch.io/button-pack) (Screaming Brain Studios) — CC0
- [Simple Game Button Pack](https://screamingbrainstudios.itch.io/simple-game-button) (Screaming Brain Studios) — CC0
- [Basic Buttons Asset Pack](https://ordinary-bumblebee.itch.io/basic-buttons-asset-pack) (Ordinary Bumblebee) — CC0
- [Icons N Buttons](https://ivoryred.itch.io/icons-n-buttons) (IvoryRed) — CC0
- [Waste No Space GUI](https://flatus.itch.io/waste-no-space-gui) (Flatus) — CC0, compact pixel GUI
- [Generic Dark Pixel UI](https://flatus.itch.io/generic-dark-pixel-ui) (Flatus) — CC0, good base for the ink panels
- [Hexany's 1-bit UI Panels](https://hexany-ives.itch.io/hexanys-1-bit-ui-panels) (Hexany Ives) — CC0, recolour freely
- [UI Prototype Base](https://verzatiledev.itch.io/ui-prototype-base) (VerzatileDev) — CC0
- [tiny speech indicators (animated)](https://pigeonivy.itch.io/tiny-speech-indicators) (Pigeon Ivy) — CC0, for the thinking and speech bubbles
- [Farm, Puzzle & Animals graphics pack](https://comigo.itch.io/farm-puzzle-animals) (Cosmo Myzrail Gorynych) — CC0, cosy farm UI bits
- [Sky Farms Asset Pack](https://not-jam.itch.io/sky-farms-asset-pack) (Not Jam) — CC0, cosy

### itch.io, non-pixel (for mood and layout ideas, or painted parts)
- [Assets: UI Medieval Interface](https://wenrexa.itch.io/uimobile5) (Wenrexa) — CC0
- [Assets: Free GUI Casual Nature](https://wenrexa.itch.io/gui-nature) (Wenrexa) — CC0
- [Assets Free: UI Casual Interface Nature](https://wenrexa.itch.io/assets-ui-flowers) (Wenrexa) — CC0, flowers
- [Assets: UI RPG Game Interface (Lite)](https://wenrexa.itch.io/werdanta03) (Wenrexa) — CC0
- [Assets: UI RPG, MMO, RTS: WERDANTA #01](https://wenrexa.itch.io/uiwerdanta) (Wenrexa) — CC0
- [Assets: UI MMORPG Dark Templar](https://wenrexa.itch.io/uidarktemplar) (Wenrexa) — CC0, dark fantasy
- [Assets Free Interface UI Dark Miko](https://wenrexa.itch.io/darkmiko) (Wenrexa) — CC0
- [Assets FREE: UI Casual Game Interface](https://wenrexa.itch.io/uimobile-free) (Wenrexa) — CC0, bright casual
- [Assets UI Anime Novella Casual Interface](https://wenrexa.itch.io/uianime) (Wenrexa) — CC0
- [Assets: UI Anime RPG, Novella Kit](https://wenrexa.itch.io/ui-anime) (Wenrexa) — CC0
- [Assets: Free UI KIT #1](https://wenrexa.itch.io/ui-different01), [#3](https://wenrexa.itch.io/ui-different03), [#4](https://wenrexa.itch.io/ui-different02), [White #5](https://wenrexa.itch.io/uikit5) (Wenrexa) — CC0
- [Godot Fluid Glass UI](https://binbun3d.itch.io/fluid-glass-ui) (Binbun) — CC0; glassy reflections to study
- [Vector Icons & Ui](https://styloo.itch.io/vector) (styloo) — CC0

### OpenGameArt
- [Simple Pixel GUI (Programmer Art)](https://opengameart.org/content/simple-pixel-gui-programmer-art) — CC0, ridge frames, 9-patch ready
- [Golden UI](https://opengameart.org/content/golden-ui) — gold frames; check licence
- [Buttons and Frame](https://opengameart.org/content/buttons-and-frame) — check licence
- [Pixel UI kit](https://opengameart.org/content/pixel-ui-kit) — CC0, green and grey
- [Pixel UI/HUD Pack](https://opengameart.org/content/pixel-uihud-pack) — CC0
- [UI Buttons/Panels for Unity](https://opengameart.org/content/ui-buttonspanels-for-unity) — commercial use allowed, many colours
- [UI elements](https://opengameart.org/content/ui-elements) — CC BY 3.0 (credit), includes the source PSD
- [GUI buttons](https://opengameart.org/content/gui-buttons) — check licence
- [Pixel Parchment UI Kit](https://opengameart.org/content/pixel-parchment-ui-kit) — CC BY 4.0 (credit); parchment panels

### Free starter packs with a little UI
- [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) (pixel-boy) — CC0; huge, includes UI, icons, fonts, music
- [Mana Seed RPG Starter Pack](https://seliel-the-shaper.itch.io/rpg-starter-pack/devlog) (Seliel the Shaper) — free, own licence; very high-quality cosy farm style, worth studying
- [WENREXA PIXEL ASSETS (3,000+)](https://wenrexa.itch.io/pixelassets1) — CC0 bundle

---

## Part 3 — Free icons

### Items and RPG (for inventory, clues, actions)
- [496 pixel art icons for medieval/fantasy RPG](https://opengameart.org/node/39455) (7Soul1) — CC0 / public domain; one of the best free sets
- [Kyrise's Free 16x16 RPG Icon Pack](https://kyrise.itch.io/kyrises-free-16x16-rpg-icon-pack) — 350+ sprites; CC BY 4.0 (credit)
- [Free 16x16 Assorted RPG Icons](https://merchant-shade.itch.io/16x16-mixed-rpg-icons) (Shade) — potions, armour, books, chests; free commercial, no credit
- [Free 106 Basic RPG Icons](https://inuyashagodyokai.itch.io/free-106-basic-rpg-icons-16x16-pixel-art) — free commercial, no credit
- [RPG Pixel Art Icon Pack (33)](https://id01t.itch.io/rpg-pixel-art-icon-pack/devlog/1482981/-rpg-pixel-art-icon-pack-33-fantasy-icons-cc0-ready-for-your-game) (iD01t) — CC0
- [Medieval & Fantasy Pixel Art Items](https://newc-42.itch.io/medieval-fantasy-16-x-16-pixel-art-items) (Newc42) — CC0, 16×16
- [75+ Free RPG Item Icons](https://markgosbell.itch.io/75-free-rpg-item-icons-png-or-svg) (MarkGosbell) — CC0, PNG or SVG
- [Idylwild's Armory](https://idylwild.itch.io/idylwilds-armory), [Arsenal](https://idylwild.itch.io/idylwilds-arsenal), [Alchemical Codex](https://idylwild.itch.io/idylwilds-alchemical-codex) (Idylwild) — CC0
- [Fantasy Loot Drop Asset Pack](https://btl-games.itch.io/fantasy-loot-drop-asset-pack) (BTL games) — CC0
- [Coins & Gems & Chests & More](https://greatdocbrown.itch.io/coins-gems-etc) (greatdocbrown) — CC0; gems for the frames
- [Pixel Swords 16x16](https://disven.itch.io/pixel-swords-assets-16x16) (Disven) — CC0
- [PIXWEP - modular weapons](https://zintoki.itch.io/pixwep) (zintoki) — CC0
- [Hand drawn dungeon icon pack](https://limofeus.itch.io/handdrawniconpack) (Limofeus) — CC0
- [Pixel game 32x32 sprite pack](https://gianqui.itch.io/pixel-game-sprite-pack) (Gianqui) — CC0
- [Free High-res Potion Bottles](https://cadelegeberg.itch.io/free-potion-bottles-transparent-in-hand-painted-style) (Cadel Egeberg) — CC0, painted
- [FREE Easter Items Icon Pack](https://pixeltier.itch.io/pixeltiers-free-easter-rpg-icon-pack-pixel-art) (pixeltier) — 16×16, check licence

### Food and cosy items (Tom's fish, the tavern, the farm)
- [Free Pixel foods](https://ghostpixxells.itch.io/pixelfood) (ghostpixxells) — CC0
- [Pixel Mart](https://ghostpixxells.itch.io/pixel-mart) (ghostpixxells) — CC0, shop items
- [Free Pixel Food!](https://henrysoftware.itch.io/pixel-food) (Henry Software) — CC0
- [Free 16x16 Food (30+ items)](https://crumpaloo.itch.io/32-free-fruits-and-veggies-asset-pack) (Crumpaloo) — CC0

### Interface icons (actions, menus, journal tabs, map)
- [Game Icon Pack](https://nieobie.itch.io/free-icons) (Nieobie) — 800+ rounded icons, CC0
- [Pixel UI Icons](https://verzatiledev.itch.io/pixel-ui-icons) (VerzatileDev) — CC0
- [1-bit Pixel Icons](https://nikoichu.itch.io/pixel-icons) (Nikoichu) — CC0; recolour into our palette
- [Universal Icon Pack: 8 x 8](https://shmorgus.itch.io/micro-icon-pack) (SHMORGUS) — CC0, tiny
- [Tiny Cursors: 16x16](https://shmorgus.itch.io/tiny-cursors) (SHMORGUS) — CC0
- [Crunchycons](https://spoicat.itch.io/crunchycons), [Spoicons](https://spoicat.itch.io/spoicons), [Fontoicons](https://spoicat.itch.io/fontoicons) (SPOICAT) — CC0
- [Map Legend Icons 2](https://spoicat.itch.io/map-legend-icons-2) (SPOICAT) — CC0, for a village map
- [Tool UI Icons](https://chilly-durango.itch.io/tool-ui-icons) (chilly_durango) — CC0
- [Lucid Icons](https://leo-red.itch.io/lucid-icon-pack) (Leo Red) — CC0
- [Kenney Board Game Icons](https://kenney-assets.itch.io/board-game-icons) — 250+, CC0
- [Kenney Board Game Info](https://kenney-assets.itch.io/board-game-info) — 280+, CC0
- [game-icons.net](https://game-icons.net/about.html) — 4,000+ vector icons, CC BY 3.0 (credit), some CC0; flat silhouettes to trace into pixel icons

### Cursors and input prompts (later, for desktop and gamepad)
- [Kenney Input Prompts](https://kenney.nl/assets/input-prompts) — CC0
- [1000+ Input Prompts](https://meritite.itch.io/input-prompts) (Meritite Union) — CC0
- [Pixel Keyboard & Mouse Controller Pack](https://deadrevolver.itch.io/pixel-keyboard-mouse-controller-pack) (Dead Revolver) — CC0
- [Theme-able Pixel Keyboard, Mouse, and Controller Assets](https://retrograde-dev.itch.io/retrograde-input-16) (Retrograde) — CC0
- [Gamepad UI / Controller Prompts Pack](https://greatdocbrown.itch.io/gamepad-ui) (greatdocbrown) — CC0
- [PromptFont](https://shinmera.itch.io/promptfont) (Shinmera) — CC0, prompts as a font
- [Mr. Breakfast's Free Prompts](https://mrbreakfastsdelight.itch.io/mr-breakfasts-free-prompts) — CC0
- [Assets: Magic Cursors Pack 4](https://wenrexa.itch.io/cursors4), [Magic Crystal Cursors Pack 6](https://wenrexa.itch.io/cursors6) (Wenrexa) — CC0, fantasy cursors
- [154 Mouse Cursors](https://kaboff.itch.io/mouse-cursors-pack) (KabGames) — CC0

---

## Part 4 — Free fonts

The project already plans Pixelify Sans (labels), Atkinson Hyperlegible (reading text), and JetBrains Mono (debug), all OFL. These are alternatives or additions for titles and labels; check each licence before use.

- **Google Fonts (OFL):** Pixelify Sans, Silkscreen, Press Start 2P, VT323
- [monogram](https://datagoblin.itch.io/monogram) (datagoblin) — CC0, very readable
- m5x7, m3x6 (Daniel Linssen) — listed as CC0 in a guide; verify on the author's page
- [Abaddon 7x12](https://caffinate.itch.io/abaddon), [Quaver 5x6](https://caffinate.itch.io/quaver), [Fibberish 7x9](https://caffinate.itch.io/fibberish) (Caffinate) — CC0
- [Olde Tome](https://ladyliefy.itch.io/olde-tome) (Lady Liefy) — CC0, storybook feel, great for the journal title
- [Lief](https://ladyliefy.itch.io/lief) (Lady Liefy) — CC0
- [Pixel Art Wooden Font v1](https://soulofkiran.itch.io/pixel-art-wooden-font-v1) (Narik) — CC0, carved-wood title font
- [DungeonFont](https://vrtxrry.itch.io/dungeonfont) (vrtxrry) — CC0
- [Pixel Font Pack](https://deadrevolver.itch.io/pixel-font-pack) (Dead Revolver) — CC0
- [Tiny RPG - Font Kit II](https://tiopalada.itch.io/tiny-rpg-font-kit-ii) (tiopalada) — CC0
- [Pixuf](https://erytau.itch.io/pixuf) (Erytau) — CC0, tiny
- [Pixel AE](https://essssam.itch.io/pixel-ae) (Essssam) — CC0
- [SG Font Collection](https://spicygame.itch.io/fonts) (SpicyGame) — CC0
- [Spofonts](https://spoicat.itch.io/spofonts), [Minlie](https://spoicat.itch.io/minlie), [Cottonie](https://spoicat.itch.io/cottonie), [Keemuio](https://spoicat.itch.io/keemuio), [Lernfos](https://spoicat.itch.io/lernfos) (SPOICAT) — CC0
- [First Time Writing!](https://ggbot.itch.io/first-time-writing-font) (GGBotNet) — CC0, handwritten; good for the player's journal notes
- [Rainbow 2000](https://ggbot.itch.io/rainbow-2000-font) (GGBotNet) — CC0

---

## Part 5 — Sound for the UI (phase 29)

- [Free Natural UI SFX Pack](https://cicifyre.itch.io/free-natural-sfx-pack) (Cici Fyre) — CC0; wood, paper and stone clicks
- Kenney [UI Pack](https://opengameart.org/content/ui-pack) includes 6 UI sounds (CC0)
- [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) includes sound effects (CC0)

---

## Part 6 — Blender: 3D models as icon and prop sources

Model (or download) an object, render it tiny with no anti-aliasing under one fixed light, reduce it to the palette, then touch it up by hand. Every icon then shares the same lighting, which looks polished. Good for: the relic, lantern, chapel key, fishing rod, bread, candles.

**How-tos:**
- [Making sprite art with 3D models](https://mail.subsetgames.com/forum/viewtopic.php?p=122975) — the exact approach: render small, no anti-aliasing, then clean up
- [Easy Sprite Art in Blender](https://gamefromscratch.com/easy-sprite-art-in-blender-tutorial/) and [Creating a game sprite: rendering](https://gamefromscratch.com/creating-a-game-sprite-rendering/) (GameFromScratch) — orthographic camera, vertex painting
- [2D pixel art from 3D models (Blender)](https://opengameart.org/node/44067) — older, but the steps still apply
- Plan for hand cleanup: a render gets you 80% of the way; the last 20% (outline, glint pixel, palette) is by hand.

**Free 3D models to start from** (check each model's licence):
- Kenney 3D packs — CC0, consistent style
- Quaternius — CC0, stylised low-poly
- KayKit (Kay Lousberg) — CC0, low-poly kits
- Poly Haven — CC0, realistic models, textures and HDRIs (an HDRI gives nice reflections on metal and gems)
- Sketchfab — huge, but licences vary per model; filter by downloadable and CC0 or CC BY
- Poly Pizza — mixed licences, check each
- An overview: [Best free 3D model sites for games](https://app.cinevva.com/guides/free-3d-model-sites)

---

## Part 7 — References and inspiration (look, don't copy)

- [Game UI Database](https://www.gameuidatabase.com/about.php) — 55,000+ screenshots from 1,300+ games; filter by screen type, HUD element, texture, and colour; has a colour and font inspector. Search for inventory, journal, dialogue, crafting screens in cosy and RPG games.
- itch.io collections to scroll: [UI (pixel)](https://itch.io/c/3375860/uipixel), [Pixel Icon](https://itch.io/c/7610893/pixel-icon), [pixel fonts](https://itch.io/c/2943408/pixel-fonts), [pixel fonts 2](https://itch.io/c/4624846/pixel-fonts)
- itch.io browse pages: [free pixel UI](https://itch.io/game-assets/free/tag-2d/tag-user-interface), [colourful pixel art](https://itch.io/game-assets/tag-colorful/tag-pixel-art), [free inventory pixel art](https://itch.io/game-assets/free/tag-inventory/tag-pixel-art), [free RPG GUI](https://itch.io/game-assets/free/genre-rpg/tag-gui), [ui-kit](https://itch.io/game-assets/tag-ui-kit), [CC0 icons](https://itch.io/game-assets/assets-cc0/tag-icons), [CC0 16×16](https://itch.io/game-assets/assets-cc0/tag-16x16), [CC0 pixel art](https://itch.io/game-assets/tag-cc0/tag-pixel-art?page=2), [free icons](https://itch.io/game-assets/free/tag-icons)
- Games worth studying for cosy pixel UI: Stardew Valley, Eastward, Sea of Stars, Moonlighter, Unpacking, Spiritfarer, Chained Echoes, CrossCode, Hyper Light Drifter, Octopath Traveler (HD-2D menus), Coral Island, Wylde Flowers, Fields of Mistria.

---

## Avoid (free but not usable in a game we might sell)

- [Sprout Lands - UI Pack](https://cupnooble.itch.io/sprout-lands-ui-pack) (Cup Nooble) — the free basic version is **non-commercial only** (the commercial one is paid). Lovely to study, not to ship.
- Anything whose page says "personal use only" or "non-commercial".
- Screenshots from the Game UI Database or other games: reference only, never assets.
