# Shared Helpers (`src/shared/`)

Covers: specs 009–013 (project setup) plus the helpers added during the world model and the brain phase (`hash.ts`). Files in [src/shared/](../../src/shared); each has a `.test.ts` next to it. Last updated: 2026-10-14.

## What it is for

Small, general tools used by almost every other folder. `src/shared` imports nothing from the other folders, so it can never create an import loop.

## Ids ([ids.ts](../../src/shared/ids.ts), [id-schemas.ts](../../src/shared/id-schemas.ts))

Every thing has a text id with a **kind prefix**: `npc:mara`, `obj:rope`, `loc:square`, `evt:12`, plus `fact:`, `mem:`, `conv:`, and `rumor:` (rumors, `rumorId`) for later phases. After the colon: lowercase letters, digits, `_`, `-`.

| Item | What it does |
|---|---|
| `NpcId`, `ObjectId`, `LocationId`, `EventId`, … | **Branded** types: different types though all text, so mixing them up is a compile error |
| `npcId("npc:mara")`, `locationId(...)`, … | Constructors that check the prefix and name; throw a `TypeError` if wrong |
| `isId(prefix, value)` | A check that tells TypeScript the value is that id type |
| `nextId("evt", counters)` | Makes the next runtime id (`evt:1`, `evt:2`, …) and returns `{ id, counters }` with the counter moved on. Pure: never edits `counters` |
| `idSchema("npc")` | The Zod check for one id kind, using the same rules; used by every schema |

Runtime ids come from counters stored in the world, never from random numbers or timestamps.

## `Result` ([result.ts](../../src/shared/result.ts))

`Result<T, E>` is `{ ok: true, value }` or `{ ok: false, error }`. Helpers: `ok(value)`, `err(error)`, `isOk`, `mapResult`. When to use it versus throwing: [01-core-ideas.md](01-core-ideas.md), idea 7.

## Sorting and typed records ([records.ts](../../src/shared/records.ts))

| Function | What it does |
|---|---|
| `compareStrings(a, b)` | Orders text by character code. Same answer on every machine (unlike `localeCompare`, which depends on language settings). Used wherever order matters |
| `sortedKeys(record)` | The keys of a record in sorted order |
| `entriesOf(record)` | Typed `[key, value]` pairs (a thin wrapper that keeps the branded id types) |

## The seeded random generator ([rng.ts](../../src/shared/rng.ts))

Randomness for the simulation, but **repeatable**: the same seed gives the same sequence. `createRng(seed)` returns `{ next, int, pick, state }`; `state()` is four numbers you can save, and `restoreRng(state)` continues from them. Method: the sfc32 generator seeded through splitmix32. The sim never uses `Math.random`. Nothing draws random numbers yet; `createWorld` stores the generator's starting state in `world.rngState`.

## Text hashing ([hash.ts](../../src/shared/hash.ts))

`hashNumber(text)` is a fast 53-bit hash of a text (the cyrb53 algorithm) and `hashText(text)` is the same as 14 hex characters. The same text always gives the same hash on every machine. It is **not secure**; it is used as a cache key and to spread words over vector slots ([embeddings guide](../04-brain/06-embeddings.md)). Added in the brain phase.

## Environment and dev flag ([env.ts](../../src/shared/env.ts))

`loadEnv()` reads configuration (which brain to use, model name, log level) once and checks it with Zod. `isDevBuild()` says whether this is a development/test run or a production build; the snapshot freezing and the tick invariant check key off it.

## Plain-data type check ([plain-data.ts](../../src/shared/plain-data.ts))

`ContainsNonPlain<T>` is a compile-time-only type that is `true` if `T` contains a function, `Map`, `Set`, `Date`, `symbol`, or `bigint` at any depth, and `false` for plain data. It lets a test prove `WorldState` is JSON-safe.

## Exhaustive switches ([assert-never.ts](../../src/shared/assert-never.ts))

`assertNever(value: never)` goes in the `default` branch of a `switch`; if a new variant is added and not handled, the code stops compiling.

## Logger ([logger.ts](../../src/shared/logger.ts))

`createLogger("scope")` gives a leveled logger. `console.*` is a lint error in `src/`; the tools in `tools/` may use `console`.
