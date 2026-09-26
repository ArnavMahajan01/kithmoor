// Seeded, deterministic randomness for the simulation (sfc32, seeded through splitmix32).
// The sim never uses Math.random; it receives an Rng explicitly and saves `state()` with the world.

export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [min, max], both inclusive. */
  int(min: number, max: number): number;
  /** One element of a non-empty array. */
  pick<T>(items: readonly T[]): T;
  /** Snapshot of the internal state; pass it to `restoreRng` to continue the same sequence. */
  state(): number[];
}

const STATE_WORDS = 4;
const WARMUP_ROUNDS = 12;

function splitmix32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    return (z ^ (z >>> 15)) >>> 0;
  };
}

function sfc32(initial: readonly number[]): Rng {
  let [a = 0, b = 0, c = 0, d = 0] = initial;

  const nextUint32 = (): number => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return t >>> 0;
  };

  const next = (): number => nextUint32() / 0x1_0000_0000;

  return {
    next,
    int(min, max) {
      if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
        throw new RangeError(`int(${min}, ${max}): bounds must be integers with min <= max`);
      }
      return min + Math.floor(next() * (max - min + 1));
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) throw new RangeError("pick() needs a non-empty array");
      return items[Math.floor(next() * items.length)] as T;
    },
    state() {
      return [a >>> 0, b >>> 0, c >>> 0, d >>> 0];
    },
  };
}

export function createRng(seed: number): Rng {
  const seedWord = splitmix32(seed);
  const rng = sfc32(Array.from({ length: STATE_WORDS }, seedWord));
  for (let i = 0; i < WARMUP_ROUNDS; i++) rng.next();
  return rng;
}

export function restoreRng(state: readonly number[]): Rng {
  const valid =
    state.length === STATE_WORDS &&
    state.every((word) => Number.isInteger(word) && word >= 0 && word <= 0xffff_ffff);
  if (!valid) throw new RangeError(`RNG state must be ${STATE_WORDS} unsigned 32-bit integers`);
  return sfc32(state);
}
