// Every change the editor makes is a command (specs 220e–220h; the `map-editor` skill): a label and two patches, the
// entries as they were and as they become. Doing applies `after`, undoing applies `before`, so every kind of edit
// (move, rename, add, delete, paint) undoes the same way. Pure: plain layout data in, new layout data out.
import type {
  LayoutGroup,
  LayoutGround,
  LayoutItem,
  LayoutMarker,
  LayoutPath,
  LayoutScatter,
  LayoutWater,
  MapLayout,
} from "@game/map/layout";
import type { GroundData, GroundRegion } from "@game/map/ground";

/** Entries by id: a value replaces or adds the entry, null removes it. */
export type SectionPatch<T> = ReadonlyMap<string, T | null>;

export interface Patch {
  readonly items?: SectionPatch<LayoutItem>;
  readonly groups?: SectionPatch<LayoutGroup>;
  readonly markers?: SectionPatch<LayoutMarker>;
  readonly paths?: SectionPatch<LayoutPath>;
  readonly water?: SectionPatch<LayoutWater>;
  readonly scatter?: SectionPatch<LayoutScatter>;
  /** The ground: a value replaces it, null removes it, undefined leaves it. */
  readonly ground?: LayoutGround | null;
  /**
   * Where entries that come back stood in their list (an undone delete): id -> index, by section. Without it they go
   * at the end, and a delete undone would move lines in the file.
   */
  readonly order?: Partial<Record<Section, ReadonlyMap<string, number>>>;
}

/**
 * A change to the ground's heights and paint (220k), which live beside the layout, not in it: a rectangle of grid
 * points as it was and as it becomes, or the whole ground replaced (added, removed, resized).
 */
export type GroundEdit =
  | {
      readonly kind: "region";
      readonly region: GroundRegion;
      readonly before: { readonly heights: Float32Array; readonly paint: Uint8Array };
      readonly after: { readonly heights: Float32Array; readonly paint: Uint8Array };
    }
  | {
      readonly kind: "replace";
      readonly before: GroundData | null;
      readonly after: GroundData | null;
    };

export interface Command {
  readonly label: string;
  readonly before: Patch;
  readonly after: Patch;
  readonly ground?: GroundEdit;
}

export const SECTIONS = ["items", "groups", "markers", "paths", "water", "scatter"] as const;
export type Section = (typeof SECTIONS)[number];

type Entry = { readonly id: string };

/** A section with a patch applied: replaced entries keep their place, new ones go at the end. Time O(N + P). */
function patchSection<T extends Entry>(
  list: readonly T[],
  patch: SectionPatch<T> | undefined,
  order: ReadonlyMap<string, number> | undefined,
): T[] {
  if (!patch || patch.size === 0) return list as T[];
  const out: T[] = [];
  const seen = new Set<string>();
  for (const entry of list) {
    seen.add(entry.id);
    const next = patch.get(entry.id);
    if (next === undefined) out.push(entry);
    else if (next !== null) out.push(next);
  }
  const placed: [number, T][] = [];
  for (const [id, next] of patch) {
    if (next === null || seen.has(id)) continue;
    const at = order?.get(id);
    if (at === undefined) out.push(next);
    else placed.push([at, next]);
  }
  // Back where they were, lowest index first, so each lands before the entries that followed it.
  placed.sort((a, b) => a[0] - b[0]);
  for (const [at, next] of placed) out.splice(Math.min(at, out.length), 0, next);
  return out;
}

/** The layout with a patch applied. Untouched sections are the same arrays (so views can skip them). Time O(N + P). */
export function applyPatch(layout: MapLayout, patch: Patch): MapLayout {
  const next: MapLayout = {
    ...layout,
    items: patchSection(layout.items, patch.items, patch.order?.items),
    groups: patchSection(layout.groups, patch.groups, patch.order?.groups),
    markers: patchSection(layout.markers, patch.markers, patch.order?.markers),
    paths: patchSection(layout.paths, patch.paths, patch.order?.paths),
    water: patchSection(layout.water, patch.water, patch.order?.water),
    scatter: patchSection(layout.scatter, patch.scatter, patch.order?.scatter),
  };
  if (patch.ground === null) delete (next as { ground?: LayoutGround }).ground;
  else if (patch.ground !== undefined) next.ground = patch.ground;
  return next;
}

