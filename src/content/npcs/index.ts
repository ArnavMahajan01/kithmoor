import type { NpcProfile } from "@sim/npc-profile";
import { elda } from "./elda";
import { mara } from "./mara";
import { tom } from "./tom";

export { ELDA, MARA, TOM } from "./ids";

/** The phase 0 cast. */
export const STARTER_NPCS: readonly NpcProfile[] = [mara, tom, elda];
