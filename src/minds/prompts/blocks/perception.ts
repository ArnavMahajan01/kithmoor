import type { Perception } from "@sim/perception";
import { renderPerception, type NameLookup } from "@sim/perception-text";
import { block } from "../helpers";

// What the villager sees and hears right now. The text itself comes from the sim (`renderPerception`), which always
// prints the "People here" and "Things here" lines, saying "nobody" and "nothing notable" when they are empty.

/** Below this energy at night, the villager is told it is late and they are tired. */
export const LATE_ENERGY_BELOW = 40;

/** Shown at night to a tired villager, so sleeping is something they notice, not something code forces. */
export const LATE_AND_TIRED_LINE = "It is late; you are tired.";

/** The perception as a prompt section. At night, a tired villager also gets `LATE_AND_TIRED_LINE`. O(size of the perception). */
export function perceptionBlock(perception: Perception, names: NameLookup): string {
  const late = perception.timeOfDay === "night" && perception.self.energy < LATE_ENERGY_BELOW;
  return block("What is around you", [
    renderPerception(perception, names),
    late ? LATE_AND_TIRED_LINE : "",
  ]);
}
