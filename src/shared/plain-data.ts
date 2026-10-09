// Type-level check that a type is plain JSON-style data: no functions, Maps, Sets, Dates, symbols, or bigints.
// World state and saves must survive JSON.stringify -> JSON.parse unchanged.

type NonPlain =
  | ((...args: never[]) => unknown)
  | ReadonlyMap<unknown, unknown>
  | ReadonlySet<unknown>
  | Date
  | symbol
  | bigint;

/** `true` if `T` contains anything that JSON cannot represent; `false` for plain data. */
export type ContainsNonPlain<T> = T extends NonPlain
  ? true
  : T extends string | number | boolean | null | undefined
    ? false
    : T extends readonly (infer Item)[]
      ? ContainsNonPlain<Item>
      : T extends object
        ? true extends { [K in keyof T]-?: ContainsNonPlain<T[K]> }[keyof T]
          ? true
          : false
        : false;
