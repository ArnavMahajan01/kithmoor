// Every guide's walkthrough, by guide path (relative to guides/). One file per phase.
import type { Walkthroughs } from "./types";
import { ACTIONS } from "./actions";
import { BRAIN } from "./brain";
import { BRIDGE } from "./bridge";
import { CONVERSATIONS, PLAYER_IN_SIM } from "./conversations";
import { DECISIONS } from "./decisions";
import { GAME } from "./game";
import { HARNESS } from "./harness";
import { KNOWLEDGE } from "./knowledge";
import { MEMORY } from "./memory";
import { MYSTERY } from "./mystery";
import { REFEREE } from "./referee";
import { WORLD_MODEL } from "./world-model";

export const WALKTHROUGHS: Walkthroughs = {
  ...WORLD_MODEL,
  ...ACTIONS,
  ...BRAIN,
  ...DECISIONS,
  ...REFEREE,
  ...MEMORY,
  ...KNOWLEDGE,
  ...CONVERSATIONS,
  ...PLAYER_IN_SIM,
  ...MYSTERY,
  ...HARNESS,
  ...BRIDGE,
  ...GAME,
};
