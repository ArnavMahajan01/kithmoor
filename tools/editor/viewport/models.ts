// Loads catalog models into the editor's scene (spec 220e), once each, straight from assets/models/ on the dev server.
// A model rebuilt while the editor is open (220i) is loaded again under a new version stamp, so the browser can't
// hand back the old file from its cache.
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import type { Scene } from "@babylonjs/core/scene";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import type { CatalogEntry } from "@game/map/catalog";
import { useBundledMeshoptDecoder } from "@game/map/meshopt-decoder";

registerBuiltInLoaders();
useBundledMeshoptDecoder();

export class ModelCache {
  private readonly containers = new Map<string, AssetContainer>();
  private readonly loading = new Map<string, Promise<AssetContainer>>();
  private readonly stamps = new Map<string, number>();
  private readonly scene: Scene;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  get(key: string): AssetContainer | undefined {
    return this.containers.get(key);
  }

  /** Loads a model if it isn't loaded yet; concurrent calls share one load. */
  load(entry: CatalogEntry): Promise<AssetContainer> {
    const done = this.containers.get(entry.key);
    if (done) return Promise.resolve(done);
    const pending = this.loading.get(entry.key);
    if (pending) return pending;
    const stamp = this.stamps.get(entry.key) ?? 0;
    const url = `/assets/models/${entry.file}${stamp ? `?v=${stamp}` : ""}`;
    const promise = LoadAssetContainerAsync(url, this.scene, { pluginExtension: ".glb" }).then(
      (container) => {
        this.containers.set(entry.key, container);
        this.loading.delete(entry.key);
        return container;
      },
      (error: unknown) => {
        this.loading.delete(entry.key);
        throw error;
      },
    );
    this.loading.set(entry.key, promise);
    return promise;
  }

  /** Loads several models; resolves with the keys that failed and why. */
  async loadAll(entries: readonly CatalogEntry[]): Promise<string[]> {
    const results = await Promise.allSettled(entries.map((e) => this.load(e)));
    return results.flatMap((r, i) =>
      r.status === "rejected"
        ? [`${entries[i]!.key}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`]
        : [],
    );
  }

  /**
   * Drops a model so the next load fetches it fresh (after a rebuild). The old container isn't disposed here: other
   * models may share its materials; it goes when the scene does.
   */
  forget(key: string): void {
    this.containers.delete(key);
    this.stamps.set(key, Date.now());
  }

  dispose(): void {
    for (const container of this.containers.values()) container.dispose();
    this.containers.clear();
  }
}
