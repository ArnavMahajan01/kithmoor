// Upgrade the current layout's known placeholders to the supplied art batches, without regenerating the map.
import { readFileSync, writeFileSync } from "node:fs";
import { parseLayout, serializeLayout, type LayoutItem, type MapLayout } from "@game/map/layout";
import { type CatalogEntry } from "@game/map/catalog";
import { readCatalog } from "../art/catalog-file";
import { placeAtDoor, turn } from "./village-parts";

const REPLACEMENTS: Readonly<Record<string, string>> = {
  "kenney-tree-oak": "tree-oak-1",
  "kenney-tree-default": "tree-oak-2",
  "kenney-tree-fat": "tree-fruit",
  "kenney-tree-detailed": "tree-birch",
  "kenney-tree-pine-default-a": "tree-pine-1",
  "kenney-tree-pine-default-b": "tree-pine-2",
  "kenney-tree-pine-ground-a": "tree-pine-1",
  "kenney-tree-pine-round-a": "tree-pine-1",
  "kenney-tree-pine-round-c": "tree-pine-2",
  "kenney-plant-bush": "bush-1",
  "kenney-plant-bush-small": "bush-3",
  "kenney-grass-large": "grass-clump-1",
  "kenney-flower-red-a": "flowers-1",
  "kenney-flower-purple-a": "flowers-2",
  "kenney-flower-purple-c": "flowers-3",
  "kenney-flower-yellow-a": "flowers-4",
  "kenney-flower-yellow-b": "flowers-5",
  "kenney-rock-large-a": "rock-4",
  "kenney-rock-small-a": "rock-1",
  "kenney-fence-simple": "fence-wood",
  "kenney-barrel": "barrel",
  "kenney-box-large": "crate",
  "kenney-cart": "cart",
  "kenney-bucket": "bucket-well",
  "kenney-log-stack": "woodpile",
  "kenney-log-large": "log-fallen",
  "kenney-signpost": "signpost",
  "kenney-lantern": "lamp-post",
  "kenney-stall-red": "market-stall",
  "kenney-stall-green": "market-stall",
};

/** Preserve an item's world-space visual centre and height while changing its model. Constant time/space. */
function swap(item: LayoutItem, old: CatalogEntry, next: CatalogEntry): LayoutItem {
  const span = (e: CatalogEntry, axis: number) => e.bounds.max[axis]! - e.bounds.min[axis]!;
  const factor =
    item.model === "kenney-fence-simple"
      ? span(old, 0) / span(next, 0)
      : span(old, 1) / span(next, 1);
  const fitted = item.model.startsWith("kenney-stall-") ? Math.min(factor, 0.7) : factor;
  const scale = item.scale.map((n) => n * fitted) as [number, number, number];
  const oldCentre = [
    ((old.bounds.min[0] + old.bounds.max[0]) / 2) * item.scale[0],
    ((old.bounds.min[2] + old.bounds.max[2]) / 2) * item.scale[2],
  ];
  const newCentre = [
    ((next.bounds.min[0] + next.bounds.max[0]) / 2) * scale[0],
    ((next.bounds.min[2] + next.bounds.max[2]) / 2) * scale[2],
  ];
  const [dx, dz] = turn(oldCentre[0]! - newCentre[0]!, oldCentre[1]! - newCentre[1]!, item.yaw);
  return {
    ...item,
    model: next.key,
    position: [item.position[0] + dx, item.position[1], item.position[2] + dz],
    scale,
    castShadow: next.category === "plant" ? false : item.castShadow,
  };
}

