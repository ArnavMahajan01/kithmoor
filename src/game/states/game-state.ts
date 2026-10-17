import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { Scene } from "@babylonjs/core/scene";
import type { SimClient, StartOptions } from "@bridge/sim-client";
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

/** What the states share. Passed in, never a global. */
export interface GameContext {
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
  /** The world to start: seed and mystery. */
  readonly start: StartOptions;
  /** Switches state: exits the current one, then enters `name`. Calls made during a switch wait their turn. */
  go(name: StateName): Promise<void>;
}
