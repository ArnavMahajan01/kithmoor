import { PREFABS } from "../map/prefab-files";
import { draftGroundUrl } from "../map/playtest";
import { loadAssets } from "../assets/load-assets";
import { createLoadingBar, type LoadingBar } from "../loading-bar";
import { LAYOUT_KEY, layoutModelManifest, readLayoutVillage } from "../map/layout-village";
import { groundUrl, modelUrl } from "../map/model-urls";
import type { GameContext, GameState } from "./game-state";

// Loads everything in the manifest while the loading bar fills (specs 212 and 213), then goes to the world. When the
// manifest has a village layout (spec 220d), a second pass loads the models it uses: the first pass fills the first
// tenth of the bar, the models the rest. On a failure it stays here with the error in place of the bar, naming each
// asset's key and url.

/** How much of the bar the manifest itself fills when a layout's models follow it. */
const FIRST_PASS_SHARE = 0.1;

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
      const hasLayout = context.manifest.some((entry) => entry.key === LAYOUT_KEY);
      const share = hasLayout ? FIRST_PASS_SHARE : 1;
      try {
        await loadAssets(context.scene, context.manifest, context.assets, (fraction) =>
          shown.setProgress(fraction * share),
        );
        const village = readLayoutVillage(context.assets, PREFABS);
        if (village && !village.ok) throw new Error(village.error.join("\n"));
        if (village) {
          const { entries, missing } = layoutModelManifest(
            village.value,
            modelUrl,
            (file) => groundUrl(file) ?? draftGroundUrl(file, import.meta.env.DEV),
          );
          for (const key of missing)
            context.logger.warn(`village layout: no file for model "${key}"`);
          await loadAssets(context.scene, entries, context.assets, (fraction) =>
            shown.setProgress(share + fraction * (1 - share)),
          );
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        context.logger.error(message);
        shown.showError(message);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, FULL_BAR_HOLD_MS));
      if (!left) void context.go(context.startAtTitle ? "title" : "world");
    },
    exit() {
      left = true;
      bar?.hideLoadingUI();
      bar?.dispose();
      bar = null;
    },
  };
}
