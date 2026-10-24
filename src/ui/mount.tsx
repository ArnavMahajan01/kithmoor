import type { GameFlowActions } from "@bridge/game-flow";
import type { NpcId } from "@shared/ids";
import type { WorldInteraction } from "@bridge/world-interaction";
import { effect, signal } from "@preact/signals";
import { render } from "preact";
import type { Ready, SimClient } from "@bridge/sim-client";
import { App } from "./app";
import { SimProvider } from "./sim-context";
import { createSimFeed, type SimFeed } from "./sim-feed";
import { prefersReducedMotion, ui } from "./state";
import { enableFrameArt } from "./styles/frame-art";
import { applyUiScale, uiScaleFor } from "./styles/scale";
import "./styles/tokens.css";
import "./styles/fonts.css";
import "./styles/frames.css";
import "./styles/components.css";

// Mounts the Preact overlay (spec 260): the HTML layer above the game canvas. It fills the same area as `#game`, takes
// no clicks itself (`pointer-events: none` on the root), and gives them back only on panels and controls, so the
// player can still click through to the world. The game owns the sim client; it hands it over with `setSimClient`.

export interface UiHandle {
  /** Starts feeding the overlay from a running sim, or null when the world stops. */
  setGameActions?(actions: GameFlowActions | null): void;
  inspectorOpen?(): boolean;
  selectNpc?(id: NpcId): void;
  setWorldInteraction?(interaction: WorldInteraction | null): void;
  setSimClient(client: SimClient | null, ready?: Ready): void;
  /** True while a text field has focus or a modal is open: the game must not read movement keys (spec 270). */
  inputBlocked(): boolean;
  /** Removes the overlay and stops listening. */
  dispose(): void;
}

export function mountUi(host: HTMLElement): UiHandle {
  host.classList.add("ui-host");
  const root = document.createElement("div");
  root.className = "ui-root";
  host.append(root);

  const feed = signal<SimFeed | null>(null);
  const stopArt = enableFrameArt(root);

  const rescale = () =>
    applyUiScale(root, uiScaleFor(window.innerWidth, window.innerHeight, ui.textScale.value));
  window.addEventListener("resize", rescale);
  // The text-scale setting and the reduced-motion setting are signals, so the root follows them.
  const stopEffects = effect(() => {
    rescale();
    root.classList.toggle("ui-reduced-motion", prefersReducedMotion());
  });

  // Reading `feed.value` here re-renders the tree when the game hands over (or takes back) the sim client.
  function Root() {
    return (
      <SimProvider feed={feed.value}>
        <App />
      </SimProvider>
    );
  }
  render(<Root />, root);

  return {
    setSimClient(client, ready) {
      feed.peek()?.dispose();
      feed.value = client ? createSimFeed(client, ready) : null;
    },
    setGameActions: (actions) => {
      ui.gameActions.value = actions;
    },
    inspectorOpen: () =>
      ui.inspectorAccess.peek() === "always" && ui.openPanel.peek() === "inspector",
    selectNpc: (id) => {
      ui.selectNpc(id);
    },
    setWorldInteraction(interaction) {
      const current = feed.peek();
      if (current) current.interaction.value = interaction;
    },
    inputBlocked: () => ui.inputBlocked(),
    dispose() {
      render(null, root);
      feed.peek()?.dispose();
      feed.value = null;
      stopEffects();
      stopArt();
      window.removeEventListener("resize", rescale);
      root.remove();
      host.classList.remove("ui-host");
    },
  };
}
