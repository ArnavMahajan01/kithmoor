import { z } from "zod";
import { ALL_NPCS } from "@content/npcs";
import { buildNames } from "@sim/perception-text";
import { endingSummary } from "@sim/mystery/ending";
import type { WorldState } from "@sim/world";
export const EndingViewSchema = z.strictObject({
  summary: z.string(),
  days: z.number().int().positive(),
  clues: z.number().int().nonnegative(),
  liesUncovered: z.number().int().nonnegative(),
});
export type EndingView = z.infer<typeof EndingViewSchema>;
/** Reveal the code-built ending only after a final outcome. Time/space O(world size). */
export function buildEndingView(world: WorldState): EndingView | null {
  if (world.outcome === null) return null;
  return {
    summary: endingSummary(world, buildNames(world, ALL_NPCS)),
    days: world.time.day,
    clues: world.journal.clues.reduce(
      (count, clue) => count + (world.facts[clue.factId]?.truth ? 1 : 0),
      0,
    ),
    liesUncovered: world.lies.filter((lie) => lie.listener === "player" && lie.discovered).length,
  };
}
