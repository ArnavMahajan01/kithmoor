// Linked prefabs (220p). Files reuse the layout schema with local positions; no nested links.
import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
import {
  emptyLayout,
  parseLayout,
  type MapLayout,
  type LayoutGroup,
  type Vec3,
  SCATTER_STRIDE,
} from "./layout";

export interface Prefab {
  readonly version: 1;
  readonly key: string;
  readonly name: string;
  readonly layout: MapLayout;
}
const Header = z
  .object({
    version: z.literal(1),
    key: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
    name: z.string().min(1),
    layout: z.unknown(),
  })
  .strict();
/** Validated prefab file; local ids obey normal layout invariants. Time/space O(N). */
export function parsePrefab(json: unknown): Result<Prefab, string[]> {
  const header = Header.safeParse(json);
  if (!header.success) return err(header.error.issues.map((i) => i.message));
  const parsed = parseLayout(header.data.layout);
  if (!parsed.ok) return parsed;
  const l = parsed.value;
  if (
    l.ground ||
    l.paths.length ||
    l.water.length ||
    l.items.some((i) => i.prefab) ||
    l.groups.some((g) => g.prefab)
  )
    return err([
      "Prefabs contain models, scatter and markers, with no ground, paths, water or nested prefab links",
    ]);
  return ok({ ...header.data, layout: l });
}

const rotate = (p: Vec3, yaw: number): Vec3 => {
  const a = (yaw * Math.PI) / 180;
  return [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
};
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, b: Vec3): Vec3 => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

/** Selection as a prefab about a world pivot. Time O(N + G²), space O(N), with G the small group tree. */
export function selectionPrefab(
  layout: MapLayout,
  ids: readonly string[],
  key: string,
  name: string,
  pivot: Vec3,
): Prefab {
  const picked = new Set(ids),
    groups = new Set(layout.groups.filter((g) => picked.has(g.id)).map((g) => g.id));
  // A selected group's descendants join the selection (bounded by the small group tree).
  for (let pass = 0; pass < layout.groups.length; pass++)
    for (const g of layout.groups) if (g.parent && groups.has(g.parent)) groups.add(g.id);
  const local = (p: Vec3): Vec3 => [p[0] - pivot[0], p[1] - pivot[1], p[2] - pivot[2]];
  const items = layout.items
    .filter((i) => picked.has(i.id) || (i.group && groups.has(i.group)))
    .map((i) => {
      const { prefab: _link, group: _group, ...item } = i;
      void _link;
      void _group;
      return { ...item, position: local(item.position) };
    });
  const markers = layout.markers
    .filter((m) => picked.has(m.id))
    .map((m) => ({ ...m, position: local(m.position) }));
  const scatter = layout.scatter
    .filter((s) => picked.has(s.id))
    .map((s) => {
      const instances = [...s.instances];
      for (let o = 0; o < instances.length; o += SCATTER_STRIDE) {
        instances[o + 1]! -= pivot[0];
        instances[o + 2]! -= pivot[1];
        instances[o + 3]! -= pivot[2];
      }
      return { ...s, instances };
    });
  return { version: 1, key, name, layout: { ...emptyLayout(key), items, markers, scatter } };
}

