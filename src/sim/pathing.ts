import type { LocationId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import type { LocationGraph } from "./locations";

// Shortest routes between locations on the location graph. Tile-level movement is the game layer's job.

export interface Route {
  /** Every location visited, starting with `from` and ending with `to`. */
  readonly steps: readonly LocationId[];
  readonly minutes: number;
}

/**
 * Dijkstra's algorithm with a binary min-heap. Ties are broken by location id, so the same graph always gives
 * the same route. Time O((L + E) log E), space O(L + E) for L locations and E edges.
 */
export function findRoute(
  graph: LocationGraph,
  from: LocationId,
  to: LocationId,
): Result<Route, string> {
  if (!graph.locations[from]) return err(`unknown location ${from}`);
  if (!graph.locations[to]) return err(`unknown location ${to}`);

  const best = new Map<LocationId, number>([[from, 0]]);
  const previous = new Map<LocationId, LocationId>();
  const done = new Set<LocationId>();
  const queue: QueueEntry[] = [{ minutes: 0, id: from }];

  for (let entry = popMin(queue); entry; entry = popMin(queue)) {
    const { minutes, id } = entry;
    if (done.has(id)) continue; // a stale entry: a shorter path to `id` was already settled
    done.add(id);
    if (id === to) return ok({ steps: traceSteps(previous, to), minutes });

    for (const neighbor of graph.neighbors[id] ?? []) {
      const next = minutes + neighbor.minutes;
      const known = best.get(neighbor.to);
      if (done.has(neighbor.to) || (known !== undefined && next >= known)) continue;
      best.set(neighbor.to, next);
      previous.set(neighbor.to, id);
      push(queue, { minutes: next, id: neighbor.to });
    }
  }
  return err(`no route from ${from} to ${to}`);
}

function traceSteps(previous: ReadonlyMap<LocationId, LocationId>, to: LocationId): LocationId[] {
  const steps = [to];
  for (let step = previous.get(to); step !== undefined; step = previous.get(step)) steps.push(step);
  return steps.reverse();
}

// Binary min-heap ordered by minutes, then id.

interface QueueEntry {
  readonly minutes: number;
  readonly id: LocationId;
}

function before(a: QueueEntry, b: QueueEntry): boolean {
  return a.minutes < b.minutes || (a.minutes === b.minutes && a.id < b.id);
}

function swap(heap: QueueEntry[], i: number, j: number): void {
  const a = heap[i];
  const b = heap[j];
  if (a === undefined || b === undefined) return;
  heap[i] = b;
  heap[j] = a;
}

/** O(log N). */
function push(heap: QueueEntry[], entry: QueueEntry): void {
  heap.push(entry);
  let i = heap.length - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    const child = heap[i];
    const up = heap[parent];
    if (child === undefined || up === undefined || !before(child, up)) break;
    swap(heap, i, parent);
    i = parent;
  }
}

/** O(log N). */
function popMin(heap: QueueEntry[]): QueueEntry | undefined {
  const top = heap[0];
  const last = heap.pop();
  if (top === undefined || last === undefined || heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = left + 1;
    let smallest = i;
    const l = heap[left];
    const r = heap[right];
    const s = heap[smallest];
    if (l && s && before(l, s)) smallest = left;
    const s2 = heap[smallest];
    if (r && s2 && before(r, s2)) smallest = right;
    if (smallest === i) return top;
    swap(heap, i, smallest);
    i = smallest;
  }
}
