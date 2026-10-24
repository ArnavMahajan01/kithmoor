/** Main-thread game intents. No scene objects or simulation state cross this port. */
export interface GameFlowActions {
  readonly newGame: () => void;
  readonly title: () => void;
}
