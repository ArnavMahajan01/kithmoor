import { z } from "zod";
export const FILTER_CATEGORIES = [
  "hate",
  "explicit",
  "harm",
  "moderation-unavailable",
  "content",
  "other",
] as const;
export const FilterCategorySchema = z.enum(FILTER_CATEGORIES);
export const FilterDirectionSchema = z.enum(["input", "output"]);
export type FilterCategory = z.infer<typeof FilterCategorySchema>;
export type FilterDirection = z.infer<typeof FilterDirectionSchema>;
export type FilterCounterKey = `blocked_${FilterDirection}_${FilterCategory}`;
export const FILTER_COUNTER_KEYS: readonly FilterCounterKey[] = ["input", "output"].flatMap(
  (direction) =>
    FILTER_CATEGORIES.map((category) => `blocked_${direction}_${category}` as FilterCounterKey),
);
export const FilterCountsSchema = z.strictObject({
  input: z.partialRecord(FilterCategorySchema, z.number().int().nonnegative()),
  output: z.partialRecord(FilterCategorySchema, z.number().int().nonnegative()),
});
export type FilterCounts = z.infer<typeof FilterCountsSchema>;
/** Fixed-size extraction. Absent counters mean zero; no rejected text is retained. */
export function filterCounts(
  counters: Readonly<Partial<Record<FilterCounterKey, number>>>,
): FilterCounts {
  const result: FilterCounts = { input: {}, output: {} };
  for (const direction of ["input", "output"] as const)
    for (const category of FILTER_CATEGORIES) {
      const count = counters[`blocked_${direction}_${category}`];
      if (count) result[direction][category] = count;
    }
  return result;
}
