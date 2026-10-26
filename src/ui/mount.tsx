import { cancelSleepPresentation } from "./sleep-at-inn";
import { createAudioFeedback } from "./audio-feedback";
import type { AudioCue } from "@bridge/audio-cue";
import type { AudioPreferences } from "@bridge/audio-preferences";
import type { KeyBindings } from "@bridge/key-bindings";
import type { AccessibilityPreferences } from "@bridge/accessibility-preferences";
import type { GamePreferences } from "@bridge/game-preferences";
import type { PerformancePreset } from "@bridge/performance-preset";
import { settings } from "./settings";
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
  /** Emits initial volumes and live changes; owner disposes the subscription. */
  onAudioCue?(listener: (cue: AudioCue) => void): () => void;
  onAudioPreferences?(listener: (value: AudioPreferences) => void): () => void;
  keyBindings?(): KeyBindings;
  accessibility?(): AccessibilityPreferences;
  gamePreferences?(): GamePreferences;
  graphicsPreset?(): PerformancePreset;
  /** Starts feeding the overlay from a running sim, or null when the world stops. */
  setTitleVisible?(visible: boolean): void;
  setArrivalIntro?(premise: string | null): void;
  setTitleError?(message: string | null): void;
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

  const feedback = createAudioFeedback(root, ui);
  const feed = signal<SimFeed | null>(null);
  const audioSubscriptions = new Set<() => void>();
  const stopArt = enableFrameArt(root);

  const rescale = () =>
    applyUiScale(root, uiScaleFor(window.innerWidth, window.innerHeight, ui.textScale.value));
  window.addEventListener("resize", rescale);
  // The text-scale setting and the reduced-motion setting are signals, so the root follows them.
  const stopPreferences = effect(() => {
    const value = settings.value.value;
    ui.textScale.value = value.textScale;
    ui.reducedMotion.value = value.reducedMotion;
    ui.inspectorAccess.value = value.inspectorAccess;
    root.classList.toggle("ui-reading-spacing", value.readingSpacing);
  });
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
    onAudioCue: (listener) => feedback.subscribe(listener),
    onAudioPreferences(listener) {
      const stop = effect(() => {
        const value = settings.value.value;
        listener({
          musicVolume: value.musicVolume,
          sfxVolume: value.sfxVolume,
          ambientVolume: value.ambientVolume,
          muteUnfocused: value.muteUnfocused,
        });
      });
      audioSubscriptions.add(stop);
      return () => {
        stop();
        audioSubscriptions.delete(stop);
      };
    },
    accessibility: () => ({ ...settings.value.peek(), reducedMotion: prefersReducedMotion() }),
    keyBindings: () => settings.value.peek().keyBindings,
    gamePreferences: () => settings.value.peek(),
    graphicsPreset: () => settings.value.peek().preset,
    setArrivalIntro: (premise) => {
      ui.arrivalIntro.value = premise;
    },
    setTitleError: (message) => {
      ui.titleError.value = message;
    },
    setTitleVisible: (visible) => {
      ui.titleVisible.value = visible;
    },
    setSimClient(client, ready) {
      cancelSleepPresentation();
      feed.peek()?.dispose();
      feed.value = client ? createSimFeed(client, ready, feedback.emit) : null;
      if (client && ready) {
        client.setSpeed(settings.value.peek().gameSpeed);
        client.setMildLanguage?.(settings.value.peek().mildLanguage);
      }
      if (client?.configurePerformance && ready)
        void client
          .configurePerformance(settings.value.peek().preset)
          .catch(() => ui.toast("Performance settings could not be applied.", "warning"));
      if (client?.configureBrain && ready) {
        const value = settings.value.peek();
        void client
          .configureBrain({
            provider: value.provider,
            ollamaUrl: value.ollamaUrl,
            ollamaModel: value.ollamaModel,
          })
          .catch(() =>
            ui.toast(
              "The selected model could not be configured. Open Settings to try again.",
              "warning",
            ),
          );
      }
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
      for (const stop of audioSubscriptions) stop();
      audioSubscriptions.clear();
      feedback.dispose();
      render(null, root);
      feed.peek()?.dispose();
      feed.value = null;
      stopEffects();
      stopPreferences();
      stopArt();
      window.removeEventListener("resize", rescale);
      root.remove();
      host.classList.remove("ui-host");
    },
  };
}
