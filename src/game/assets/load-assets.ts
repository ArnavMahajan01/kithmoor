import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { useBundledMeshoptDecoder } from "../map/meshopt-decoder";
registerBuiltInLoaders();
useBundledMeshoptDecoder();
import {
  AssetsManager,
  type AbstractAssetTask,
  type BinaryFileAssetTask,
  type ContainerAssetTask,
  type CubeTextureAssetTask,
  type TextFileAssetTask,
  type TextureAssetTask,
} from "@babylonjs/core/Misc/assetsManager";
import type { Scene } from "@babylonjs/core/scene";
import type { AssetStore } from "./asset-store";
import type { AssetEntry, AssetManifest } from "./manifest";
import { duplicateKeys } from "./manifest";

// Loads everything in the manifest with Babylon's `AssetsManager` (spec 212): models through the glTF loader into
// asset containers (not added to the scene), textures, environments and audio bytes. Each finished asset goes into
// the store by key; progress is reported per finished asset. Babylon's own loading screen is not used (the loading
// bar replaces it, spec 213).

/** One asset that failed, named by its key and url. */
export interface AssetFailure {
  readonly key: string;
  readonly kind: AssetEntry["kind"];
  readonly url: string;
  readonly reason: string;
}

export class AssetLoadError extends Error {
  readonly failures: readonly AssetFailure[];
  constructor(failures: readonly AssetFailure[]) {
    super(failures.map(describeAssetFailure).join("\n"));
    this.name = "AssetLoadError";
    this.failures = failures;
  }
}

export function describeAssetFailure(failure: AssetFailure): string {
  return `Could not load ${failure.kind} "${failure.key}" from ${failure.url}: ${failure.reason}`;
}

/** Finished assets out of all of them, 0 to 1. */
export type ProgressListener = (fraction: number) => void;

/** Splits a url into the folder and file name Babylon's scene loader expects. */
function splitUrl(url: string): { rootUrl: string; file: string } {
  const cut = url.lastIndexOf("/") + 1;
  return { rootUrl: url.slice(0, cut), file: url.slice(cut) };
}

function addTask(manager: AssetsManager, entry: AssetEntry): AbstractAssetTask {
  switch (entry.kind) {
    case "model": {
      const { rootUrl, file } = splitUrl(entry.url);
      return manager.addContainerTask(entry.key, "", rootUrl, file, ".glb");
    }
    case "texture":
      return manager.addTextureTask(entry.key, entry.url);
    case "environment":
      return manager.addCubeTextureTask(entry.key, entry.url);
    case "audio":
    case "binary":
      return manager.addBinaryFileTask(entry.key, entry.url);
    case "text":
      return manager.addTextFileTask(entry.key, entry.url);
    default: {
      const unknown: never = entry.kind;
      throw new Error(`Unknown asset kind ${String(unknown)}`);
    }
  }
}

function store(assets: AssetStore, entry: AssetEntry, task: AbstractAssetTask): void {
  switch (entry.kind) {
    case "model":
      assets.setModel(entry.key, (task as ContainerAssetTask).loadedContainer);
      return;
    case "texture":
      assets.setTexture(entry.key, (task as TextureAssetTask).texture);
      return;
    case "environment":
      assets.setTexture(entry.key, (task as CubeTextureAssetTask).texture);
      return;
    case "audio":
      assets.setAudio(entry.key, (task as BinaryFileAssetTask).data);
      return;
    case "text":
      assets.setText(entry.key, (task as TextFileAssetTask).text);
      return;
    case "binary":
      assets.setBinary(entry.key, (task as BinaryFileAssetTask).data);
      return;
  }
}

function reasonOf(task: AbstractAssetTask): string {
  const message = task.errorObject.message ?? "";
  const exception: unknown = task.errorObject.exception;
  const detail =
    exception instanceof Error
      ? exception.message
      : typeof exception === "string"
        ? exception
        : "";
  // Babylon often repeats the exception's text inside the message; say it once.
  if (!detail || message.includes(detail)) return message || "unknown error";
  if (!message || detail.includes(message)) return detail;
  return `${message}: ${detail}`;
}

/**
 * Loads the whole manifest into `assets`. Resolves when every asset loaded; rejects with an `AssetLoadError` naming
 * the key and url of each one that didn't (the others are still stored). Time O(N + F log F) for N assets and F failures, space O(N).
 */
export async function loadAssets(
  scene: Scene,
  manifest: AssetManifest,
  assets: AssetStore,
  onProgress: ProgressListener = () => {},
): Promise<void> {
  const duplicates = duplicateKeys(manifest);
  if (duplicates.length > 0) throw new Error(`Duplicate asset keys: ${duplicates.join(", ")}`);

  const manager = new AssetsManager(scene);
  manager.useDefaultLoadingScreen = false;
  manager.autoHideLoadingUI = false;
  const entries = new Map<string, AssetEntry>(manifest.map((entry) => [entry.key, entry]));
  const failures: AssetFailure[] = [];

  for (const entry of manifest) addTask(manager, entry);
  manager.onTaskSuccessObservable.add((task) => {
    const entry = entries.get(task.name);
    if (entry) store(assets, entry, task);
  });
  manager.onTaskErrorObservable.add((task) => {
    const entry = entries.get(task.name);
    if (entry) failures.push({ ...entry, reason: reasonOf(task) });
  });
  manager.onProgress = (remaining, total) => onProgress(total === 0 ? 1 : (total - remaining) / total);

  onProgress(0);
  try {
    await manager.loadAsync();
  } catch (error) {
    // A failed task rejects with the list of failed tasks, already in `failures` with their keys and urls. Anything
    // else is the manager itself breaking (no network API, a bad loader) and is passed on as it is.
    if (failures.length === 0) throw error;
  }
  if (failures.length > 0) {
    // In manifest order, not the order the requests happened to fail in.
    const order = new Map(manifest.map((entry, index) => [entry.key, index]));
    failures.sort((a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0));
    throw new AssetLoadError(failures);
  }
  onProgress(1);
}
