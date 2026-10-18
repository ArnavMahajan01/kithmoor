# 218 — Village Map v1

Build the village.

## Implementation

1. Build `assets/maps/village.glb` in Blender from the chosen packs (214), following the conventions (217): the 10 starter locations as areas, connected by dirt paths that match the content's location edges, about 80 × 60 metres.

2. Recolour the pack materials to the Meadow palette; group props around anchors (fences, crates, flower beds), not spread evenly.

3. Optimise the export with glTF Transform and record the file size.

## Scope Limits

- no interiors (cottages are closed buildings with a door point for now)
- no grass blades yet (227 adds wind; a dense grass layer is a graphics setting)

## Check When Done

- the file opens in the Babylon Sandbox with no missing textures
- every node named by the conventions is present for all 10 locations
