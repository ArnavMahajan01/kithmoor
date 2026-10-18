// Turns the old village's parts (written by `build_village.py --layout-dir`) into catalog entries and a layout (spec
// 220d): every kit piece placed becomes an item, grouped as the script grouped it; zones, blockers and named points
// become markers, unchanged; the land becomes the layout's own ground, paths and river (220l). Three cottages are
// swapped for the art kit's homes, placed so their front doors meet the village's door markers. Pure, so it is tested
// directly.
import type { CatalogEntry, ModelCategory } from "@game/map/catalog";
import { flatGround, GROUND_LAYERS, type GroundData } from "@game/map/ground";
import {
  emptyLayout,
  type LayoutGround,
  type LayoutItem,
  type LayoutMarker,
  type MapLayout,
} from "@game/map/layout";
import { displayName } from "../art/catalog-tools";
import { paintPoint } from "../editor/state/brush";

export interface VillageParts {
  readonly pieces: Readonly<Record<string, { kit: string; name: string; file: string }>>;
  readonly land: string;
  readonly placements: readonly {
    group: string;
    key: string;
    x: number;
    y: number;
    z: number;
    rot: number;
    scale: number;
    height: number;
  }[];
  readonly boxes: readonly {
    name: string;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    height: number;
  }[];
  readonly empties: readonly { name: string; x: number; y: number; facing: number | null }[];
  /** The dirt paths between locations (Blender x, y). */
  readonly paths: readonly {
    from: string;
    to: string;
    points: [number, number][];
    width: number;
  }[];
  /** The land's shapes: its extent, the plaza's radius, the river strip and where the far bank starts. */
  readonly landShapes: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    plaza: number;
    river: { y0: number; y1: number; level: number };
    farBank: number;
  };
}

/** Metres between the ground's height points in the converted village. */
export const GROUND_CELL = 0.5;

export const LAND_KEY = "village-v1-land";

/** Which pack and credits row a Kenney kit piece came from (assets/third-party, assets/CREDITS.md). */
export const KITS: Readonly<Record<string, { pack: string; folder: string; credit: string }>> = {
  town: {
    pack: "kenney-fantasy-town-kit",
    folder: "Models/GLB format",
    credit: "Fantasy Town Kit 2.0",
  },
  nature: { pack: "kenney-nature-kit", folder: "Models/GLTF format", credit: "Nature Kit" },
  survival: { pack: "kenney-survival-kit", folder: "Models/GLB format", credit: "Survival Kit" },
};

/** A Kenney piece's category from its name. */
export function pieceCategory(key: string): ModelCategory {
  const name = key.replace(/^kenney-/, "");
  if (/^(wall|roof|chimney|pillar|banner)/.test(name)) return "building-piece";
  if (name === "windmill") return "building";
  if (name.startsWith("tree-")) return "tree";
  if (/^(plant|flower|grass|crops)-/.test(name)) return "plant";
  if (name.startsWith("rock-")) return "rock";
  return "prop";
}

/** Blender's turn (degrees, counter-clockwise from above) as a compass yaw (clockwise), 0 to 360. */
export function yawFromBlender(rot: number): number {
  const yaw = (((-rot % 360) + 360) % 360) % 360;
  return Math.round(yaw * 1000) / 1000;
}

/** A point (x east, z north) turned clockwise by a compass yaw in degrees. */
export function turn(x: number, z: number, yaw: number): [number, number] {
  const t = (yaw * Math.PI) / 180;
  return [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t)];
}

/** The ground rectangle a model covers when placed at (x, z) with this yaw. */
export function placedRect(
  entry: Pick<CatalogEntry, "bounds">,
  x: number,
  z: number,
  yaw: number,
): { x0: number; z0: number; x1: number; z1: number } {
  const { min, max } = entry.bounds;
  const corners = [
    turn(min[0], min[2], yaw),
    turn(max[0], min[2], yaw),
    turn(min[0], max[2], yaw),
    turn(max[0], max[2], yaw),
  ];
  const xs = corners.map((c) => c[0] + x);
  const zs = corners.map((c) => c[1] + z);
  return { x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs) };
}

