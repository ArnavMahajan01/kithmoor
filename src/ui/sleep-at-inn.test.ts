// @vitest-environment happy-dom
import { signal } from "@preact/signals";
import { afterEach, expect, it, vi } from "vitest";
import { INN_BED } from "@content/objects";
import { TAVERN } from "@content/locations";
import { buildRenderSnapshot } from "@bridge/render-snapshot";
import { startingWorld } from "@bridge/starting-world";
import { sleepAtInn, cancelSleepPresentation } from "./sleep-at-inn";
import type { SimFeed } from "./sim-feed";
import { ui } from "./state";
const snapshot = () => {
  const base = startingWorld(42, "stolen-relic");
  return buildRenderSnapshot(
    { ...base, time: { day: 1, minute: 22 * 60 }, player: { ...base.player, location: TAVERN } },
    { speed: 1, paused: false },
  );
};
afterEach(() => {
  cancelSleepPresentation();
  ui.reset();
});
it("blocks controls only during the owned transition and shows the returned morning", async () => {
  ui.reducedMotion.value = true;
  const sleep = vi.fn(() => Promise.resolve({ day: 2, minute: 360 }));
  const feed = { snapshot: signal(snapshot()), sleep } as unknown as SimFeed;
  const pending = sleepAtInn(feed, INN_BED);
  expect(ui.inputBlocked()).toBe(true);
  await pending;
  expect(sleep).toHaveBeenCalledWith(INN_BED);
  expect(ui.inputBlocked()).toBe(false);
  expect(ui.dayCard.value).toBe(2);
});
it("ignores a late completion after the world presentation was cancelled", async () => {
  ui.reducedMotion.value = true;
  let finish: ((value: { day: number; minute: number }) => void) | undefined;
  const feed = {
    snapshot: signal(snapshot()),
    sleep: () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  } as unknown as SimFeed;
  const pending = sleepAtInn(feed, INN_BED);
  cancelSleepPresentation();
  finish?.({ day: 2, minute: 360 });
  await pending;
  expect(ui.sleeping.value).toBe(false);
  expect(ui.dayCard.value).toBeNull();
});
