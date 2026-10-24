import type { GameContext, GameState } from "./game-state";

// The title screen (spec 211 names it; the game-flow phase gives it a menu). Not in the flow yet: boot → loading →
// world.

export function createTitleState(context: GameContext): GameState {
  return {
    name: "title",
    enter() {
      context.ui?.setTitleVisible?.(true);
      context.logger.debug("title screen: nothing here yet");
    },
    exit() {
      context.ui?.setTitleVisible?.(false);
    },
  };
}
