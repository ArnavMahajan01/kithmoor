import { err, ok, type Result } from "@shared/result";
import { z } from "zod";

// A village as data (spec 220b): the models placed in it, the markers the game reads (spec 217), and the ground,
// paths, water and scatter layers the map editor paints (220k–220m). The map editor edits it; the game builds the
// village from it (layout-scene.ts). Files live in assets/maps/<area>.layout.json.
//
// Axes are written out so nobody guesses them: x east, y up, z north, in metres. `yaw` is a compass bearing in
// degrees, clockwise seen from above; at yaw 0 a model stands as it was authored in Blender (its front facing south).

export const LAYOUT_VERSION = 1;

const finite = z.number().finite();
const Vec3 = z.tuple([finite, finite, finite]);
const Vec2 = z.tuple([finite, finite]);
/** An id or name part: lowercase letters, digits, `_` and `-`, as src/shared/ids.ts requires of name parts. */
const Part = z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, "use lowercase letters, digits, _ and -");
const Index = z.number().int().min(1);

const LayoutItemSchema = z
  .object({
    id: Part,
    /** A catalog key (assets/models/catalog.json). */
    model: Part,
    position: Vec3,
    yaw: finite.default(0),
    pitch: finite.default(0),
    roll: finite.default(0),
    scale: Vec3.default([1, 1, 1]),
    /** Shown in the editor instead of the id. */
    name: z.string().min(1).optional(),
    group: Part.optional(),
    /** Placed from a prefab (220p): which prefab, and which placement of it this item belongs to. */
    prefab: z.object({ key: Part, instance: Part }).strict().optional(),
    hidden: z.boolean().default(false),
    locked: z.boolean().default(false),
    castShadow: z.boolean().default(true),
    /** Stays standing on the ground when the ground under it is reshaped (220k). */
    followGround: z.boolean().default(true),
  })
  .strict();

