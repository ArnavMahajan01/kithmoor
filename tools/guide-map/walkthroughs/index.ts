import { GAME_FLOW } from "./game-flow";
import { FULL_CAST } from "./full-cast";
import { AUDIO } from "./audio";
import { PERFORMANCE } from "./performance";
import { SAFETY } from "./safety";
import { SETTINGS } from "./settings";
import { SAVES } from "./saves";
import { JOURNAL } from "./journal";
import { INSPECTOR } from "./inspector";
import { DIALOGUE } from "./dialogue";
import { INVENTORY } from "./inventory";
import { OBJECT_RENDERING } from "./object-rendering";
import { UI_FOUNDATION } from "./ui-foundation";
import { HUD } from "./hud";
// Every guide's walkthrough, by guide path (relative to guides/). One file per phase.
import { PLAYER_MOVEMENT } from "./player-movement";
import { NPC_RENDERING } from "./npc-rendering";
import { PLACES_AND_DAYLIGHT } from "./places-and-daylight";
import type { Walkthroughs } from "./types";
import { ACTIONS } from "./actions";
import { BRAIN } from "./brain";
import { BRIDGE } from "./bridge";
import { CONVERSATIONS, PLAYER_IN_SIM } from "./conversations";
import { DECISIONS } from "./decisions";
import { GAME } from "./game";
import { HARNESS } from "./harness";
import { MAPS } from "./maps";
import { MAPS_GAME } from "./maps-game";
import { MAP_EDITOR } from "./map-editor";
import { KNOWLEDGE } from "./knowledge";
import { LOOK } from "./look";
import { MEMORY } from "./memory";
import { MYSTERY } from "./mystery";
import { REFEREE } from "./referee";
import { WORLD_MODEL } from "./world-model";

export const WALKTHROUGHS: Walkthroughs = {
  ...GAME_FLOW,
  ...FULL_CAST,
  ...SAFETY,
  ...PERFORMANCE,
  ...AUDIO,
  ...SETTINGS,
  ...SAVES,
  ...JOURNAL,
  ...INSPECTOR,
  ...INVENTORY,
  ...DIALOGUE,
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
  ...MAPS,
  ...MAPS_GAME,
  ...PLACES_AND_DAYLIGHT,
  ...PLAYER_MOVEMENT,
  ...NPC_RENDERING,
  ...OBJECT_RENDERING,
  ...UI_FOUNDATION,
  ...HUD,
  ...LOOK,
  ...MAP_EDITOR,
};
