import { z } from "zod";

// What a claim turned out to be once code checked it against the knowledge map (claims.ts). Kept in its own file so the
// event schema can name the categories without importing the knowledge code.

/**
 * - `valid`: the speaker knows the fact they asserted;
 * - `hallucinated`: a true fact the speaker does not know;
 * - `lie`: a false statement while the speaker believes the truth it contradicts;
 * - `mistaken`: a false statement the speaker does not know better about;
 * - `unverified`: a claim that matches no known fact at all.
 */
export const CLAIM_CATEGORIES = ["valid", "hallucinated", "lie", "mistaken", "unverified"] as const;
export const ClaimCategorySchema = z.enum(CLAIM_CATEGORIES);
export type ClaimCategory = z.infer<typeof ClaimCategorySchema>;

/** The categories that become rumors (rumors.ts): anything said that the speaker does not actually hold. */
export const RUMOR_CATEGORIES = ["hallucinated", "mistaken", "unverified"] as const;
export const RumorCategorySchema = z.enum(RUMOR_CATEGORIES);
export type RumorCategory = z.infer<typeof RumorCategorySchema>;

/** How many claims of each category have been checked so far (spec 152). */
export const ClaimCountsSchema = z.strictObject({
  valid: z.number().int().nonnegative(),
  hallucinated: z.number().int().nonnegative(),
  lie: z.number().int().nonnegative(),
  mistaken: z.number().int().nonnegative(),
  unverified: z.number().int().nonnegative(),
});
export type ClaimCounts = Readonly<Record<ClaimCategory, number>>;

export function emptyClaimCounts(): ClaimCounts {
  return { valid: 0, hallucinated: 0, lie: 0, mistaken: 0, unverified: 0 };
}
