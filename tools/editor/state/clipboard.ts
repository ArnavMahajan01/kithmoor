// Copy, paste, duplicate, delete, groups and arrays (spec 220h). Pure: they work out the entries a command puts in
// or takes out; the app runs that as one undoable command. Pasted things get fresh ids so nothing collides.
import {
  parseLayout,
  type LayoutGroup,
  type LayoutItem,
  type LayoutMarker,
  type LayoutScatter,
  SCATTER_STRIDE,
  type MapLayout,
} from "@game/map/layout";
import type { Changes } from "./commands";
import { groupChildren, omit } from "./selectors";

export const CLIPBOARD_TAG = "kithmoor-layout-clipboard";

export interface ClipboardPayload {
  readonly tag: typeof CLIPBOARD_TAG;
  readonly items: readonly LayoutItem[];
  readonly markers: readonly LayoutMarker[];
  readonly groups: readonly LayoutGroup[];
  readonly scatter?: readonly LayoutScatter[];
}

/** A fresh id from a base: its trailing number dropped, then the smallest unused `-<n>`. Adds it to `taken`. */
export function freshId(base: string, taken: Set<string>): string {
  const stem = base.replace(/-\d+$/, "") || "entry";
  for (let n = 1; ; n += 1) {
    const id = `${stem}-${n}`;
    if (!taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
}

/** Every id in a layout, as a set to take fresh ids from. Time O(N). */
export function takenIds(layout: MapLayout): Set<string> {
  const taken = new Set<string>();
  for (const list of [
    layout.items,
    layout.markers,
    layout.groups,
    layout.paths,
    layout.water,
    layout.scatter,
  ])
    for (const e of list) taken.add(e.id);
  return taken;
}

/**
 * What a copy of these ids holds: the items and markers, and the groups every one of whose items is copied too (so a
 * copied building stays one). Items in a group that isn't copied whole lose it. Time O(N + G).
 */
export function copySelection(layout: MapLayout, ids: readonly string[]): ClipboardPayload {
  const picked = new Set(ids);
  const items = layout.items.filter((i) => picked.has(i.id));
  const members = new Map<string, number>();
  for (const i of layout.items) if (i.group) members.set(i.group, (members.get(i.group) ?? 0) + 1);
  const copied = new Map<string, number>();
  for (const i of items) if (i.group) copied.set(i.group, (copied.get(i.group) ?? 0) + 1);
  const whole = new Set([...copied].filter(([g, n]) => members.get(g) === n).map(([g]) => g));
  const groups = layout.groups
    .filter((g) => whole.has(g.id))
    .map((g) => (g.parent && whole.has(g.parent) ? g : omit(g, "parent")));
  const markerIds = new Set(ids),
    scatterIds = new Set(ids);
  for (const g of groups) {
    g.prefab?.members?.markers.forEach((id) => markerIds.add(id));
    g.prefab?.members?.scatter.forEach((id) => scatterIds.add(id));
  }
  return {
    tag: CLIPBOARD_TAG,
    scatter: layout.scatter.filter((s) => scatterIds.has(s.id)),
    items: items.map((i) => (!i.group || whole.has(i.group) ? i : omit(i, "group"))),
    markers: layout.markers.filter((m) => markerIds.has(m.id)),
    groups,
  };
}

/** A clipboard's text back as a payload, or null if it isn't one (checked by the layout schema). */
export function parseClipboard(text: string): ClipboardPayload | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  if (
    typeof json !== "object" ||
    json === null ||
    (json as { tag?: unknown }).tag !== CLIPBOARD_TAG
  )
    return null;
  const raw = json as { items?: unknown; markers?: unknown; groups?: unknown; scatter?: unknown };
  const parsed = parseLayout({
    version: 1,
    name: "clipboard",
    items: raw.items,
    markers: raw.markers,
    groups: raw.groups,
    scatter: raw.scatter,
  });
  if (!parsed.ok) return null;
  return {
    tag: CLIPBOARD_TAG,
    items: parsed.value.items,
    markers: parsed.value.markers,
    groups: parsed.value.groups,
    scatter: parsed.value.scatter,
  };
}

/**
 * A payload placed into a layout, moved by (dx, dz), with fresh ids for everything (and group links following them).
 * Returns the changes and the new ids (to select). Time O(N + P).
 */
export function pasteChanges(
  layout: MapLayout,
  payload: ClipboardPayload,
  offset: readonly [number, number],
): { changes: Changes; ids: string[] } {
  const taken = takenIds(layout);
  const groupIds = new Map(payload.groups.map((g) => [g.id, freshId(g.id, taken)]));
  const existingGroups = new Set(layout.groups.map((g) => g.id));
  const itemIds = new Map(payload.items.map((i) => [i.id, freshId(i.id, taken)]));
  const markerIds = new Map(payload.markers.map((m) => [m.id, freshId(m.id, taken)]));
  const scatterIds = new Map((payload.scatter ?? []).map((s) => [s.id, freshId(s.id, taken)]));
  const move = (p: readonly [number, number, number]): [number, number, number] => [
    Math.round((p[0] + offset[0]) * 1000) / 1000,
    p[1],
    Math.round((p[2] + offset[1]) * 1000) / 1000,
  ];
  const groups = payload.groups.map((g) => {
    const next: LayoutGroup = { ...g, id: groupIds.get(g.id)! };
    if (g.parent) next.parent = groupIds.get(g.parent) ?? g.parent;
    if (g.prefab)
      next.prefab = {
        ...g.prefab,
        instance: next.id,
        ...(g.prefab.position ? { position: move(g.prefab.position) } : {}),
        ...(g.prefab.anchor
          ? {
              anchor: {
                ...g.prefab.anchor,
                id: itemIds.get(g.prefab.anchor.id) ?? g.prefab.anchor.id,
              },
            }
          : {}),
        ...(g.prefab.members
          ? {
              members: {
                markers: g.prefab.members.markers.flatMap((id) =>
                  markerIds.has(id) ? [markerIds.get(id)!] : [],
                ),
                scatter: g.prefab.members.scatter.flatMap((id) =>
                  scatterIds.has(id) ? [scatterIds.get(id)!] : [],
                ),
              },
            }
          : {}),
      };
    return next;
  });
  const items = payload.items.map((i) => {
    const next: LayoutItem = { ...i, id: itemIds.get(i.id)!, position: move(i.position) };
    const group =
      i.group && (groupIds.get(i.group) ?? (existingGroups.has(i.group) ? i.group : undefined));
    if (i.prefab) {
      const instance = groupIds.get(i.prefab.instance);
      if (instance) next.prefab = { ...i.prefab, instance };
      else delete next.prefab;
    }
    if (group) next.group = group;
    else delete next.group;
    return next;
  });
  const markers = payload.markers.map((m) => ({
    ...m,
    id: markerIds.get(m.id)!,
    position: move(m.position),
  }));
  const scatter = (payload.scatter ?? []).map((s) => {
    const instances = [...s.instances];
    for (let o = 0; o < instances.length; o += SCATTER_STRIDE) {
      instances[o + 1]! += offset[0];
      instances[o + 3]! += offset[1];
    }
    return { ...s, id: scatterIds.get(s.id)!, instances };
  });
  return {
    changes: { items, markers, groups, scatter },
    ids: [...items.map((i) => i.id), ...markers.map((m) => m.id), ...scatter.map((s) => s.id)],
  };
}

/** Removing these ids, and any group left with nothing in it. Time O(N + G). */
export function deleteChanges(layout: MapLayout, ids: readonly string[]): Changes {
  const gone = new Set(ids);
  const remaining = new Map<string, number>();
  for (const i of layout.items)
    if (i.group && !gone.has(i.id)) remaining.set(i.group, (remaining.get(i.group) ?? 0) + 1);
  const children = groupChildren(layout);
  const emptied = layout.groups
    .filter(
      (g) =>
        !remaining.has(g.id) &&
        !children.get(g.id)?.length &&
        layout.items.some((i) => i.group === g.id),
    )
    .map((g) => g.id);
  const members = layout.groups
    .filter((g) => g.prefab && emptied.includes(g.id))
    .flatMap((g) => [...(g.prefab!.members?.markers ?? []), ...(g.prefab!.members?.scatter ?? [])]);
  return { remove: [...ids, ...emptied, ...members] };
}

/**
 * A new group (moving as one) holding these items, inside the group they all share, if they share one.
 * Time O(N + G).
 */
export function groupChanges(
  layout: MapLayout,
  ids: readonly string[],
  name: string,
): { changes: Changes; group: string } {
  const picked = new Set(ids);
  const items = layout.items.filter((i) => picked.has(i.id));
  const parents = new Set(items.map((i) => i.group));
  const parent = parents.size === 1 ? [...parents][0] : undefined;
  const id = freshId(
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "group",
    takenIds(layout),
  );
  const group: LayoutGroup = { id, name, together: true, ...(parent ? { parent } : {}) };
  return {
    changes: { groups: [group], items: items.map((i) => ({ ...i, group: id })) },
    group: id,
  };
}

/** These items taken out of their groups (into each group's parent); groups left empty are removed. Time O(N + G). */
export function ungroupChanges(layout: MapLayout, ids: readonly string[]): Changes {
  const picked = new Set(ids);
  const groups = new Map(layout.groups.map((g) => [g.id, g]));
  const items = layout.items
    .filter((i) => picked.has(i.id) && i.group)
    .map((i) => {
      const parent = groups.get(i.group!)?.parent;
      const next: LayoutItem = { ...i };
      if (parent) next.group = parent;
      else delete next.group;
      return next;
    });
  const left = new Map<string, number>();
  for (const i of layout.items)
    if (i.group && !picked.has(i.id)) left.set(i.group, (left.get(i.group) ?? 0) + 1);
  const children = groupChildren(layout);
  const touched = new Set(
    layout.items.filter((i) => picked.has(i.id) && i.group).map((i) => i.group!),
  );
  const emptied = [...touched].filter((g) => !left.has(g) && !children.get(g)?.length);
  return { items, remove: emptied };
}

/** `count` copies of the items, each one `step` (x, z metres) further on than the last. Time O(C·N). */
export function arrayChanges(
  layout: MapLayout,
  ids: readonly string[],
  count: number,
  step: readonly [number, number],
): { changes: Changes; ids: string[] } {
  const payload = copySelection(layout, ids);
  const all: LayoutItem[] = [];
  const markers: LayoutMarker[] = [];
  const groups: LayoutGroup[] = [];
  const scatter: LayoutScatter[] = [];
  const newIds: string[] = [];
  let working = layout;
  for (let n = 1; n <= count; n += 1) {
    const { changes, ids: made } = pasteChanges(working, payload, [step[0] * n, step[1] * n]);
    all.push(...(changes.items ?? []));
    markers.push(...(changes.markers ?? []));
    groups.push(...(changes.groups ?? []));
    scatter.push(...(changes.scatter ?? []));
    newIds.push(...made);
    // Later copies must not reuse the ids just made.
    working = {
      ...working,
      items: [...working.items, ...(changes.items ?? [])],
      markers: [...working.markers, ...(changes.markers ?? [])],
      groups: [...working.groups, ...(changes.groups ?? [])],
      scatter: [...working.scatter, ...(changes.scatter ?? [])],
    };
  }
  return { changes: { items: all, markers, groups, scatter }, ids: newIds };
}

/**
 * The ids a click in the view selects: an item in a group that moves as one brings the whole outermost such group,
 * unless the group has been entered (double-click). Time O(N + G).
 */
export function expandTogether(
  layout: MapLayout,
  ids: readonly string[],
  entered: ReadonlySet<string>,
): string[] {
  const groups = new Map(layout.groups.map((g) => [g.id, g]));
  const outermost = (group: string | undefined): string | undefined => {
    let found: string | undefined;
    for (
      let g = group, steps = 0;
      g && steps <= groups.size;
      g = groups.get(g)?.parent, steps += 1
    ) {
      const entry = groups.get(g);
      if (entry?.together && !entered.has(g)) found = g;
    }
    return found;
  };
  const byId = new Map(layout.items.map((i) => [i.id, i]));
  const children = groupChildren(layout);
  const tops = new Set<string>();
  const out = new Set<string>();
  for (const id of ids) {
    const top = outermost(byId.get(id)?.group);
    if (top) tops.add(top);
    else out.add(id);
  }
  // Every group inside the chosen ones, then their items.
  const wanted = new Set<string>();
  const stack = [...tops];
  while (stack.length > 0) {
    const g = stack.pop()!;
    if (wanted.has(g)) continue;
    wanted.add(g);
    stack.push(...(children.get(g) ?? []));
  }
  for (const i of layout.items) if (i.group && wanted.has(i.group)) out.add(i.id);
  return [...out];
}
