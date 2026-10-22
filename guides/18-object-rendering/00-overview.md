Covers: 252–257
Last updated: 2026-10-21

# Objects on screen

Object rendering starts with data. Each [starter object](../../src/content/objects.ts) names an `item-*` model. Its optional `looks` describes reversible changes for lit, wet, dirty, open and broken properties. [ObjectLooksSchema](../../src/sim/object-look.ts) validates colours, light limits and named child transforms; [ObjectSchema](../../src/sim/objects.ts) accepts that metadata without using it in simulation rules. Model keys remain optional for older saves and test objects.

A lantern's `lit` look specifies warm gold emission and a short-range light. Wet surfaces darken and become glossier, dirty surfaces use a brown tint, and named children allow a lid to open or a piece to disappear when broken. All fifteen starter objects have a model mapping. The sim still decides properties and placement; rendering only reads them.

## Placement and shared models

[objectPlacements](../../src/game/objects/object-placement.ts#objectPlacements) resolves fixed points first, then assigns movable objects to numbered slots in sorted object-id order. Children of visible open containers sit beside their parent. Missing slots, missing parents and cyclic container chains produce no mesh. Hidden, closed-container and held objects are already excluded by the bridge's visibility rules.

[createObjects](../../src/game/objects/objects.ts#createObjects) reconciles snapshots. Removed objects release their interaction targets, shadows and effects. Unchanged properties reuse their mesh. A changed property replaces the representation with an instance of the corresponding template. The model pool keeps one private material set per model/look/property combination, so two identical lanterns share geometry and materials, while a wet lantern cannot recolour a dry one. Templates and their copies are disposed when the world exits. Fifteen original metre-scale GLBs live in `assets/art/objects/`, with the reproducible Blender source in `tools/art/build-objects.py`: bevelled, multi-colour models with `body`, `breakable` and (for the reliquary, basket and book) `lid` meshes, drawn 1.15 to 1.8 times larger than life (`DISPLAY_SCALE`) so they read beside a villager from the game camera.

## Reversible property effects

[applyPropertyLooks](../../src/game/objects/property-visuals.ts#applyPropertyLooks) works only on template material copies. Wet applies its tint and roughness, dirty multiplies another tint, and lit adds emission. Open rotates the named lid about its authored hinge. Broken hides the named detail. Reverting a flag returns to the original template, including its original quaternion, materials and child visibility.

[createObjectEffects](../../src/game/objects/property-visuals.ts#createObjectEffects) adds a short-range point light for a lit item and an eight-particle drip emitter for wet objects. `objectLights` and `objectParticles` are false on Low and true on Medium/High. Pausing freezes drips; reduced motion removes them. Emission and material changes remain on Low. These effects do not change the day/night lighting.

## Held items and icons

The [bridge snapshot](../../src/bridge/render-snapshot.ts#buildRenderSnapshot) sends `heldObjects` separately: the first directly held non-hidden item in sorted id order for each actor. Nested contents are not exposed. Older snapshots without that optional field remain valid.

[attachToHand](../../src/game/objects/held-items.ts#attachToHand) uses a model name map (`hand_r` for the player and Tom, otherwise the authored `hand.R` convention), finding a node or bone. The item scales to 65 percent. An actor without a hand gets the item's PNG above the head in the bubble layer. Held items follow actor visibility and fade, and disappear or change when the next snapshot changes ownership. They never register as ground interaction targets.

`npm run icons` opens a temporary local Chromium session, loads each original model and captures it with Babylon's render-target screenshot API. A fixed camera angle and warm/sky lights produce 128-pixel transparent PNGs in `assets/art/icons/`. Models already carry the Meadow palette. Existing files are kept so hand-made replacements survive; `-- --overwrite` regenerates them. [iconFor](../../src/ui/item-icons.ts#iconFor) returns a statically imported URL in O(1), or undefined for unknown content. Production code does no icon rendering.

## Hover and review

[createObjectHover](../../src/game/objects/object-hover.ts#createObjectHover) picks the nearest visible surface beneath the pointer, highlights the object's meshes in soft gold and pins its name in the HTML bubble layer. Scenery can occlude a prop. Pointer leave, removal and state exit clear the name and highlight. No description or action is added.

`npm run objects` opens a scripted rendering preview. Toggle lit, wet, dirty, open, broken, held and paused, hover the props, and orbit the camera. Tom uses his actual hand joint; Mara exercises the icon fallback. `?graphics=low` checks the inexpensive preset. The preview is not an NPC decision or a real-model result.

Tests load every real object GLB, check named effect children, verify instancing and material isolation, validate hand attachment on Tom's real model, and cover bridge filtering, placement and icon files. `tools/object-preview/verify.ts` exercises WebGL effects, hover and repeated-state resource counts, saving screenshots in `/tmp/phase18-preview/`.
