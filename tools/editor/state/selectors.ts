// What the outliner and the inspector show, worked out from the layout (spec 220f). Pure, so it is tested directly.
import type { CatalogEntry } from "@game/map/catalog";
import {
  markerNodeName,
  SCATTER_STRIDE,
  type LayoutItem,
  type LayoutMarker,
  type MapLayout,
} from "@game/map/layout";

/** A copy of an object without one key (to clear an optional field). */
export function omit<T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> {
  const copy = { ...value };
  delete copy[key];
  return copy;
}

/** Groups by parent (undefined = top level). Time O(G). */
export function groupChildren(layout: MapLayout): Map<string | undefined, string[]> {
  const children = new Map<string | undefined, string[]>();
  for (const g of layout.groups) {
    const list = children.get(g.parent) ?? [];
    list.push(g.id);
    children.set(g.parent, list);
  }
  return children;
}

/** Every item in these groups or the groups inside them. Time O(N + G). */
export function itemsInGroups(layout: MapLayout, groups: Iterable<string>): string[] {
  const children = groupChildren(layout);
  const wanted = new Set<string>();
  const stack = [...groups];
  while (stack.length > 0) {
    const g = stack.pop()!;
    if (wanted.has(g)) continue;
    wanted.add(g);
    stack.push(...(children.get(g) ?? []));
  }
  return layout.items.filter((i) => i.group !== undefined && wanted.has(i.group)).map((i) => i.id);
}

/** The value every element shares, or undefined when they differ (or there are none). */
export function shared<T>(
  values: readonly T[],
  same: (a: T, b: T) => boolean = Object.is,
): T | undefined {
  if (values.length === 0) return undefined;
  const first = values[0]!;
  return values.every((v) => same(v, first)) ? first : undefined;
}

export function itemLabel(item: LayoutItem, catalog: ReadonlyMap<string, CatalogEntry>): string {
  return item.name ?? catalog.get(item.model)?.name ?? item.id;
}

export function markerLabel(marker: LayoutMarker): string {
  return markerNodeName(marker);
}

export type RowKind = "folder" | "item" | "marker" | "feature";

export interface OutlinerRow {
  /** Unique per row: a folder's key, or the entry's id. */
  readonly key: string;
  readonly kind: RowKind;
  readonly depth: number;
  readonly label: string;
  readonly detail: string;
  /** What clicking the row selects. */
  readonly selects: readonly string[];
  /** For folders: whether open, and how many entries are inside. */
  readonly open?: boolean;
  readonly count?: number;
  /** The group id, for group folders (rename, hide). */
  readonly group?: string;
  readonly hidden?: boolean;
  readonly locked?: boolean;
}

function push<T>(map: Map<string, T[]>, key: string, value: T): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

const CATEGORY_TITLES: Readonly<Record<string, string>> = {
  building: "Buildings",
  "building-piece": "Building pieces",
  tree: "Trees",
  plant: "Plants",
  rock: "Rocks",
  prop: "Props",
  object: "Objects",
  water: "Water",
  "path-piece": "Path pieces",
  land: "Land",
};

/**
 * The outliner's rows: group folders (nested) holding their items, then ungrouped items in category folders, then
 * markers by kind. With a search, a flat list of what matches. `open` holds the open folder keys; `hidden` the ids
 * hidden in the editor. Time O(N log N).
 */
