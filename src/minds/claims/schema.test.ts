import { describe, expect, it } from "vitest";
import { toJsonSchema } from "@brain/schema";
import { HAD_RELIC, TOM_OWES } from "@sim/knowledge/test-support";
import { CLAIMS_MAX, claimSchemaFor } from "./schema";

const claim = (factId: string | null) => ({
  factId,
  statement: "Something happened.",
  confidence: 0.8,
});

describe("claimSchemaFor (spec 146)", () => {
  const schema = claimSchemaFor([HAD_RELIC.id, TOM_OWES.id]);

  it("accepts candidate ids and null", () => {
    expect(schema.safeParse({ claims: [claim(HAD_RELIC.id), claim(null)] }).success).toBe(true);
    expect(schema.safeParse({ claims: [] }).success).toBe(true);
  });

  it("rejects an id that was not offered", () => {
    expect(schema.safeParse({ claims: [claim("fact:lantern-at-well")] }).success).toBe(false);
    expect(schema.safeParse({ claims: [claim("Mara had the relic")] }).success).toBe(false);
  });

  it(`takes at most ${CLAIMS_MAX} claims, with confidence 0–1 and a statement`, () => {
    expect(
      schema.safeParse({ claims: [claim(null), claim(null), claim(null), claim(null)] }).success,
    ).toBe(false);
    expect(schema.safeParse({ claims: [{ ...claim(null), confidence: 1.5 }] }).success).toBe(false);
    expect(schema.safeParse({ claims: [{ ...claim(null), statement: " " }] }).success).toBe(false);
    expect(schema.safeParse({ claims: [{ ...claim(null), extra: true }] }).success).toBe(false);
  });

  it("builds the enum from the candidate list", () => {
    const json = JSON.stringify(toJsonSchema(schema));
    expect(json).toContain(`"enum":["${HAD_RELIC.id}","${TOM_OWES.id}"]`);
  });

  it("with no candidates, only null is allowed", () => {
    const none = claimSchemaFor([]);
    expect(none.safeParse({ claims: [claim(null)] }).success).toBe(true);
    expect(none.safeParse({ claims: [claim(HAD_RELIC.id)] }).success).toBe(false);
    expect(() => toJsonSchema(none)).not.toThrow();
  });
});
