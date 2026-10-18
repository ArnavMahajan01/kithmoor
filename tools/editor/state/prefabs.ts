// Moving a linked group's model anchor moves its scatter and marker members in the same command (220p).
import type { MapLayout } from "@game/map/layout";
import { resolvePrefabs, type Prefab } from "@game/map/prefabs";
import { applyPatch, changeCommand, type Changes } from "./commands";

/** Extend a transform edit with its linked members. Time O(P·N), space O(N); P is the affected placement count. */
export function linkedTransformChanges(
  layout: MapLayout,
  changes: Changes,
  prefabs: ReadonlyMap<string, Prefab>,
): Changes {
  if (!changes.items?.length) return changes;
  const changed = new Map(changes.items.map((i) => [i.id, i]));
  const before = new Map(layout.items.map((i) => [i.id, i]));
  const keys = new Set<string>();
  for (const group of layout.groups) {
    const anchor = group.prefab?.anchor;
    if (!anchor || !group.prefab) continue;
    const next = changed.get(anchor.id),
      old = before.get(anchor.id);
    if (
      next &&
      old &&
      (next.yaw !== old.yaw ||
        next.position.some((n, i) => n !== old.position[i]) ||
        next.scale.some((n, i) => n !== old.scale[i]))
    )
      keys.add(group.prefab.key);
  }
  if (!keys.size) return changes;
  const provisional = applyPatch(layout, changeCommand(layout, "preview", changes).after);
  const definitions = new Map([...prefabs].filter(([key]) => keys.has(key)));
  const resolved = resolvePrefabs(provisional, definitions);
  const groups = new Set(
    provisional.groups.filter((g) => g.prefab && keys.has(g.prefab.key)).map((g) => g.id),
  );
  const groupMap = new Map((changes.groups ?? []).map((g) => [g.id, g]));
  const items = new Map((changes.items ?? []).map((i) => [i.id, i]));
  const markers = new Map((changes.markers ?? []).map((m) => [m.id, m]));
  const scatter = new Map((changes.scatter ?? []).map((s) => [s.id, s]));
  const markerIds = new Set<string>(),
    scatterIds = new Set<string>();
  for (const g of resolved.groups)
    if (groups.has(g.id)) {
      groupMap.set(g.id, g);
      g.prefab?.members?.markers.forEach((id) => markerIds.add(id));
      g.prefab?.members?.scatter.forEach((id) => scatterIds.add(id));
    }
  for (const i of resolved.items) if (i.prefab && groups.has(i.prefab.instance)) items.set(i.id, i);
  for (const m of resolved.markers) if (markerIds.has(m.id)) markers.set(m.id, m);
  for (const s of resolved.scatter) if (scatterIds.has(s.id)) scatter.set(s.id, s);
  return {
    ...changes,
    items: [...items.values()],
    groups: [...groupMap.values()],
    markers: [...markers.values()],
    scatter: [...scatter.values()],
  };
}
