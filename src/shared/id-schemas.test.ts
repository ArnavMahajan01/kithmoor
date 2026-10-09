import { describe, expect, expectTypeOf, it } from "vitest";
import type { NpcId } from "./ids";
import { idSchema } from "./id-schemas";

describe("idSchema", () => {
  const NpcIdSchema = idSchema("npc");

  it("accepts ids with the right prefix and rejects others", () => {
    expect(NpcIdSchema.safeParse("npc:mara").success).toBe(true);
    expect(NpcIdSchema.safeParse("obj:mara").success).toBe(false);
    expect(NpcIdSchema.safeParse("mara").success).toBe(false);
    expect(NpcIdSchema.safeParse(42).success).toBe(false);
  });

  it("types the parsed value as the branded id", () => {
    expectTypeOf(NpcIdSchema.parse("npc:mara")).toEqualTypeOf<NpcId>();
  });
});
