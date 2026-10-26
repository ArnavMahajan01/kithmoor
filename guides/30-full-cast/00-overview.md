# More homes around the village

Covers: specs364–377. Last updated: 2026-10-26.

`ALL_LOCATIONS` and `ALL_LOCATION_EDGES` in [locations.ts](../../src/content/locations.ts) compose the original ten places with six additions: the smithy, herb hut, farmhouse, Pip's cottage, Cass's cottage and market stall. Each has a stable ID, unique name/aliases, description, tags and indoor/outdoor classification. All new path costs are five to ten game minutes.

The original starter arrays remain available for the existing map and fixtures. This spec defines the larger graph without changing map geometry, default NPCs or simulation rules. The existing `buildLocationGraph` validates references and creates both directions from one edge record. A breadth-first test reaches all sixteen places from the square and checks every reverse edge.

The smithy links the green and farm, the herb hut links the forest and river, the farmhouse joins the farm, Pip has paths to the green and well, Cass has paths to the tavern and chapel, and the market links the green and tavern. The new homes are indoors while the market is outdoors. Coordinates remain renderer/map data.

Spec365 extends the existing layout-based map pipeline, which supersedes the older single-GLB wording in that spec. The current village and source assets are preserved. Profiles, trade tools, relationships, mystery hooks and default cast selection follow in subsequent specs. Real-model routine/quality evaluations are deferred by the author until the external GPU becomes available, with no local model runs.


## The larger layout

[The village layout](../../assets/maps/village.layout.json) now adds six existing art-kit buildings, six zones, five indoor doors, fourteen anchors and twelve object slots, plus eleven paths. The smithy is west of the green, Pip's cottage is northwest, Cass is northeast, the farmhouse is east, the herb hut sits by the forest and the market is north of the green. There are no new interiors. The original300 item IDs remain, with six additions. Twenty-two existing trees/plants are relocated with their IDs intact to clear new buildings and paths. No original items or legacy Blender/GLB files are removed.

`createStarterWorld` now uses the sixteen-place graph with the original three villagers. This activates the new map without switching the cast early. `readVillagePlaces`, indoor rendering and ambient zones use the same full place list. The shared layout checker receives full content explicitly, while historical GLB convention checks keep the original ten-place content. `villageContent` accepts a location list for that distinction.

Navigation is rebuilt at runtime from the unchanged ground source and expanded blocker markers. Tests load the actual models, construct Recast navigation and check all anchors against walkable ground without snapping warnings and routes every anchor from the player spawn. Both the current sixteen-zone layout and preserved ten-zone GLB have explicit consistency checks. Fixed object points follow with the objects in366; the new slots already reserve positions for their trades.

The runtime reader recognizes only the exact complete legacy ten-zone set as the preserved legacy map. Missing zones in a damaged full layout still fail loudly against the sixteen-place contract. Verification updates distinguish new blockers from old open-ground coordinates and preserve every old marker position.


## Tools and household objects

`ALL_OBJECTS`, `ALL_PLACEMENTS` and `ALL_USE_RULES` compose the preserved starter content with fifteen trade props. The smithy has an anvil, hammer and tongs; the herb hut holds herbs inside a basket, potted thyme and a sleeping draught; the farmhouse has seeds and a hoe. The market cart contains goods, with a coin purse nearby. Pip has a toy boat, Cass a wooden sword, and the tavern a copper pot.

The existing use interpreter handles hammer repairs, hoeing, floating and retrieving the toy boat, watering plants with a filled vessel, and consuming a draught for energy. No crafting or new primitive is added. Fixed anvil/cart points have blockers; additional loose-object slots keep their trades visible. Content checks include container capacities and complete placement coverage.

The fifteen new GLBs are original Meadow models built by `tools/art/build-full-cast-objects.py`, which imports the starter builder without rebuilding its assets. Named `body` meshes survive the existing glTF optimization pipeline. The runtime manifest discovers the new files; world and held-object rendering now resolve the composed content. Tests load the actual files and exercise the existing use interpreter.