/** Only the known legacy items are replaced; markers, ground and user-added models stay. Time O(N+M), space O(N). */
export function adoptArtBatches(
  layout: MapLayout,
  catalog: ReadonlyMap<string, CatalogEntry>,
): MapLayout {
  const items: LayoutItem[] = [];
  const legacy = (i: LayoutItem, group: string) =>
    i.group === group &&
    new RegExp(`^${group}-[0-9]+$`).test(i.id) &&
    i.model.startsWith("kenney-");
  const landmarks = new Set(["chapel", "tavern", "well"]);
  const clearedGroups = new Set<string>();
  const cropItems: LayoutItem[] = [];
  for (const item of layout.items) {
    const group = item.group;
    if (group && landmarks.has(group) && legacy(item, group)) {
      clearedGroups.add(group);
      continue;
    }
    if (legacy(item, "farm") && /^kenney-crops-/.test(item.model)) {
      cropItems.push(item);
      continue;
    }
    if (item.model === "kenney-windmill" && legacy(item, "farm")) {
      items.push({ ...item, model: "farm-barn", yaw: 90, scale: [0.42, 0.42, 0.42] });
      continue;
    }
    const key = REPLACEMENTS[item.model],
      old = catalog.get(item.model),
      next = key && catalog.get(key);
    items.push(old && next ? swap(item, old, next) : item);
  }
  for (const group of clearedGroups) {
    const entry = catalog.get(group);
    if (!entry) throw new Error(`Missing landmark ${group}`);
    const scale = group === "chapel" ? 0.85 : group === "tavern" ? 0.8 : 0.8;
    const marker = layout.markers.find((m) => m.kind === "door" && m.location === group);
    const scaled = {
      ...entry,
      ...(entry.door ? { door: entry.door.map((n) => n * scale) as [number, number, number] } : {}),
    };
    const at =
      marker && marker.kind === "door"
        ? placeAtDoor(scaled, {
            x: marker.position[0],
            z: marker.position[2],
            facing: marker.facing,
          })
        : null;
    const block = layout.markers.find((m) => m.kind === "block" && m.name === group);
    const old = layout.items.find((i) => legacy(i, group))!;
    items.push({
      ...old,
      id: `${group}-home`,
      name: entry.name,
      model: entry.key,
      position: at?.position ?? block?.position ?? old.position,
      yaw: at?.yaw ?? 0,
      scale: [scale, scale, scale],
    });
  }
  if (cropItems.length) {
    const xs = cropItems.map((i) => i.position[0]),
      zs = cropItems.map((i) => i.position[2]);
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs);
    const centres = [
      [x0 + (x1 - x0) / 4, z0 + (z1 - z0) / 4],
      [x1 - (x1 - x0) / 4, z0 + (z1 - z0) / 4],
      [x0 + (x1 - x0) / 4, z1 - (z1 - z0) / 4],
      [x1 - (x1 - x0) / 4, z1 - (z1 - z0) / 4],
    ];
    centres.forEach(([x, z], i) => {
      const model = i % 2 === 0 ? "farm-field-wheat" : "farm-field-cabbage";
      const source = cropItems[0]!;
      items.push({
        ...source,
        id: `${model}-${i + 1}`,
        model,
        position: [x!, source.position[1], z!],
        yaw: 0,
        scale: [0.8, 1, 0.8],
        castShadow: false,
      });
    });
  }
  const scatter = layout.scatter.map((layer) => {
    const models: string[] = [],
      indexes = new Map<string, number>();
    const remap = layer.models.map((key) => {
      const target = REPLACEMENTS[key] ?? key;
      let index = indexes.get(target);
      if (index === undefined) {
        index = models.length;
        models.push(target);
        indexes.set(target, index);
      }
      return index;
    });
    const instances = [...layer.instances];
    for (let o = 0; o < instances.length; o += 6) {
      const index = layer.instances[o]!,
        source = layer.models[index]!,
        target = REPLACEMENTS[source];
      const a = catalog.get(source),
        b = target && catalog.get(target);
      instances[o] = remap[index]!;
      if (a && b)
        instances[o + 5] =
          (layer.instances[o + 5]! * (a.bounds.max[1] - a.bounds.min[1])) /
          (b.bounds.max[1] - b.bounds.min[1]);
    }
    return { ...layer, models, instances };
  });
  return { ...layout, items, scatter };
}

if (process.argv[1]?.endsWith("adopt-art-batches.ts")) {
  const file = "assets/maps/village.layout.json",
    parsed = parseLayout(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.ok) throw new Error(parsed.error.join("\n"));
  const catalog = new Map(readCatalog().models.map((e) => [e.key, e]));
  const next = adoptArtBatches(parsed.value, catalog);
  const valid = parseLayout(next);
  if (!valid.ok) throw new Error(valid.error.join("\n"));
  writeFileSync(file, serializeLayout(valid.value));
  console.log(
    `Upgraded current village: ${parsed.value.items.length} → ${next.items.length} items. Markers and ground unchanged.`,
  );
}
