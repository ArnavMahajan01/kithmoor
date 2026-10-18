# 217 — Village Scene Conventions

Write down how the village is built before building it.

## Implementation

1. Add a `Maps` section to `ui-context.md` with:
   - units and axes: 1 unit = 1 metre, Y up, the village around the origin
   - node names the game reads (everything else is just scenery):
     - `zone:<locationId>`: an invisible box or flat shape covering a sim location's area
     - `spawn:player-start`, and `anchor:<locationId>:<n>`: empty points where actors stand
     - `point:<objectId>` for fixed objects (the well, the reliquary) and `slot:<locationId>:<n>` for anything placed there
     - `door:<locationId>`: where someone enters or leaves an indoor location
     - `nav:*`: meshes the navmesh is built from (ground, paths, floors); `block:*`: invisible blockers
   - collections in Blender: `scenery`, `zones`, `points`, `nav`
   - export one `.glb` per area to `assets/maps/` (`village.glb` first)

## Scope Limits

- no map yet

## Check When Done

- section exists
