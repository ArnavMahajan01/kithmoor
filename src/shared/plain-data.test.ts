import { describe, expectTypeOf, it } from "vitest";
import type { ContainsNonPlain } from "./plain-data";
import type { NpcId } from "./ids";

interface Plain {
  readonly name: string;
  readonly ids: readonly NpcId[];
  readonly nested: { readonly count: number; readonly note: string | null };
  readonly byId: Readonly<Record<NpcId, { readonly hp: number }>>;
  readonly maybe?: number;
}

describe("ContainsNonPlain", () => {
  it("is false for plain data, including branded ids and id-keyed records", () => {
    expectTypeOf<ContainsNonPlain<Plain>>().toEqualTypeOf<false>();
  });

  it("is true for functions, Maps, Sets, Dates, symbols, and bigints, however deep", () => {
    expectTypeOf<ContainsNonPlain<{ run: () => void }>>().toEqualTypeOf<true>();
    expectTypeOf<ContainsNonPlain<{ a: { b: Map<string, number> } }>>().toEqualTypeOf<true>();
    expectTypeOf<ContainsNonPlain<{ list: Set<string>[] }>>().toEqualTypeOf<true>();
    expectTypeOf<ContainsNonPlain<{ when: Date }>>().toEqualTypeOf<true>();
    expectTypeOf<ContainsNonPlain<{ s: symbol }>>().toEqualTypeOf<true>();
    expectTypeOf<ContainsNonPlain<{ n: bigint }>>().toEqualTypeOf<true>();
    expectTypeOf<
      ContainsNonPlain<{ byId: Readonly<Record<NpcId, Map<string, number>>> }>
    >().toEqualTypeOf<true>();
  });

  it("compiles", () => {
    // Only the type-level assertions above matter; this keeps the file a valid test.
  });
});
