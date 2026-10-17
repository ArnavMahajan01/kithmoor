import type { GameContext, GameState } from "./game-state";

// The first state (spec 211): says what the engine is running on and moves straight on to loading. Creates nothing.

export function createBootState(context: GameContext): GameState {
  return {
    name: "boot",
    enter() {
      const { engine, settings } = context;
      context.logger.info(
        `${engine.description} (${engine.name} ${engine.version}), render scale ${settings.renderScale}`,
      );
      // Not awaited: the switch to loading waits until this enter has finished.
      void context.go("loading");
    },
    exit() {},
  };
}
