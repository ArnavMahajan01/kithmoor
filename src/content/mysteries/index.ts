import type { MysterySeed } from "@sim/mystery/types";
import { STOLEN_RELIC, STOLEN_RELIC_FULL } from "./stolen-relic";

export { STOLEN_RELIC, STOLEN_RELIC_FULL } from "./stolen-relic";

/** Every mystery, by id. */
export const MYSTERIES: Readonly<Record<string, MysterySeed>> = { [STOLEN_RELIC.id]: STOLEN_RELIC };

/** Expanded witness set, selected only with the full cast. */
export const FULL_MYSTERIES: Readonly<Record<string, MysterySeed>> = {
  [STOLEN_RELIC_FULL.id]: STOLEN_RELIC_FULL,
};
