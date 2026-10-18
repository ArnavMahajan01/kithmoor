# 221 — Navmesh

Where people can walk.

## Implementation

1. Build a navigation mesh from the `nav:` meshes at load, with the Babylon navigation plugin (V2, from `@babylonjs/addons`), with `block:` meshes cut out. Agent radius and height fit a villager.

2. `src/game/map/navmesh.ts` exposes: closest walkable point, a path between two points, and whether a point is walkable.

## Scope Limits

- no crowd agents
- no dynamic obstacles

## Check When Done

- the navmesh debug view covers paths and open ground, and leaves out buildings and the well
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
