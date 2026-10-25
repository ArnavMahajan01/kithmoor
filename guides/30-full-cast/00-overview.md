# More homes around the village

Covers: spec364. Last updated: 2026-10-26.

`ALL_LOCATIONS` and `ALL_LOCATION_EDGES` in [locations.ts](../../src/content/locations.ts) compose the original ten places with six additions: the smithy, herb hut, farmhouse, Pip's cottage, Cass's cottage and market stall. Each has a stable ID, unique name/aliases, description, tags and indoor/outdoor classification. All new path costs are five to ten game minutes.

The original starter arrays remain available for the existing map and fixtures. This spec defines the larger graph without changing map geometry, default NPCs or simulation rules. The existing `buildLocationGraph` validates references and creates both directions from one edge record. A breadth-first test reaches all sixteen places from the square and checks every reverse edge.

The smithy links the green and farm, the herb hut links the forest and river, the farmhouse joins the farm, Pip has paths to the green and well, Cass has paths to the tavern and chapel, and the market links the green and tavern. The new homes are indoors while the market is outdoors. Coordinates remain renderer/map data.

Spec365 will extend the existing layout-based map pipeline, which supersedes the older single-GLB wording in that spec. It will preserve the current village and source assets. Profiles, trade tools, relationships, mystery hooks and default cast selection follow in subsequent specs. Real-model routine/quality evaluations are deferred by the author until the external GPU becomes available, with no local model runs.
