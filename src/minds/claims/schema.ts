import { z } from "zod";
import type { FactId } from "@shared/ids";
import { FACT_STATEMENT_MAX_CHARS } from "@sim/knowledge/facts";

// The exact JSON the claim-extraction call returns (spec 146): which of the offered facts a line of speech asserts.
// The fact ids the model may use are the candidates offered in that prompt and nothing else, so the schema is built
// per call from the candidate list: a made-up id fails validation (and gets the one retry) instead of reaching code.

/** The most claims taken from one line. */
export const CLAIMS_MAX = 3;

/**
 * The reply schema for one call: up to `CLAIMS_MAX` claims, each naming one of `candidates` or null, the claim in
 * words, and how sure the model is (0–1). With no candidates, every claim must be null. O(C) for C candidates.
 */
export function claimSchemaFor(candidates: readonly FactId[]) {
  const ids = [...new Set<string>(candidates)];
  const [first, ...rest] = ids;
  const factIdSchema = first === undefined ? z.null() : z.enum([first, ...rest]).nullable();
  return z.strictObject({
    claims: z
      .array(
        z.strictObject({
          factId: factIdSchema.describe(
            "the id of the fact this claim states, or null if none fits",
          ),
          statement: z
            .string()
            .trim()
            .min(1)
            .max(FACT_STATEMENT_MAX_CHARS)
            .describe("what the speaker claims, in one short sentence"),
          confidence: z.number().min(0).max(1).describe("how sure you are, from 0 to 1"),
        }),
      )
      .max(CLAIMS_MAX)
      .describe("the claims about the world in the line; empty if it makes none"),
  });
}

export type ClaimReply = z.infer<ReturnType<typeof claimSchemaFor>>;
