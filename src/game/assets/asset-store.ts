import type { AssetContainer } from "@babylonjs/core/assetContainer";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";

// The loaded assets, by manifest key (spec 212). A model is an `AssetContainer`: loaded once, not in the scene, and
// copied into it with `instantiateModelsToScene` as often as needed. Audio is kept as raw bytes until the audio phase.
// Text files (the layout and the model catalog, spec 220d) are kept as text; their readers parse them.

export interface AssetStore {
  model(key: string): AssetContainer;
  texture(key: string): BaseTexture;
  audio(key: string): ArrayBuffer;
  text(key: string): string;
  binary(key: string): ArrayBuffer;
  hasBinary(key: string): boolean;
  hasModel(key: string): boolean;
  hasText(key: string): boolean;
  setModel(key: string, container: AssetContainer): void;
  setTexture(key: string, texture: BaseTexture): void;
  setAudio(key: string, data: ArrayBuffer): void;
  setText(key: string, text: string): void;
  setBinary(key: string, data: ArrayBuffer): void;
  /** Disposes every container and texture (the game is shutting down). */
  dispose(): void;
}

function lookup<T>(map: ReadonlyMap<string, T>, kind: string, key: string): T {
  const found = map.get(key);
  if (found === undefined) throw new Error(`No ${kind} loaded with key "${key}"`);
  return found;
}

export function createAssetStore(): AssetStore {
  const models = new Map<string, AssetContainer>();
  const textures = new Map<string, BaseTexture>();
  const audio = new Map<string, ArrayBuffer>();
  const texts = new Map<string, string>();
  const binaries = new Map<string, ArrayBuffer>();
  return {
    model: (key) => lookup(models, "model", key),
    texture: (key) => lookup(textures, "texture", key),
    audio: (key) => lookup(audio, "audio", key),
    text: (key) => lookup(texts, "text", key),
    binary: (key) => lookup(binaries, "binary", key),
    hasBinary: (key) => binaries.has(key),
    hasModel: (key) => models.has(key),
    hasText: (key) => texts.has(key),
    setModel: (key, container) => void models.set(key, container),
    setTexture: (key, texture) => void textures.set(key, texture),
    setAudio: (key, data) => void audio.set(key, data),
    setText: (key, text) => void texts.set(key, text),
    setBinary: (key, data) => void binaries.set(key, data),
    dispose() {
      for (const container of models.values()) container.dispose();
      for (const texture of textures.values()) texture.dispose();
      models.clear();
      textures.clear();
      audio.clear();
      texts.clear();
      binaries.clear();
    },
  };
}