export interface PrefabTransform {
  readonly position: Vec3;
  readonly yaw: number;
  readonly scale: Vec3;
}
/** Expand one prefab into namespaced members and a linked group. Time/space O(N). */
export function placePrefab(
  prefab: Prefab,
  instance: string,
  transform: PrefabTransform,
): MapLayout {
  const { position, yaw, scale } = transform;
  const point = (p: Vec3) => add(position, rotate(mul(p, scale), yaw));
  const id = (local: string) => `${instance}--${local}`;
  const anchor = prefab.layout.items[0];
  const markers = prefab.layout.markers.map((m) => {
    const base = { ...m, id: id(m.id), position: point(m.position) };
    if (m.kind === "zone" || m.kind === "block")
      return { ...base, kind: m.kind, size: mul(m.size, scale), yaw: m.yaw + yaw } as typeof m;
    return "facing" in m && m.facing !== undefined
      ? { ...base, facing: (m.facing + yaw + 360) % 360 }
      : base;
  });
  const scatter = prefab.layout.scatter.map((s) => {
    const instances = [...s.instances];
    for (let o = 0; o < instances.length; o += SCATTER_STRIDE) {
      const p = point([instances[o + 1]!, instances[o + 2]!, instances[o + 3]!]);
      instances[o + 1] = p[0];
      instances[o + 2] = p[1];
      instances[o + 3] = p[2];
      instances[o + 4]! += yaw;
      instances[o + 5]! *= scale[0];
    }
    return { ...s, id: id(s.id), instances };
  });
  const group: LayoutGroup = {
    id: instance,
    name: prefab.name,
    together: true,
    prefab: {
      key: prefab.key,
      instance,
      position,
      yaw,
      scale,
      ...(anchor
        ? {
            anchor: {
              id: id(anchor.id),
              position: anchor.position,
              yaw: anchor.yaw,
              scale: anchor.scale,
            },
          }
        : {}),
      members: { markers: markers.map((m) => m.id), scatter: scatter.map((s) => s.id) },
    },
  };
  return {
    ...emptyLayout(prefab.key),
    groups: [group],
    items: prefab.layout.items.map((i) => ({
      ...i,
      id: id(i.id),
      group: instance,
      prefab: { key: prefab.key, instance },
      position: point(i.position),
      yaw: i.yaw + yaw,
      scale: mul(i.scale, scale),
    })),
    markers,
    scatter,
  };
}

/** Recover a placement after its members were moved/turned/scaled, using the original anchor's local transform. */
export function prefabTransform(layout: MapLayout, group: LayoutGroup): PrefabTransform {
  const link = group.prefab;
  if (!link) throw new Error("Not a linked prefab");
  const anchor = link.anchor,
    item = anchor && layout.items.find((i) => i.id === anchor.id);
  if (anchor && item) {
    const scale = item.scale.map((n, i) => n / (anchor.scale[i] || 1)) as Vec3,
      yaw = item.yaw - anchor.yaw;
    const offset = rotate(mul(anchor.position, scale), yaw);
    return {
      position: [
        item.position[0] - offset[0],
        item.position[1] - offset[1],
        item.position[2] - offset[2],
      ],
      yaw,
      scale,
    };
  }
  return {
    position: link.position ?? [0, 0, 0],
    yaw: link.yaw ?? 0,
    scale: link.scale ?? [1, 1, 1],
  };
}

/** Resolve links on load, including removed members; missing definitions preserve the saved members. Time O(P·N). */
export function resolvePrefabs(layout: MapLayout, prefabs: ReadonlyMap<string, Prefab>): MapLayout {
  let result = layout;
  for (const group of layout.groups) {
    const link = group.prefab,
      prefab = link && prefabs.get(link.key);
    if (!link || !prefab) continue;
    const next = placePrefab(prefab, group.id, prefabTransform(result, group));
    const oldMarkers = new Set(link.members?.markers ?? []),
      oldScatter = new Set(link.members?.scatter ?? []);
    result = {
      ...result,
      items: [...result.items.filter((i) => i.prefab?.instance !== group.id), ...next.items],
      groups: result.groups.map((g) =>
        g.id === group.id ? { ...next.groups[0]!, ...(g.parent ? { parent: g.parent } : {}) } : g,
      ),
      markers: [...result.markers.filter((m) => !oldMarkers.has(m.id)), ...next.markers],
      scatter: [...result.scatter.filter((s) => !oldScatter.has(s.id)), ...next.scatter],
    };
  }
  return result;
}

/** Drop one link while retaining its group and all members. Time/space O(N). */
export function unlinkPrefab(layout: MapLayout, instance: string): MapLayout {
  return {
    ...layout,
    groups: layout.groups.map((g) => {
      if (g.id !== instance) return g;
      const { prefab, ...rest } = g;
      void prefab;
      return rest;
    }),
    items: layout.items.map((i) => {
      if (i.prefab?.instance !== instance) return i;
      const { prefab, ...rest } = i;
      void prefab;
      return rest;
    }),
  };
}
