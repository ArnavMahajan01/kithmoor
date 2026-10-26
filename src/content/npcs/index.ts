import type { NpcProfile } from "@sim/npc-profile";
import { elda } from "./elda";
import { mara } from "./mara";
import { lune } from "./lune";
import { cass } from "./cass";
import { jory } from "./jory";
import { wren } from "./wren";
import { hollis } from "./hollis";
import { bram } from "./bram";
import { pip } from "./pip";
import { tom } from "./tom";

export { ELDA, MARA, TOM, PIP, BRAM, HOLLIS, WREN, JORY, CASS, LUNE } from "./ids";

/** The phase 0 cast. */
export const STARTER_NPCS: readonly NpcProfile[] = [mara, tom, elda];

/** Expanded cast, activated after all profiles and seed hooks are ready. */
export const ALL_NPCS: readonly NpcProfile[] = [
  ...STARTER_NPCS,
  pip,
  bram,
  hollis,
  wren,
  jory,
  cass,
  lune,
];