## Pip

Spec367 adds `npcs/pip.ts` to `ALL_NPCS`, preserving `STARTER_NPCS` and the runtime cast until377. Pip is ten, curious and restless, and believes in river spirits. Goals and routine hints take Pip from the cottage to the well, river and green before bedtime. The lost ring provides an everyday concern. The mystery seed in375 will give Pip a private sighting of a lady with a lantern near the well, interpreted as a ghost; putting this in the persona would expose seed knowledge in every prompt.

Pip uses a child-sized derivative of the existing Kenney character, with a warm material tint and1.65 blip pitch. `tools/art/child-variant.py` wraps the existing derivative in a0.78-scale parent, preserving skins and animation tracks. Profile/schema, home and routine coverage are checked independently of model quality. The three-day offline check verifies mechanics; believable model behavior remains pending the author's GPU availability.

## Bram

Spec368 adds the fair, gruff blacksmith to the composed cast. Forge work, repairs and farm deliveries ground the daily habits; gossip is explicitly distrusted. Bram lives at the smithy, uses the prepared woodcutter model with a warm muted tint, and has a low0.65 blip pitch. The seed will supply the repaired reliquary lock and recent scratches as private knowledge. Existing villagers remain unchanged; the real-model three-day behavior check is deferred to the external GPU.

## Hollis

Spec369 adds the practical farmer at the farmhouse, with crop/seed/weather concerns and field-to-market habits. The prepared woodcutter model has a green tint and0.95 blip pitch. Ordinary goals mention settling loans without exposing a seed fact; the loan to Tom is private initial knowledge added by375. The starter villagers remain unchanged, and model behavior quality remains deferred to the external GPU.

## Wren

Spec370 adds Wren, the quiet outsider herbalist. Forest-edge gathering, riverbank plants and tending the hut give the day a different shape from the forge and farm. Wren uses the prepared Mara model with a pale green tint and1.05 blip pitch. Customer discretion is personality; the sale of a sleeping draught to Mara is private seed knowledge supplied by375. The external-GPU behavior check remains pending.

## Jory

Spec371 adds Elda's nephew and tavern helper, living above the tavern. Sweeping, well-water errands, supplies and serving customers provide ordinary motives to walk and meet people. Jory uses the prepared woodcutter model with a cream tint and1.3 blip pitch. Being bad at keeping secrets is persona; the overheard fragment of Mara's argument is seed375 knowledge, giving the clue another witness. Real-model behavior remains deferred to the external GPU.

## Old Cass

Spec372 adds the retired soldier at Cass's cottage. Proud, nosy storytelling and an audience-seeking routine make a rumor source without granting true theft knowledge. The prepared woodcutter model has a lavender-grey tint and0.7 blip pitch. Spec375 supplies the untrue speculation as a belief, keeping rumor provenance and truth separate. Existing villagers are unchanged; real-model behavior remains pending the external GPU.

## Lune

Spec373 completes the ten-profile composed cast with the charming, transactional peddler. Market work, fair exchanges and road news shape the goals and habits. Lune uses the prepared Mara model with a rose tint and1.2 blip pitch. The declined offer to sell the relic belongs to seed375; willingness to trade information belongs to the persona. Spec376 supplies an actual Day2 morning arrival and keeps Lune off-map before it. Until then this profile-only offline mechanics fixture starts everyone at home and does not claim to verify arrival. Runtime defaults remain the starter cast until377. The model behavior evaluation remains deferred to the external GPU.

## Starting relationships

Spec374 defines `FULL_CAST_RELATIONSHIPS` in `content/relationships.ts`. Notable directed pairs cover Elda/Jory's family tie, Tom/Hollis's loan, Bram/Cass's disagreement and quieter bonds between villagers. Trust and affection may differ in each direction. Only NPC IDs appear; unlisted pairs stay neutral and every player relationship starts as a stranger. Original starter relationships are preserved. Tests compose copies of the profiles with these additions, check IDs/schema and verify both neutral defaults and stranger status. Spec377 activates the same composition for full worlds.


