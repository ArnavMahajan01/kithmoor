import { newGameOptions } from "@bridge/new-game";
import type { GameContext } from "./game-state";
/** Installs a checked start configuration without mutating a running simulation. */
export function beginNewGame(context: GameContext, seed: number): void {
  try {
    const options = newGameOptions(seed);
    context.start = { ...context.start, ...options };
    context.pendingLoad = undefined;
    context.ui?.setTitleError?.(null);
    void context.go("world");
  } catch {
    context.ui?.setTitleError?.("Choose a whole-number seed from 0 to 4294967295.");
  }
}