const markerId = (name: string) => name.replace(/:/g, "-");

/** The land's ground: flat grass, the plaza a disc of sand, the far bank darker grass. Time O(P). */
export function landGround(g: LayoutGround, land: VillageParts["landShapes"]): GroundData {
  const data = flatGround(g);
  const w = g.cells[0] + 1;
  const layers = g.layers.length;
  const sand = g.layers.indexOf("sand");
  const dark = g.layers.indexOf("grass-dark");
  for (let p = 0; p < data.heights.length; p += 1) {
    const x = g.origin[0] + (p % w) * g.cell;
    const z = g.origin[1] + Math.floor(p / w) * g.cell;
    const plaza = Math.max(0, Math.min(1, (land.plaza + 0.4 - Math.hypot(x, z)) / 0.8));
    const far = Math.max(0, Math.min(1, (land.farBank - z) / 1.5));
    if (plaza > 0) paintPoint(data.paint, p * layers, layers, sand, plaza);
    if (far > 0) paintPoint(data.paint, p * layers, layers, dark, far);
  }
  return data;
}

/** The village's zones, blockers and named points as layout markers, in the file's order. Time O(M). */
export function partsMarkers(parts: VillageParts): LayoutMarker[] {
  const markers: LayoutMarker[] = [];
  for (const b of parts.boxes) {
    const [kind, name = ""] = b.name.split(":");
    const box = {
      id: markerId(b.name),
      position: [(b.x0 + b.x1) / 2, 0, (b.y0 + b.y1) / 2] as [number, number, number],
      size: [b.x1 - b.x0, b.height, b.y1 - b.y0] as [number, number, number],
      yaw: 0,
    };
    if (kind === "zone") markers.push({ ...box, kind: "zone", location: name });
    else if (kind === "block") markers.push({ ...box, kind: "block", name });
  }
  for (const e of parts.empties) {
    const [kind, a = "", b = ""] = e.name.split(":");
    const base = { id: markerId(e.name), position: [e.x, 0, e.y] as [number, number, number] };
    const facing = e.facing ?? undefined;
    const withFacing = facing === undefined ? {} : { facing };
    if (kind === "spawn") markers.push({ ...base, kind: "spawn", name: a, ...withFacing });
    else if (kind === "anchor")
      markers.push({ ...base, kind: "anchor", location: a, index: Number(b), ...withFacing });
    else if (kind === "point") markers.push({ ...base, kind: "point", object: a, ...withFacing });
    else if (kind === "slot")
      markers.push({ ...base, kind: "slot", location: a, index: Number(b) });
    else if (kind === "door")
      markers.push({ ...base, kind: "door", location: a, facing: facing ?? 0 });
  }
  return markers;
}

export interface Replacement {
  /** The building group (and door location) in the old village. */
  readonly group: string;
  readonly model: CatalogEntry;
}

/** How far the art kit's `door` empty stands out from its door; the village's door markers stand 1.2 m out. */
const MODEL_DOOR_OUT = 0.6;
const VILLAGE_DOOR_OUT = 1.2;

/** Where to put a model so its front door meets a door marker (facing out along `facing`, compass degrees). */
export function placeAtDoor(
  model: CatalogEntry,
  door: { x: number; z: number; facing: number },
): { position: [number, number, number]; yaw: number } {
  const yaw = (((door.facing - 180) % 360) + 360) % 360;
  const f = (door.facing * Math.PI) / 180;
  const back = VILLAGE_DOOR_OUT - MODEL_DOOR_OUT;
  const target = [door.x - Math.sin(f) * back, door.z - Math.cos(f) * back];
  const [dx, dz] = turn(model.door?.[0] ?? 0, model.door?.[2] ?? 0, yaw);
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return { position: [r(target[0]! - dx), 0, r(target[1]! - dz)], yaw };
}

const isBuildingPiece = (key: string) => pieceCategory(key) === "building-piece";

