// A small, fast, non-secure text hash (cyrb53). Used for cache keys and for spreading words over vector slots.
// The same text always gives the same hash on every machine.

/** 53-bit hash of `text` as a non-negative integer. Time O(L) for L characters, space O(1). */
export function hashNumber(text: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** The same hash as a 14-character lowercase hex string. Time O(L), space O(1). */
export function hashText(text: string): string {
  return hashNumber(text).toString(16).padStart(14, "0");
}