## The expanded relic seed

Spec375 composes `STOLEN_RELIC_FULL` in the existing seed file and exposes `FULL_MYSTERIES`. The starter seed/registry remain intact for the three-villager cast. Spec377 selects the matching registry at world creation.

Eight new facts add Pip's lady/ghost distinction, Bram's old repair and recent scratches, Hollis's loan, Wren's draught sale, Lune's refused offer and Cass's smugglers theory. Pip and Jory give the lantern and argument clues additional holders. Unlocking the reliquary can witness the lock scratches. Mara stays the culprit and the same four required clues remain sufficient; a debt, scratches or a remedy purchase alone proves no culprit. The anonymous offer to Lune does not identify an offerer or rewrite Mara's motive.

True observations, false beliefs and guarded information use existing knowledge/secrecy fields. Cass starts with only the false smugglers theory, no true theft facts. Pip's ghost interpretation is false, while the lantern observation is true. Lune's seed note asks for a valuable gift or fair exchange before discussing the offer; it is a model-facing preference using the existing gifts/memory system, not a new guaranteed barter gate. Its behavioral quality remains untested until the GPU is available.

Schema/reference/invariant checks apply the complete seed to the actual ten-profile world (thirty objects at phase30; the inn bed is added in383). Static solvability passes even when either Tom or Jory is removed as a starting witness. This is reachability evidence, not a claim that a model will volunteer every clue. The player receives none of the private initial knowledge.


## Lune enters on Day2

Spec376 adds the `peddler-arrives` timeline entry at Day2 08:00. Its optional `npcId` stages that member of the cast off-map when the mystery is applied. The actor keeps a valid home ID for save/reference consistency, but is absent from render snapshots, local actor lookup, talk/give targets, witnesses, thinking and nightly reflection. Needs do not decay while off-map. A no-mystery sandbox has no story timeline and starts everyone at home.

At the first tick at or after the due time, `runTimeline` clears the staging flag, places the villager at the market, records `presentSince`, advances the speech cursor and makes thinking due. The existing typed arrival scene is emitted once and the timeline entry is marked done. The timestamp prevents delayed observation processing from assigning earlier village events to a newcomer. The speech cursor prevents old market dialogue being heard on arrival. No villager ID is hardcoded into these simulation rules.

`offMap` and `presentSince` are optional save fields, without defaults that would rewrite old world hashes. Tests cover absent presence, talk, witnesses, needs/reflections, exact08:00 activation, large clock jumps, one-time scenes, another NPC reference using the same mechanism, rendered9→10 counts and save/hash preservation.


## Choosing the cast

Spec377 makes the full cast the default for the game and harness. `createGameWorld` composes the ten profiles and notable relationships, then `startingWorld` selects the full seed. `createStarterWorld` remains the preserved three-profile entry point; `startingWorld(seed, mystery, "starter")` selects that cast and original seed explicitly. `CastSelectionSchema` validates the optional worker init field and CLI choices.

The harness and batch accept `--cast full` or `--cast starter`. Run configs and batch records retain the choice, and replay reads the recorded cast. Older configs without a cast field select starter. The mock adapter derives profiles from the actual world and recognizes multiword names such as Old Cass. Worker initialization and save restoration likewise derive their cast from saved NPC IDs, so loading a preserved starter world does not ask nonexistent villagers to think. Rendering, item hands, speech rates, journal labels and endings resolve the complete profile catalog.

The live3D fixture retains its original starter behavior unless `?full` is selected. Full captures begin at scattered homes, then send villagers to work around the map. Pip and Jory meet and converse at the well while the other villagers stay distributed. `?full&arrival` starts at Day2 07:59 so the real timeline activation can be observed at normal speed. These are explicitly scripted visual checks, not real-model quality evaluations.
