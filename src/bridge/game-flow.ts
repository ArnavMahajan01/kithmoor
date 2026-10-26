import type { SaveSlot } from "@persistence/save-slot";
/** Main-thread game intents. No scene objects or simulation state cross this port. */
export interface GameFlowActions {
  readonly newGame: () => void;
  readonly title: () => void;
  readonly continueGame?: ((slot: SaveSlot) => void) | undefined;
  /** Only a desktop host supplies this callback. */
  readonly quit?: (() => void) | undefined;
}
