// Stable ordering and typed access for id-keyed records, so sim code never depends on insertion order.

/** Orders strings by UTF-16 code unit. Unlike `localeCompare`, it gives the same answer on every machine. */
export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** The keys of a record in sorted order. Time O(N log N), space O(N). */
export function sortedKeys<K extends string>(record: Readonly<Partial<Record<K, unknown>>>): K[] {
  return (Object.keys(record) as K[]).sort(compareStrings);
}

/** The entries of a record, typed by key. Order is insertion order; sort if the order matters. */
export function entriesOf<K extends string, V>(record: Readonly<Record<K, V>>): [K, V][] {
  return Object.entries(record) as [K, V][];
}
