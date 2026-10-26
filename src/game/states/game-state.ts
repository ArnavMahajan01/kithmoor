import type { SaveSlot } from "@persistence/save-slot";
import type { AudioCue } from "@bridge/audio-cue";
import type { AudioManager } from "../audio/audio-manager";
import type { AudioPreferences } from "@bridge/audio-preferences";
import type { KeyBindings } from "@bridge/key-bindings";
import type { AccessibilityPreferences } from "@bridge/accessibility-preferences";
import type { GamePreferences } from "@bridge/game-preferences";
import type { PerformancePreset } from "@bridge/performance-preset";
import type { GameFlowActions } from "@bridge/game-flow";
import type { NpcId } from "@shared/ids";
import type { WorldInteraction } from "@bridge/world-interaction";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { Scene } from "@babylonjs/core/scene";
import type { Ready, SimClient, StartOptions } from "@bridge/sim-client";
import type { Logger } from "@shared/logger";
import type { AssetStore } from "../assets/asset-store";
import type { AssetManifest } from "../assets/manifest";
import type { GraphicsSettings } from "../graphics-settings";

// What every game state is and what it is given (spec 211). Every screen is named up front; a state composes systems
// built in their own modules and disposes what it created when it exits.

export type StateName = "boot" | "loading" | "title" | "world";

export interface GameState {
  readonly name: StateName;
  /** Builds what the state needs. May switch to another state with `context.go`; the switch waits for this to end. */
  enter(): void | Promise<void>;
  /** Disposes everything `enter` created (meshes, materials, textures, observers, DOM, listeners). */
  exit(): void;
}

/**
 * What the game needs from the HTML overlay (spec 260-264, 270): the overlay hands itself over through this, so
 * `src/game` never imports `src/ui`. Optional: tests and the dev tools run the world without an overlay.
 */
export interface GameUiLink {
  /** Emits initial volumes and live changes; owner disposes the subscription. */
  onAudioCue?(listener: (cue: AudioCue) => void): () => void;
  onAudioPreferences?(listener: (value: AudioPreferences) => void): () => void;
  keyBindings?(): KeyBindings;
  accessibility?(): AccessibilityPreferences;
  gamePreferences?(): GamePreferences;
  graphicsPreset?(): PerformancePreset;
  setTitleVisible?(visible: boolean): void;
  setArrivalIntro?(premise: string | null): void;
  setTitleError?(message: string | null): void;
  /** Gives the overlay the sim client the world runs on, or null when that world stops. */
  setGameActions?(actions: GameFlowActions | null): void;
  inspectorOpen?(): boolean;
  selectNpc?(id: NpcId): void;
  setWorldInteraction?(interaction: WorldInteraction | null): void;
  setSimClient(client: SimClient | null, ready?: Ready): void;
  /** True while a text field has focus or a modal is open: movement keys must not move the player. */
  inputBlocked(): boolean;
}

/** What the states share. Passed in, never a global. */
export interface GameContext {
  readonly startAtTitle?: boolean | undefined;
  readonly quit?: (() => void) | undefined;
  pendingLoad?: SaveSlot | undefined;
  readonly audio?: AudioManager | undefined;
  readonly engine: AbstractEngine;
  /**
   * The scene the states draw into. States reuse it (spec 211 allows that) and dispose what they add, so the
   * loaded asset containers, which belong to this scene, outlive the loading state.
   */
  readonly scene: Scene;
  /** The element over the canvas where HTML (the loading bar, later bubbles) goes. */
  readonly overlay: HTMLElement;
  readonly logger: Logger;
  readonly settings: GraphicsSettings;
  readonly manifest: AssetManifest;
  /** Filled by the loading state, read by the world state. */
  readonly assets: AssetStore;
  /** Makes the sim client; the world state calls it (spec 215). Tests pass an in-process one. */
  readonly createSimClient: () => SimClient;
  /** The HTML overlay, when there is one. */
  readonly ui?: GameUiLink | undefined;
  /** The world to start: seed and mystery. */
  start: StartOptions;
  /** Switches state: exits the current one, then enters `name`. Calls made during a switch wait their turn. */
  go(name: StateName): Promise<void>;
}
