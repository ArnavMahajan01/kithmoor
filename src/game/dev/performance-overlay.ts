import { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation";
import type { Scene } from "@babylonjs/core/scene";
import type { WorkerPerformance } from "@bridge/worker-performance";

/** Only dynamically imported by a DEV branch. Instrumentation exists only while F3 is open. */
export function bindPerformanceOverlay(
  scene: Scene,
  readWorker: () => WorkerPerformance | null,
): () => void {
  const node = document.createElement("pre");
  node.dataset.performanceOverlay = "";
  node.setAttribute("aria-label", "Development performance");
  node.style.cssText =
    "position:fixed;right:16px;top:16px;z-index:10000;max-width:calc(100vw - 32px);box-sizing:border-box;padding:16px;margin:0;border:1px solid #91a8c2;border-radius:8px;background:#101c2fee;color:#f4f6ff;font:14px/1.5 monospace;white-space:pre-wrap;pointer-events:none";
  node.hidden = true;
  document.body.append(node);
  let instrumentation: SceneInstrumentation | null = null;
  let observer: ReturnType<typeof scene.onAfterRenderObservable.add> = null;
  let lastSample = -Infinity;
  function update(): void {
    const now = performance.now();
    if (!instrumentation || now - lastSample < 250) return;
    lastSample = now;
    const worker = readWorker();
    const queue = worker?.queued;
    node.textContent = [
      "F3 · Development performance",
      `FPS ${scene.getEngine().getFps().toFixed(1)} · Scene frame ${instrumentation.frameTimeCounter.current.toFixed(2)} ms`,
      `Draw calls ${instrumentation.drawCallsCounter.current} · Active meshes ${scene.getActiveMeshes().length}`,
      queue
        ? `Queue player ${queue.player} · near ${queue.near} · far ${queue.far} · background ${queue.background}`
        : "Queue unavailable",
      `Running ${worker?.inFlight ?? "—"} · Average latency ${worker?.averageLatencyMs == null ? "—" : `${Math.round(worker.averageLatencyMs)} ms`}`,
      `Calls this hour ${worker?.callsThisHour ?? "—"} / ${worker?.hourBudget ?? "—"} · Fallbacks ${worker?.fallbacks ?? "—"}`,
      "Player/near calls remain exempt from the hour limit.",
    ].join("\n");
  }
  function hide(): void {
    scene.onAfterRenderObservable.remove(observer);
    observer = null;
    instrumentation?.dispose();
    instrumentation = null;
    node.hidden = true;
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "F3" || event.repeat || event.ctrlKey || event.metaKey || event.altKey)
      return;
    event.preventDefault();
    if (instrumentation) {
      hide();
      return;
    }
    instrumentation = new SceneInstrumentation(scene);
    instrumentation.captureFrameTime = true;
    lastSample = -Infinity;
    node.hidden = false;
    observer = scene.onAfterRenderObservable.add(update);
    update();
  };
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("keydown", onKey);
    hide();
    node.remove();
  };
}
