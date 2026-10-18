import { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateScreenshotUsingRenderTargetAsync } from "@babylonjs/core/Misc/screenshotTools";
import { encodeHeights, groundHeightAt } from "@game/map/ground";
import { serializeLayout, type MapLayout } from "@game/map/layout";
import { type GraphicsPreset } from "@game/graphics-settings";
import type { EditorApp } from "../app";
import { writeFile } from "../api";
import { modelCosts } from "../state/performance";
import { fill, h, toast } from "./dom";
import { button, type Toolbar } from "./toolbar";
import type { BottomTabs } from "./bottom-tabs";
import { prefs } from "./prefs";

/** Play uses a separate snapshot and separate ground files, so unsaved painting is reproducible. */
export function setupPlaytest(app: EditorApp, toolbar: Toolbar, tabs: BottomTabs): void {
  const scene = app.viewport.scene,
    engine = app.viewport.engine;
  const stats = tabs.add("stats", "Stats"),
    instrument = new SceneInstrumentation(scene);
  instrument.captureFrameTime = true;
  let showing = false,
    measuring = false;
  const overlay = h("pre", {
    style:
      "position:absolute;right:8px;bottom:26px;padding:8px;background:var(--ed-panel);pointer-events:none;display:none",
  });
  document.getElementById("centre")!.append(overlay);
  const samples = new Map<GraphicsPreset, string>();
  async function play(cameraStart: boolean): Promise<void> {
    const tab = window.open("about:blank", "_blank");
    if (!tab) return toast("Allow the play-test tab in your browser", "warn");
    try {
      const key = `playtest-${Date.now().toString(36)}`;
      let layout: MapLayout = app.store.layout;
      const g = layout.ground,
        data = app.store.ground;
      if (g && data) {
        const heights = `.drafts/${key}.ground/heights.f32`,
          paint = `.drafts/${key}.ground/paint.u8`;
        await writeFile(`assets/maps/${heights}`, encodeHeights(data.heights));
        await writeFile(`assets/maps/${paint}`, new Uint8Array(data.paint).buffer);
        layout = { ...layout, ground: { ...g, heights, paint } };
      }
      if (cameraStart) {
        const p = app.viewport.controls.camera.target;
        const position: [number, number, number] = [
          p.x,
          g && data ? groundHeightAt(g, data, p.x, p.z) : 0,
          p.z,
        ];
        const spawn = layout.markers.find((m) => m.kind === "spawn" && m.name === "player-start");
        layout = {
          ...layout,
          markers: [
            ...layout.markers.filter((m) => m.id !== spawn?.id),
            { id: spawn?.id ?? `${key}-spawn`, kind: "spawn", name: "player-start", position },
          ],
        };
      }
      await writeFile(`assets/maps/.drafts/${key}.layout.json`, serializeLayout(layout));
      tab.location.href = `/?layout=draft&draft=${key}&graphics=${prefs.get("preset", "medium")}`;
    } catch (e) {
      tab.close();
      toast(String(e), "bad");
    }
  }
  async function screenshot(): Promise<void> {
    const hidden = scene.meshes.filter((m) => m.name.startsWith("editor-"));
    const enabled = hidden.map((m) => m.isEnabled()),
      node = app.transform?.gizmos.attachedNode;
    try {
      hidden.forEach((m) => m.setEnabled(false));
      app.transform?.gizmos.attachToNode(null);
      const camera = scene.activeCamera;
      if (!camera) return;
      const data = await CreateScreenshotUsingRenderTargetAsync(
        engine,
        camera,
        { width: engine.getRenderWidth(), height: engine.getRenderHeight() },
        "image/png",
      );
      const link = h("a", {
        attrs: { href: data, download: `kithmoor-${app.store.layout.name}.png` },
      });
      link.click();
    } finally {
      hidden.forEach((m, i) => m.setEnabled(enabled[i]!));
      if (node) app.transform?.gizmos.attachToNode(node);
    }
  }
  const display = () => {
    if (!showing && !measuring) return;
    const active = scene.getActiveMeshes();
    let instances = 0;
    for (let i = 0; i < active.length; i++) {
      const m = active.data[i];
      if (m instanceof Mesh) instances += m.thinInstanceCount;
    }
    const textures = new Set(
      scene.textures.map((t) => t.getInternalTexture()).filter((t) => t !== null),
    );
    // GPU compression and render-target formats vary; this is explicitly an RGBA8+mips estimate, not a heap query.
    let textureBytes = 0;
    for (const t of textures)
      textureBytes +=
        t.width *
        t.height *
        Math.max(1, t.depth) *
        (t.isCube ? 6 : 1) *
        4 *
        (t.generateMipMaps ? 4 / 3 : 1);
    const text = `Active triangles: ${Math.round(scene.getActiveIndices() / 3).toLocaleString()}\nDraw calls: ${instrument.drawCallsCounter.current}\nActive thin instances: ${instances.toLocaleString()}\nTexture estimate (RGBA8): ${(textureBytes / 1048576).toFixed(1)} MiB\nCPU frame: ${instrument.frameTimeCounter.current.toFixed(2)} ms\nFrame interval: ${(1000 / Math.max(1, engine.getFps())).toFixed(2)} ms`;
    overlay.textContent = text;
    const costs = modelCosts(app.store.layout, app.catalog);
    fill(
      stats,
      h("pre", { text }),
      h("div", {
        text: "Full-density model costs (top 10); category budget warnings marked △. Whole-scene budget pending phase 28.",
      }),
      ...costs.slice(0, 10).map((c) =>
        h("div", {
          text: `${c.overBudget ? "△ " : ""}${c.key}: ${c.triangles.toLocaleString()} triangles across ${c.copies} copies`,
        }),
      ),
      h("button", {
        class: "btn",
        text: measuring ? "Measuring…" : "Measure all presets",
        on: {
          click: () => {
            if (!measuring) void measure();
          },
        },
      }),
      ...[...samples].map(([p, line]) => h("div", { text: `${p}: ${line}` })),
    );
  };
  async function measure(): Promise<void> {
    measuring = true;
    const before = prefs.get("preset", "medium") as GraphicsPreset;
    try {
      for (const preset of ["low", "medium", "high"] as const) {
        app.viewport.setPreset(preset);
        await new Promise((r) => setTimeout(r, 1000));
        const times: number[] = [];
        let last = performance.now();
        for (let i = 0; i < 60; i++) {
          await new Promise<void>((r) => requestAnimationFrame(() => r()));
          const now = performance.now();
          times.push(now - last);
          last = now;
        }
        const mean = times.reduce((a, b) => a + b, 0) / times.length;
        samples.set(
          preset,
          `${mean.toFixed(2)} ms mean interval (display/vsync limited), ${instrument.drawCallsCounter.current} draw calls`,
        );
      }
    } catch (e) {
      toast(String(e), "bad");
    } finally {
      app.viewport.setPreset(before);
      measuring = false;
      display();
    }
  }
  const timer = setInterval(display, 500);
  scene.onDisposeObservable.add(() => {
    clearInterval(timer);
    instrument.dispose();
    overlay.remove();
  });
  toolbar.addGroup(
    button("Play", "Play current unsaved layout at the spawn", () => void play(false)),
    button("Play here", "Play at the editor camera's ground target", () => void play(true)),
    button(
      "Stats",
      "Toggle stats and open performance panel",
      () => {
        showing = !showing;
        overlay.style.display = showing ? "" : "none";
        tabs.show("stats");
        display();
      },
      { on: () => showing },
    ),
    button(
      "Screenshot",
      "Download a PNG without editor overlays",
      () => void screenshot().catch((e) => toast(String(e), "bad")),
    ),
  );
}
