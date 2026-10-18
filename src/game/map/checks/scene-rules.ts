// Shared scene conventions (217, 220o): plain data, available in Node and the editor.
export type NodeKind = "zone" | "spawn" | "anchor" | "point" | "slot" | "door" | "nav" | "block";

export interface Rect {
  readonly yaw?: number;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export interface SceneNode {
  readonly name: string;
  readonly kind: NodeKind | null;
  /** The name's parts after the kind: `anchor:well:2` -> ["well", "2"]. */
  readonly parts: readonly string[];
  /** Where the node is on the ground (x east, y north), in metres. */
  readonly at: { readonly x: number; readonly y: number };
  /** The ground area its mesh covers, for zones and blockers. */
  readonly area: Rect | null;
  readonly extras: Readonly<Record<string, unknown>>;
}

export interface ContentFacts {
  /** Location name parts (`well` for `loc:well`) and whether each is indoors. */
  readonly locations: ReadonlyMap<string, { readonly indoors: boolean }>;
  /** Object name parts that exist. */
  readonly objects: ReadonlySet<string>;
  /** Where each object starts, for objects placed at a location (object name part -> location name part). */
  readonly startsAt: ReadonlyMap<string, string>;
}

/** Point inside a rectangle, rotated clockwise around its centre. */
const inside = (p: { x: number; y: number }, r: Rect, pad = 0) => {
  const cx = (r.x0 + r.x1) / 2,
    cy = (r.y0 + r.y1) / 2,
    a = ((r.yaw ?? 0) * Math.PI) / 180;
  const dx = p.x - cx,
    dy = p.y - cy;
  return (
    Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) <= (r.x1 - r.x0) / 2 + pad &&
    Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= (r.y1 - r.y0) / 2 + pad
  );
};
/** Separating-axis test for two oriented rectangles. Constant time and space. */
const overlap = (a: Rect, b: Rect) => {
  const points = (r: Rect) => {
    const cx = (r.x0 + r.x1) / 2,
      cy = (r.y0 + r.y1) / 2,
      t = ((r.yaw ?? 0) * Math.PI) / 180;
    return [
      [r.x0, r.y0],
      [r.x0, r.y1],
      [r.x1, r.y0],
      [r.x1, r.y1],
    ].map(
      ([x, y]) =>
        [
          cx + (x! - cx) * Math.cos(t) + (y! - cy) * Math.sin(t),
          cy - (x! - cx) * Math.sin(t) + (y! - cy) * Math.cos(t),
        ] as const,
    );
  };
  const ap = points(a),
    bp = points(b);
  for (const r of [a, b])
    for (const turn of [0, Math.PI / 2]) {
      const t = ((r.yaw ?? 0) * Math.PI) / 180 + turn,
        nx = Math.cos(t),
        ny = -Math.sin(t);
      const aa = ap.map(([x, y]) => x * nx + y * ny),
        bb = bp.map(([x, y]) => x * nx + y * ny);
      if (Math.max(...aa) <= Math.min(...bb) + 1e-6 || Math.max(...bb) <= Math.min(...aa) + 1e-6)
        return false;
    }
  return true;
};

/**
 * Every way the scene breaks the conventions, as readable lines (empty when it is fine). Time O(N^2) for N points
 * in the worst case (the anchor-spacing check within a location; N is a few dozen), space O(N).
 */