export function outlinerRows(
  layout: MapLayout,
  catalog: ReadonlyMap<string, CatalogEntry>,
  options: { open: ReadonlySet<string>; hidden: ReadonlySet<string>; search: string },
): OutlinerRow[] {
  const rows: OutlinerRow[] = [];
  const itemRow = (item: LayoutItem, depth: number): OutlinerRow => ({
    key: item.id,
    kind: "item",
    depth,
    label: itemLabel(item, catalog),
    detail: item.model,
    selects: [item.id],
    hidden: options.hidden.has(item.id),
    locked: item.locked,
  });
  const markerRow = (marker: LayoutMarker, depth: number): OutlinerRow => ({
    key: marker.id,
    kind: "marker",
    depth,
    label: markerLabel(marker),
    detail: marker.kind,
    selects: [marker.id],
    hidden: options.hidden.has(marker.id),
  });

  const search = options.search.trim().toLowerCase();
  if (search) {
    for (const item of layout.items) {
      const text = `${itemLabel(item, catalog)} ${item.id} ${item.model}`.toLowerCase();
      if (text.includes(search)) rows.push(itemRow(item, 0));
    }
    for (const marker of layout.markers)
      if (`${markerLabel(marker)} ${marker.id}`.toLowerCase().includes(search))
        rows.push(markerRow(marker, 0));
    return rows;
  }

  const byGroup = new Map<string, LayoutItem[]>();
  const loose: LayoutItem[] = [];
  for (const item of layout.items) {
    if (item.group) push(byGroup, item.group, item);
    else loose.push(item);
  }
  const children = groupChildren(layout);
  const groups = new Map(layout.groups.map((g) => [g.id, g]));
  // Every item in a group or the groups inside it, worked out once per group.
  const members = new Map<string, string[]>();
  const membersOf = (id: string, seen = new Set<string>()): string[] => {
    const known = members.get(id);
    if (known) return known;
    if (seen.has(id)) return [];
    seen.add(id);
    const list = (byGroup.get(id) ?? []).map((i) => i.id);
    for (const child of children.get(id) ?? []) list.push(...membersOf(child, seen));
    members.set(id, list);
    return list;
  };

  const addGroup = (id: string, depth: number) => {
    const group = groups.get(id)!;
    const key = `group:${id}`;
    const open = options.open.has(key);
    const inside = membersOf(id);
    rows.push({
      key,
      kind: "folder",
      depth,
      label: group.name,
      detail: "group",
      selects: inside,
      open,
      count: inside.length,
      group: id,
      hidden: inside.length > 0 && inside.every((m) => options.hidden.has(m)),
    });
    if (!open) return;
    for (const child of children.get(id) ?? []) addGroup(child, depth + 1);
    for (const item of byGroup.get(id) ?? []) rows.push(itemRow(item, depth + 1));
  };
  for (const id of children.get(undefined) ?? []) addGroup(id, 0);

  const byCategory = new Map<string, LayoutItem[]>();
  for (const item of loose) {
    push(byCategory, catalog.get(item.model)?.category ?? "unknown", item);
  }
  for (const [category, items] of [...byCategory].sort(([a], [b]) => a.localeCompare(b))) {
    const key = `category:${category}`;
    const open = options.open.has(key);
    rows.push({
      key,
      kind: "folder",
      depth: 0,
      label: CATEGORY_TITLES[category] ?? "Unknown models",
      detail: "",
      selects: items.map((i) => i.id),
      open,
      count: items.length,
    });
    if (open) for (const item of items) rows.push(itemRow(item, 1));
  }

  const byKind = new Map<string, LayoutMarker[]>();
  for (const marker of layout.markers) push(byKind, marker.kind, marker);
  for (const [kind, markers] of byKind) {
    const key = `markers:${kind}`;
    const open = options.open.has(key);
    rows.push({
      key,
      kind: "folder",
      depth: 0,
      label: `Markers: ${kind}`,
      detail: "",
      selects: markers.map((m) => m.id),
      open,
      count: markers.length,
    });
    if (open)
      for (const marker of [...markers].sort((a, b) =>
        markerLabel(a).localeCompare(markerLabel(b)),
      ))
        rows.push(markerRow(marker, 1));
  }

  // Paths and water (220l).
  for (const [key, label, list] of [
    [
      "paths",
      "Paths",
      layout.paths.map((p) => ({
        id: p.id,
        label: p.from && p.to ? `${p.from} – ${p.to}` : p.id,
        detail: p.style,
      })),
    ],
    ["water", "Water", layout.water.map((w) => ({ id: w.id, label: w.id, detail: w.kind }))],
    // Scatter layers (220m).
    [
      "scatter",
      "Scatter",
      layout.scatter.map((s) => ({
        id: s.id,
        label: s.name,
        detail: `${(s.instances.length / SCATTER_STRIDE).toLocaleString()} copies`,
      })),
    ],
  ] as const) {
    if (list.length === 0) continue;
    const folder = `features:${key}`;
    const open = options.open.has(folder);
    rows.push({
      key: folder,
      kind: "folder",
      depth: 0,
      label,
      detail: "",
      selects: list.map((e) => e.id),
      open,
      count: list.length,
    });
    if (open)
      for (const e of list)
        rows.push({
          key: e.id,
          kind: "feature",
          depth: 1,
          label: e.label,
          detail: e.detail,
          selects: [e.id],
          hidden: options.hidden.has(e.id),
        });
  }
  return rows;
}
