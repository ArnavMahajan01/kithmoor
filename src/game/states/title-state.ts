import { beginNewGame } from "./new-game";
import type { GameContext, GameState } from "./game-state";

/** Static title overlay. No sim client or worker is created until a game is selected. */
export function createTitleState(context: GameContext): GameState {
  return {
    name: "title",
    enter() {
      context.ui?.setGameActions?.({
        newGame: (seed) => beginNewGame(context, seed ?? context.start.seed),
        title: () => {
          void context.go("title");
        },
        continueGame: (slot) => {
          context.pendingLoad = slot;
          context.ui?.setTitleError?.(null);
          void context.go("world");
        },
        ...(context.quit ? { quit: context.quit } : {}),
      });
      context.ui?.setTitleVisible?.(true);
    },
    exit() {
      context.ui?.setTitleVisible?.(false);
      context.ui?.setGameActions?.(null);
    },
  };
}