export function checkScene(nodes: readonly SceneNode[], content: ContentFacts): string[] {
  const problems: string[] = [];
  const read = nodes.filter((n) => n.kind !== null);
  const byKind = (kind: NodeKind) => read.filter((n) => n.kind === kind);

  const seen = new Set<string>();
  for (const n of nodes) {
    if (/\.\d{3}$/.test(n.name) && n.name.includes(":"))
      problems.push(`${n.name}: a Blender duplicate name (".NNN"); rename it`);
    if (n.kind && seen.has(n.name)) problems.push(`${n.name}: the name is used twice`);
    seen.add(n.name);
  }

  // Zones: exactly one per location, nothing else, no overlaps.
  const zones = new Map<string, Rect>();
  for (const z of byKind("zone")) {
    const loc = z.parts[0] ?? "";
    if (!content.locations.has(loc))
      problems.push(`${z.name}: no location "loc:${loc}" in content`);
    else if (!z.area) problems.push(`${z.name}: a zone must be a mesh`);
    else zones.set(loc, z.area);
  }
  for (const loc of content.locations.keys())
    if (!zones.has(loc)) problems.push(`zone:${loc} is missing`);
  const zoneList = [...zones.entries()];
  for (let i = 0; i < zoneList.length; i += 1)
    for (let j = i + 1; j < zoneList.length; j += 1) {
      const [a, ra] = zoneList[i] ?? ["", null];
      const [b, rb] = zoneList[j] ?? ["", null];
      if (ra && rb && overlap(ra, rb)) problems.push(`zone:${a} and zone:${b} overlap`);
    }

  const blocks = byKind("block").flatMap((b) => (b.area ? [{ name: b.name, area: b.area }] : []));
  const standing = (n: SceneNode, loc: string) => {
    const zone = zones.get(loc);
    if (zone && !inside(n.at, zone)) problems.push(`${n.name}: outside zone:${loc}`);
    const blocked = blocks.find((b) => inside(n.at, b.area));
    if (blocked) problems.push(`${n.name}: inside ${blocked.name}, not walkable`);
  };
  const facing = (n: SceneNode) => {
    const f = n.extras["facing"];
    if (f !== undefined && (typeof f !== "number" || f < 0 || f >= 360))
      problems.push(`${n.name}: facing must be compass degrees 0-359, got ${JSON.stringify(f)}`);
  };

  // The player's start.
  const spawns = byKind("spawn").filter((n) => n.parts[0] === "player-start");
  if (spawns.length !== 1) problems.push(`expected one spawn:player-start, found ${spawns.length}`);
  for (const s of spawns) standing(s, "square");

  // Anchors: counts, inside their zone, walkable, apart.
  const anchorsAt = new Map<string, SceneNode[]>();
  for (const a of byKind("anchor")) {
    const loc = a.parts[0] ?? "";
    if (!content.locations.has(loc)) {
      problems.push(`${a.name}: no location "loc:${loc}" in content`);
      continue;
    }
    if (!/^[1-9]\d*$/.test(a.parts[1] ?? ""))
      problems.push(`${a.name}: the anchor number must be 1, 2, …`);
    anchorsAt.set(loc, [...(anchorsAt.get(loc) ?? []), a]);
    standing(a, loc);
    facing(a);
  }
  for (const [loc, { indoors }] of content.locations) {
    const anchors = anchorsAt.get(loc) ?? [];
    const need = indoors ? 2 : 4;
    if (anchors.length < need)
      problems.push(`${loc}: ${anchors.length} anchors, needs at least ${need}`);
    for (let i = 0; i < anchors.length; i += 1)
      for (let j = i + 1; j < anchors.length; j += 1) {
        const a = anchors[i];
        const b = anchors[j];
        if (a && b && Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) < 1.2)
          problems.push(`${a.name} and ${b.name} are closer than 1.2 m`);
      }
  }

  // Doors: one per indoor location, none for outdoor ones.
  const doors = new Map<string, number>();
  for (const d of byKind("door")) {
    const loc = d.parts[0] ?? "";
    const where = content.locations.get(loc);
    if (!where) problems.push(`${d.name}: no location "loc:${loc}" in content`);
    else if (!where.indoors) problems.push(`${d.name}: loc:${loc} is outdoors and has no door`);
    doors.set(loc, (doors.get(loc) ?? 0) + 1);
    standing(d, loc);
    facing(d);
  }
  for (const [loc, { indoors }] of content.locations)
    if (indoors && doors.get(loc) !== 1)
      problems.push(`door:${loc}: expected 1, found ${doors.get(loc) ?? 0}`);

  // Fixed objects and slots.
  const pointed = new Set<string>();
  for (const p of byKind("point")) {
    if (!content.objects.has(p.parts[0] ?? ""))
      problems.push(`${p.name}: no object "obj:${p.parts[0]}" in content`);
    pointed.add(p.parts[0] ?? "");
  }
  // Objects that start at a location and have no fixed point need a slot there.
  const needSlots = new Map<string, number>();
  for (const [object, loc] of content.startsAt)
    if (!pointed.has(object)) needSlots.set(loc, (needSlots.get(loc) ?? 0) + 1);
  const slotsAt = new Map<string, number>();
  for (const s of byKind("slot")) {
    const loc = s.parts[0] ?? "";
    if (!content.locations.has(loc)) {
      problems.push(`${s.name}: no location "loc:${loc}" in content`);
      continue;
    }
    slotsAt.set(loc, (slotsAt.get(loc) ?? 0) + 1);
    const zone = zones.get(loc);
    if (zone && !inside(s.at, zone)) problems.push(`${s.name}: outside zone:${loc}`);
  }
  for (const [loc, { indoors }] of content.locations) {
    const need = (needSlots.get(loc) ?? 0) + (indoors ? 0 : 2);
    const have = slotsAt.get(loc) ?? 0;
    if (have < need) problems.push(`${loc}: ${have} slots, needs at least ${need}`);
  }

  if (!read.some((n) => n.kind === "nav"))
    problems.push("no nav: meshes to build the navmesh from");
  return problems;
}
