import type { MysterySeed } from "@sim/mystery/types";
import { STOLEN_RELIC } from "./stolen-relic";

export { STOLEN_RELIC } from "./stolen-relic";

/** Every mystery, by id. */
export const MYSTERIES: Readonly<Record<string, MysterySeed>> = { [STOLEN_RELIC.id]: STOLEN_RELIC };
