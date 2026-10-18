import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { Logger } from "@shared/logger";

// Dev only (spec 220): `?perf` in the page address logs how long frames take once the world is on screen, so an
// effect's cost can be compared (e.g. `?perf&graphics=high` against `?perf&graphics=low&scale=1`). The browser caps
// frames at the display's rate, so run it with vsync off for real numbers (the 220 record says how).

export const PERF_WARMUP_MS = 4000;
export const PERF_SAMPLE_MS = 5000;

/** Starts measuring once `ready()` is true; logs one line and stops. Returns a function that stops it early. */
export function logFrameTimes(
  engine: AbstractEngine,
  logger: Logger,
  ready: () => boolean,
): () => void {
  let start = 0;
  let last = 0;
  const frames: number[] = [];
  const observer = engine.onEndFrameObservable.add(() => {
    const now = performance.now();
    if (!ready()) return;
    if (start === 0) start = now + PERF_WARMUP_MS;
    if (now < start) {
      last = now;
      return;
    }
    if (last > 0) frames.push(now - last);
    last = now;
    if (now - start < PERF_SAMPLE_MS) return;
    engine.onEndFrameObservable.remove(observer);
    const sorted = [...frames].sort((a, b) => a - b);
    const mean = frames.reduce((a, b) => a + b, 0) / Math.max(1, frames.length);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
    logger.info(
      `perf: ${frames.length} frames in ${PERF_SAMPLE_MS / 1000} s, mean ${mean.toFixed(2)} ms ` +
        `(${(1000 / mean).toFixed(0)} fps), p95 ${p95.toFixed(2)} ms`,
    );
  });
  return () => engine.onEndFrameObservable.remove(observer);
}
