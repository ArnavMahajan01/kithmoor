import { loadAssets } from "../assets/load-assets";
import { createLoadingBar, type LoadingBar } from "../loading-bar";
import type { GameContext, GameState } from "./game-state";

// Loads everything in the manifest while the loading bar fills (specs 212 and 213), then goes to the world. On a
// failure it stays here with the error in place of the bar, naming each asset's key and url.

/** How long the full bar stays up before the world appears, so a fast load still shows it complete. */
export const FULL_BAR_HOLD_MS = 300;

export function createLoadingState(context: GameContext): GameState {
  let bar: LoadingBar | null = null;
  let left = false;

  return {
    name: "loading",
    async enter() {
      left = false;
      const shown = createLoadingBar(context.overlay);
      bar = shown;
      context.engine.loadingScreen = shown;
      shown.displayLoadingUI();
      try {
        await loadAssets(context.scene, context.manifest, context.assets, (fraction) =>
          shown.setProgress(fraction),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        context.logger.error(message);
        shown.showError(message);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, FULL_BAR_HOLD_MS));
      if (!left) void context.go("world");
    },
    exit() {
      left = true;
      bar?.hideLoadingUI();
      bar?.dispose();
      bar = null;
    },
  };
}