const LayoutGroupSchema = z
  .object({
    id: Part,
    name: z.string().min(1),
    parent: Part.optional(),
    /** Its members move, turn and hide as one in the editor (a building made of pieces); else it is only a folder. */
    together: z.boolean().default(false),
    prefab: z
      .object({
        key: Part,
        instance: Part,
        position: Vec3.optional(),
        yaw: finite.optional(),
        scale: Vec3.optional(),
        anchor: z
          .object({ id: Part, position: Vec3, yaw: finite, scale: Vec3 })
          .strict()
          .optional(),
        members: z
          .object({ markers: z.array(Part), scatter: z.array(Part) })
          .strict()
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

/** A marker's position is on the ground; for zone and block boxes it is the centre of the box's base. */
const markerBase = { id: Part, position: Vec3 };
const facing = finite.optional();

const LayoutMarkerSchema = z.discriminatedUnion("kind", [
  z
    .object({
      ...markerBase,
      kind: z.literal("zone"),
      location: Part,
      size: Vec3,
      yaw: finite.default(0),
    })
    .strict(),
  z.object({ ...markerBase, kind: z.literal("spawn"), name: Part, facing }).strict(),
  z
    .object({ ...markerBase, kind: z.literal("anchor"), location: Part, index: Index, facing })
    .strict(),
  z.object({ ...markerBase, kind: z.literal("point"), object: Part, facing }).strict(),
  z.object({ ...markerBase, kind: z.literal("slot"), location: Part, index: Index }).strict(),
  z.object({ ...markerBase, kind: z.literal("door"), location: Part, facing: finite }).strict(),
  z
    .object({
      ...markerBase,
      kind: z.literal("block"),
      name: Part,
      size: Vec3,
      yaw: finite.default(0),
    })
    .strict(),
]);

/** The ground (220k): a height grid and paint layers, stored as binary files beside the layout. */
const GroundSchema = z
  .object({
    /** The south-west corner, [x, z]. */
    origin: Vec2,
    /** Cells east and north. */
    cells: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
    /** Metres per cell. */
    cell: z.number().positive(),
    /** Heights, one little-endian float32 per grid point ((cells+1)², row by row from the south). */
    heights: z.string().min(1),
    /** Paint weights, one byte per layer per grid point. */
    paint: z.string().min(1),
    layers: z.array(Part).min(1),
  })
  .strict();

const PathSchema = z
  .object({
    id: Part,
    style: z.enum(["dirt", "cobbles", "stones"]),
    width: z.number().positive(),
    /** [x, z] points along the path. */
    points: z.array(Vec2).min(2),
    /** The locations it links (checked against the content's edges, 220o). */
    from: Part.optional(),
    to: Part.optional(),
  })
  .strict();

const WaterSchema = z
  .object({
    id: Part,
    kind: z.enum(["river", "pond"]),
    /** A river's width; unused for a pond (its points are its outline). */
    width: z.number().positive().optional(),
    depth: z.number().positive(),
    /** The water surface's height. */
    level: finite,
    points: z.array(Vec2).min(2),
  })
  .strict();

/** Many copies of a few models, stored compactly (220m): six numbers per copy. */
export const SCATTER_STRIDE = 6;
const ScatterSchema = z
  .object({
    id: Part,
    name: z.string().min(1),
    models: z.array(Part).min(1),
    /** Per copy: model index, x, y, z, yaw, uniform scale. */
    instances: z.array(finite).refine((a) => a.length % SCATTER_STRIDE === 0, {
      message: `a multiple of ${SCATTER_STRIDE} numbers`,
    }),
  })
  .strict();

const MapLayoutSchema = z
  .object({
    version: z.literal(LAYOUT_VERSION),
    name: z.string().min(1),
    items: z.array(LayoutItemSchema).default([]),
    groups: z.array(LayoutGroupSchema).default([]),
    markers: z.array(LayoutMarkerSchema).default([]),
    ground: GroundSchema.optional(),
    paths: z.array(PathSchema).default([]),
    water: z.array(WaterSchema).default([]),
    scatter: z.array(ScatterSchema).default([]),
  })
  .strict();

export type MapLayout = z.infer<typeof MapLayoutSchema>;
export type LayoutItem = z.infer<typeof LayoutItemSchema>;
export type LayoutGroup = z.infer<typeof LayoutGroupSchema>;
export type LayoutMarker = z.infer<typeof LayoutMarkerSchema>;
export type LayoutMarkerKind = LayoutMarker["kind"];
export type LayoutGround = z.infer<typeof GroundSchema>;
export type LayoutPath = z.infer<typeof PathSchema>;
export type LayoutWater = z.infer<typeof WaterSchema>;
export type LayoutScatter = z.infer<typeof ScatterSchema>;
export type Vec3 = z.infer<typeof Vec3>;

/** Upgrades a file one version at a time: `MIGRATIONS[n]` turns version n into n + 1. None yet. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

/** An empty layout, for a new area. */
export function emptyLayout(name: string): MapLayout {
  return {
    version: LAYOUT_VERSION,
    name,
    items: [],
    groups: [],
    markers: [],
    paths: [],
    water: [],
    scatter: [],
  };
}

function migrate(
  raw: Record<string, unknown>,
  migrations: Readonly<Record<number, Migration>>,
): Result<Record<string, unknown>, string> {
  let current = raw;
  let version = typeof current["version"] === "number" ? current["version"] : 0;
  while (version < LAYOUT_VERSION) {
    const step = migrations[version];
    if (!step) return err(`version ${version} can't be upgraded (no migration to ${version + 1})`);
    current = { ...step(current), version: version + 1 };
    version += 1;
  }
  return ok(current);
}

/** Problems a schema can't see: duplicate ids, and groups that don't exist or contain themselves. Time O(N). */
function crossChecks(layout: MapLayout): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const ids = [
    ...layout.items.map((i) => i.id),
    ...layout.groups.map((g) => g.id),
    ...layout.markers.map((m) => m.id),
    ...layout.paths.map((p) => p.id),
    ...layout.water.map((w) => w.id),
    ...layout.scatter.map((s) => s.id),
  ];
  for (const id of ids) {
    if (seen.has(id)) problems.push(`id "${id}" is used twice`);
    seen.add(id);
  }
  const groups = new Map(layout.groups.map((g) => [g.id, g]));
  for (const item of layout.items) {
    if (item.group && !groups.has(item.group))
      problems.push(`item "${item.id}" is in group "${item.group}", which doesn't exist`);
  }
  for (const group of layout.groups) {
    // Walk up the parents; more steps than there are groups means a loop.
    let parent = group.parent;
    for (let steps = 0; parent !== undefined; steps += 1) {
      const next = groups.get(parent);
      if (!next) {
        problems.push(`group "${group.id}" has parent "${parent}", which doesn't exist`);
        break;
      }
      if (next.id === group.id || steps > groups.size) {
        problems.push(`group "${group.id}" is inside itself`);
        break;
      }
      parent = next.parent;
    }
  }
  return problems;
}

/**
 * Reads a layout file's JSON: upgrades old versions, checks it with the schema (errors name the bad field's path),
 * then checks ids and groups. Time O(N + G·D) for N entries and G groups D levels deep.
 */
export function parseLayout(
  json: unknown,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
): Result<MapLayout, string[]> {
  if (typeof json !== "object" || json === null || Array.isArray(json))
    return err(["a layout is a JSON object"]);
  const upgraded = migrate(json as Record<string, unknown>, migrations);
  if (!upgraded.ok) return err([upgraded.error]);
  const parsed = MapLayoutSchema.safeParse(upgraded.value);
  if (!parsed.success)
    return err(parsed.error.issues.map((i) => `${i.path.join(".") || "(file)"}: ${i.message}`));
  const problems = crossChecks(parsed.data);
  return problems.length > 0 ? err(problems) : ok(parsed.data);
}

/** Millimetres (and thousandths of a degree) are plenty, and stop float noise from showing up in diffs. */
const round = (n: number): number => {
  const r = Math.round(n * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
};
const roundAll = (v: readonly number[]): number[] => v.map(round);
const isUnit = (v: readonly number[]): boolean => v.every((n) => n === 1);

/** Writes an object's keys in the given order, leaving out undefined ones. */
function ordered(entries: [string, unknown][]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of entries) if (value !== undefined) out[key] = value;
  return out;
}

function itemJson(item: LayoutItem): Record<string, unknown> {
  return ordered([
    ["id", item.id],
    ["model", item.model],
    ["name", item.name],
    ["position", roundAll(item.position)],
    ["yaw", round(item.yaw) || undefined],
    ["pitch", round(item.pitch) || undefined],
    ["roll", round(item.roll) || undefined],
    ["scale", isUnit(roundAll(item.scale)) ? undefined : roundAll(item.scale)],
    ["group", item.group],
    [
      "prefab",
      item.prefab &&
        ordered([
          ["key", item.prefab.key],
          ["instance", item.prefab.instance],
        ]),
    ],
    ["hidden", item.hidden || undefined],
    ["locked", item.locked || undefined],
    ["castShadow", item.castShadow ? undefined : false],
    ["followGround", item.followGround ? undefined : false],
  ]);
}

function groupJson(group: LayoutGroup): Record<string, unknown> {
  return ordered([
    ["id", group.id],
    ["name", group.name],
    ["parent", group.parent],
    ["together", group.together || undefined],
    [
      "prefab",
      group.prefab &&
        ordered([
          ["key", group.prefab.key],
          ["instance", group.prefab.instance],
          ["position", group.prefab.position],
          ["yaw", group.prefab.yaw],
          ["scale", group.prefab.scale],
          ["anchor", group.prefab.anchor],
          ["members", group.prefab.members],
        ]),
    ],
  ]);
}

function markerJson(m: LayoutMarker): Record<string, unknown> {
  const head: [string, unknown][] = [
    ["id", m.id],
    ["kind", m.kind],
  ];
  const pos: [string, unknown] = ["position", roundAll(m.position)];
  switch (m.kind) {
    case "zone":
      return ordered([
        ...head,
        ["location", m.location],
        pos,
        ["size", roundAll(m.size)],
        ["yaw", round(m.yaw) || undefined],
      ]);
    case "block":
      return ordered([
        ...head,
        ["name", m.name],
        pos,
        ["size", roundAll(m.size)],
        ["yaw", round(m.yaw) || undefined],
      ]);
    case "spawn":
      return ordered([
        ...head,
        ["name", m.name],
        pos,
        ["facing", m.facing === undefined ? undefined : round(m.facing)],
      ]);
    case "anchor":
      return ordered([
        ...head,
        ["location", m.location],
        ["index", m.index],
        pos,
        ["facing", m.facing === undefined ? undefined : round(m.facing)],
      ]);
    case "point":
      return ordered([
        ...head,
        ["object", m.object],
        pos,
        ["facing", m.facing === undefined ? undefined : round(m.facing)],
      ]);
    case "slot":
      return ordered([...head, ["location", m.location], ["index", m.index], pos]);
    case "door":
      return ordered([...head, ["location", m.location], pos, ["facing", round(m.facing)]]);
  }
}

function list(name: string, rows: readonly Record<string, unknown>[]): string {
  if (rows.length === 0) return `  "${name}": []`;
  return `  "${name}": [\n${rows.map((r) => `    ${JSON.stringify(r)}`).join(",\n")}\n  ]`;
}

/**
 * The layout as file text: fixed key order, defaults left out, numbers to the millimetre, one entry per line, so a
 * diff shows exactly what moved. Parsing the result gives back the same layout. Time O(N), space O(N).
 */
export function serializeLayout(layout: MapLayout): string {
  const parts = [
    `  "version": ${layout.version}`,
    `  "name": ${JSON.stringify(layout.name)}`,
    list("items", layout.items.map(itemJson)),
    list("groups", layout.groups.map(groupJson)),
    list("markers", layout.markers.map(markerJson)),
  ];
  if (layout.ground) {
    const g = layout.ground;
    parts.push(
      `  "ground": ${JSON.stringify(
        ordered([
          ["origin", roundAll(g.origin)],
          ["cells", g.cells],
          ["cell", round(g.cell)],
          ["heights", g.heights],
          ["paint", g.paint],
          ["layers", g.layers],
        ]),
      )}`,
    );
  }
  parts.push(
    list(
      "paths",
      layout.paths.map((p) =>
        ordered([
          ["id", p.id],
          ["style", p.style],
          ["width", round(p.width)],
          ["from", p.from],
          ["to", p.to],
          ["points", p.points.map(roundAll)],
        ]),
      ),
    ),
    list(
      "water",
      layout.water.map((w) =>
        ordered([
          ["id", w.id],
          ["kind", w.kind],
          ["width", w.width === undefined ? undefined : round(w.width)],
          ["depth", round(w.depth)],
          ["level", round(w.level)],
          ["points", w.points.map(roundAll)],
        ]),
      ),
    ),
    list(
      "scatter",
      layout.scatter.map((s) =>
        ordered([
          ["id", s.id],
          ["name", s.name],
          ["models", s.models],
          ["instances", roundAll(s.instances)],
        ]),
      ),
    ),
  );
  return `{\n${parts.join(",\n")}\n}\n`;
}

/** The scene node name a marker becomes (the scene conventions, spec 217): `zone:well`, `anchor:well:1`, … */
export function markerNodeName(marker: LayoutMarker): string {
  switch (marker.kind) {
    case "zone":
      return `zone:${marker.location}`;
    case "spawn":
      return `spawn:${marker.name}`;
    case "anchor":
      return `anchor:${marker.location}:${marker.index}`;
    case "point":
      return `point:${marker.object}`;
    case "slot":
      return `slot:${marker.location}:${marker.index}`;
    case "door":
      return `door:${marker.location}`;
    case "block":
      return `block:${marker.name}`;
  }
}

/** Every model key the layout uses (items and scatter layers), sorted. Time O(N log N). */
export function layoutModels(layout: MapLayout): string[] {
  const keys = new Set<string>(layout.items.map((i) => i.model));
  for (const layer of layout.scatter) for (const key of layer.models) keys.add(key);
  return [...keys].sort();
}

/** Model keys the layout uses that the catalog doesn't have, sorted. Time O(N log N). */
export function checkLayoutModels(layout: MapLayout, catalog: ReadonlySet<string>): string[] {
  return layoutModels(layout).filter((key) => !catalog.has(key));
}
