import type { CatalogEntry } from "@game/map/catalog";
import type { MapLayout } from "@game/map/layout";
import { SCATTER_STRIDE } from "@game/map/layout";
import { triangleBudget } from "@game/map/catalog";

/** Catalog cost by model; shared copies still have per-instance vertex work. Time O(N + K log K), space O(K). */
export function modelCosts(layout: MapLayout, catalog: ReadonlyMap<string, CatalogEntry>) {
  const counts = new Map<string, number>();
  for (const i of layout.items) if (!i.hidden) counts.set(i.model, (counts.get(i.model) ?? 0) + 1);
  for (const s of layout.scatter)
    for (let o = 0; o < s.instances.length; o += SCATTER_STRIDE) {
      const key = s.models[s.instances[o]!]!;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  return [...counts]
    .map(([key, copies]) => {
      const e = catalog.get(key);
      return {
        key,
        copies,
        triangles: (e?.triangles ?? 0) * copies,
        overBudget: !!e && e.triangles > triangleBudget(e),
      };
    })
    .sort((a, b) => b.triangles - a.triangles);
}