export interface Changes {
  readonly items?: readonly LayoutItem[];
  readonly groups?: readonly LayoutGroup[];
  readonly markers?: readonly LayoutMarker[];
  readonly paths?: readonly LayoutPath[];
  readonly water?: readonly LayoutWater[];
  readonly scatter?: readonly LayoutScatter[];
  /** Ids to remove, from whichever section has them. */
  readonly remove?: readonly string[];
  readonly ground?: LayoutGround | null;
}

/**
 * A command that puts these entries in (added or replaced) and removes these ids, with `before` taken from the
 * current layout so it undoes exactly. Time O(N + C) for N entries in the layout and C changes.
 */
export function changeCommand(layout: MapLayout, label: string, changes: Changes): Command {
  const before: Record<string, Map<string, unknown>> = {};
  const after: Record<string, Map<string, unknown>> = {};
  const removing = new Set(changes.remove ?? []);
  const order: Partial<Record<Section, Map<string, number>>> = {};
  for (const section of SECTIONS) {
    const list = layout[section] as readonly Entry[];
    const current = new Map<string, Entry>(list.map((e) => [e.id, e]));
    const index = removing.size > 0 ? new Map(list.map((e, i) => [e.id, i])) : null;
    const b = new Map<string, unknown>();
    const a = new Map<string, unknown>();
    for (const entry of (changes[section] ?? []) as readonly Entry[]) {
      b.set(entry.id, current.get(entry.id) ?? null);
      a.set(entry.id, entry);
    }
    for (const id of removing) {
      const old = current.get(id);
      if (old) {
        b.set(id, old);
        a.set(id, null);
        (order[section] ??= new Map()).set(id, index!.get(id)!);
      }
    }
    if (a.size > 0) {
      before[section] = b;
      after[section] = a;
    }
  }
  const ground =
    changes.ground === undefined
      ? {}
      : { before: { ground: layout.ground ?? null }, after: { ground: changes.ground } };
  return {
    label,
    before: {
      ...(before as Patch),
      ...(ground.before ?? {}),
      ...(Object.keys(order).length > 0 ? { order } : {}),
    },
    after: { ...(after as Patch), ...(ground.after ?? {}) },
  };
}

/** Whether a command changes nothing (so it isn't worth a history entry). */
export function isEmptyCommand(command: Command): boolean {
  const sections = SECTIONS.some((s) => (command.after[s]?.size ?? 0) > 0);
  return !sections && command.after.ground === undefined && command.ground === undefined;
}

/**
 * One command doing both: `first` then `second` (for merging the steps of one drag or one brush stroke). Time O(P).
 */
export function mergeCommands(first: Command, second: Command, label = second.label): Command {
  const before: Record<string, Map<string, unknown>> = {};
  const after: Record<string, Map<string, unknown>> = {};
  for (const section of SECTIONS) {
    const b = new Map<string, unknown>(first.before[section] ?? []);
    for (const [id, value] of second.before[section] ?? []) if (!b.has(id)) b.set(id, value);
    const a = new Map<string, unknown>(first.after[section] ?? []);
    for (const [id, value] of second.after[section] ?? []) a.set(id, value);
    if (a.size > 0) {
      before[section] = b;
      after[section] = a;
    }
  }
  const groundBefore =
    first.before.ground !== undefined ? first.before.ground : second.before.ground;
  const groundAfter = second.after.ground !== undefined ? second.after.ground : first.after.ground;
  // Ground edits aren't merged (a brush stroke is one command already); keep the later one.
  const ground = second.ground ?? first.ground;
  return {
    label,
    before: {
      ...(before as Patch),
      ...(groundBefore === undefined ? {} : { ground: groundBefore }),
      ...mergedOrder(first, second),
    },
    after: { ...(after as Patch), ...(groundAfter === undefined ? {} : { ground: groundAfter }) },
    ...(ground ? { ground } : {}),
  };
}

/** Where removed entries stood: the first command's record wins (it saw the list before the second). */
function mergedOrder(first: Command, second: Command): Pick<Patch, "order"> {
  if (!first.before.order && !second.before.order) return {};
  const order: Partial<Record<Section, Map<string, number>>> = {};
  for (const section of SECTIONS) {
    const merged = new Map<string, number>(second.before.order?.[section] ?? []);
    for (const [id, at] of first.before.order?.[section] ?? []) merged.set(id, at);
    if (merged.size > 0) order[section] = merged;
  }
  return { order };
}

/** The ids a command touches, in every section. */
export function touchedIds(command: Command): Set<string> {
  const ids = new Set<string>();
  for (const section of SECTIONS)
    for (const id of command.after[section]?.keys() ?? []) ids.add(id);
  return ids;
}