/**
 * The layout: every placement as an item (ids `<group>-<n>`), groups by the script's groups, the markers, the land.
 * Each replacement takes its group's walls and roofs out, puts the art kit's home at the door, and clears trees from
 * its footprint. Time O(P + M + R·P) for P placements, M markers and R replacements.
 */
export function partsToLayout(
  parts: VillageParts,
  replacements: readonly Replacement[],
): { layout: MapLayout; ground: GroundData } {
  const layout = emptyLayout("village");
  const markers = partsMarkers(parts);
  const counters = new Map<string, number>();
  const replaced = new Set(replacements.map((r) => r.group));
  const cleared: { x0: number; z0: number; x1: number; z1: number }[] = [];
  const homes: LayoutItem[] = [];

  for (const { group, model } of replacements) {
    const door = markers.find((m) => m.kind === "door" && m.location === group);
    if (!door || door.kind !== "door") throw new Error(`no door marker for ${group}`);
    const at = placeAtDoor(model, {
      x: door.position[0],
      z: door.position[2],
      facing: door.facing,
    });
    homes.push({
      id: `${model.key}-home`,
      model: model.key,
      position: at.position,
      yaw: at.yaw,
      pitch: 0,
      roll: 0,
      scale: [1, 1, 1],
      group,
      hidden: false,
      locked: false,
      castShadow: true,
      followGround: true,
    });
    const rect = placedRect(model, at.position[0], at.position[2], at.yaw);
    cleared.push({ x0: rect.x0 - 0.8, z0: rect.z0 - 0.8, x1: rect.x1 + 0.8, z1: rect.z1 + 0.8 });
  }

  const inCleared = (x: number, z: number) =>
    cleared.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1);

  for (const p of parts.placements) {
    if (replaced.has(p.group) && isBuildingPiece(p.key)) continue;
    if (p.group === "trees" && inCleared(p.x, p.y)) continue;
    const n = (counters.get(p.group) ?? 0) + 1;
    counters.set(p.group, n);
    layout.items.push({
      id: `${p.group}-${n}`,
      model: p.key,
      position: [p.x, p.z, p.y],
      yaw: yawFromBlender(p.rot),
      pitch: 0,
      roll: 0,
      scale: [p.scale, p.scale * p.height, p.scale],
      group: p.group,
      hidden: false,
      locked: false,
      castShadow: true,
      followGround: true,
    });
  }
  layout.items.push(...homes);
  // The land becomes the layout's own ground (220k), paths and river (220l), instead of one model.
  const land = parts.landShapes;
  layout.ground = {
    origin: [land.x0, land.y0],
    cells: [
      Math.round((land.x1 - land.x0) / GROUND_CELL),
      Math.round((land.y1 - land.y0) / GROUND_CELL),
    ],
    cell: GROUND_CELL,
    heights: "village.ground/heights.f32",
    paint: "village.ground/paint.u8",
    layers: [...GROUND_LAYERS],
  };
  const ground = landGround(layout.ground, land);
  layout.paths = parts.paths.map((p) => ({
    id: `path-${p.from}-${p.to}`,
    style: "dirt" as const,
    width: p.width,
    from: p.from,
    to: p.to,
    points: p.points.map(([x, y]) => [x, y] as [number, number]),
  }));
  const middle = (land.river.y0 + land.river.y1) / 2;
  layout.water = [
    {
      id: "river-water",
      kind: "river",
      width: land.river.y1 - land.river.y0,
      depth: 0.8,
      level: land.river.level,
      points: [
        [land.x0, middle],
        [land.x1, middle],
      ],
    },
  ];
  const groups = new Set(layout.items.flatMap((i) => (i.group ? [i.group] : [])));
  // Buildings made of pieces move as one; the rest (trees, flowers, the farm's rows) are only folders.
  const together = new Set(
    layout.items
      .filter((i) => i.group && pieceCategory(i.model) === "building-piece")
      .map((i) => i.group!),
  );
  for (const r of replacements) together.add(r.group);
  layout.groups = [...groups]
    .sort()
    .map((id) => ({ id, name: displayName(id), together: together.has(id) }));
  layout.markers = markers;
  return { layout, ground };
}
