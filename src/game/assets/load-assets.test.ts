import { afterEach, describe, expect, it, vi } from "vitest";
import { testGame } from "../test-context";
import { AssetLoadError, loadAssets } from "./load-assets";
import { ALL_NPCS } from "@content/npcs";
import { duplicateKeys, MANIFEST, OBJECT_MANIFEST, AUDIO_MANIFEST, type AssetManifest } from "./manifest";

/**
 * Node has no XMLHttpRequest, which Babylon's file loading uses. This one answers every request with 404, the way a
 * missing file does in the browser.
 */
class NotFoundRequest {
  readyState = 0;
  status = 0;
  statusText = "";
  responseType = "";
  response: unknown = null;
  responseURL = "";
  private readonly listeners = new Map<string, ((event: unknown) => void)[]>();
  open(_method: string, url: string): void {
    this.responseURL = url;
  }
  setRequestHeader(): void {}
  getResponseHeader(): null {
    return null;
  }
  abort(): void {}
  addEventListener(type: string, listener: (event: unknown) => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  removeEventListener(type: string, listener: (event: unknown) => void): void {
    this.listeners.set(
      type,
      (this.listeners.get(type) ?? []).filter((l) => l !== listener),
    );
  }
  send(): void {
    setTimeout(() => {
      this.readyState = 4;
      this.status = 404;
      this.statusText = "Not Found";
      for (const type of ["readystatechange", "load", "loadend"]) {
        for (const listener of this.listeners.get(type) ?? []) listener({ target: this });
      }
    }, 0);
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("asset manifest and loading (spec 212)", () => {
  it("lists a model for every villager's look (238)", () => {
    const models = new Map<string, string>(
      MANIFEST.filter((entry) => entry.kind === "model").map((e) => [e.key, e.url]),
    );
    for (const npc of ALL_NPCS) {
      expect(npc.look, npc.id).toBeDefined();
      expect(models.get(npc.look!.modelKey), npc.id).toMatch(/\/characters\/.+\.glb$/);
    }
    expect(models.get("villager-tom")).toMatch(/reference-humans\/woodcutter\.glb$/);
  });

  it("lists the village layout and the model catalog under unique keys (spec 220d)", () => {
    expect(duplicateKeys(MANIFEST)).toEqual([]);
    expect(duplicateKeys([...MANIFEST, ...MANIFEST])).toEqual([
      ...OBJECT_MANIFEST.map((entry) => entry.key),
      ...AUDIO_MANIFEST.map((entry) => entry.key),
      "player",
      "villager-mara",
      "villager-tom",
      "villager-elda",
      "villager-pip",
      "village-layout",
      "model-catalog",
    ]);
    const player = MANIFEST.find((entry) => entry.key === "player");
    expect(player?.kind).toBe("model");
    expect(player?.url).toMatch(/\.glb$/);
    for (const entry of MANIFEST.filter((entry) => entry.kind === "text"))
      expect(entry.url).toMatch(/\.json$/);
  });

  it("names the key and url of every asset that fails, and reports progress", async () => {
    const manifest: AssetManifest = [
      { key: "ghost", kind: "model", url: "/assets/nowhere/ghost.glb" },
      { key: "song", kind: "audio", url: "/assets/nowhere/song.ogg" },
    ];
    vi.stubGlobal("XMLHttpRequest", NotFoundRequest);
    const game = testGame(manifest);
    const progress: number[] = [];
    const failure = await loadAssets(game.context.scene, manifest, game.context.assets, (f) =>
      progress.push(f),
    ).catch((error: unknown) => error);
    game.dispose();

    expect(failure).toBeInstanceOf(AssetLoadError);
    const { failures, message } = failure as AssetLoadError;
    expect(failures.map((f) => [f.key, f.url])).toEqual([
      ["ghost", "/assets/nowhere/ghost.glb"],
      ["song", "/assets/nowhere/song.ogg"],
    ]);
    expect(message).toContain('Could not load model "ghost" from /assets/nowhere/ghost.glb');
    expect(message).toContain('Could not load audio "song" from /assets/nowhere/song.ogg');
    expect(progress[0]).toBe(0);
    expect(progress).toContain(0.5);
    expect(progress.at(-1)).toBe(1);
  });

  it("refuses a manifest with two entries under one key", async () => {
    const game = testGame();
    const twice: AssetManifest = [
      { key: "a", kind: "audio", url: "/a.ogg" },
      { key: "a", kind: "audio", url: "/b.ogg" },
    ];
    await expect(loadAssets(game.context.scene, twice, game.context.assets)).rejects.toThrow(
      "Duplicate asset keys: a",
    );
    game.dispose();
  });
});
