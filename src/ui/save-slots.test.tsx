// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { signal } from "@preact/signals";
import type { SaveSlotSummary } from "@bridge/save-slots";
import { locationId } from "@shared/ids";
import { SaveSlots } from "./save-slots";
import { SimProvider } from "./sim-context";
import type { SimFeed } from "./sim-feed";
import { mount, type Mounted } from "./test-utils";
import { ui } from "./state";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
});
it("lists four slots, saves then refreshes metadata and loads the selected slot", async () => {
  const slots: SaveSlotSummary[] = ["manual-1", "manual-2", "manual-3", "auto"].map((slot) => ({
    slot: slot as SaveSlotSummary["slot"],
    status: "empty",
    savedAt: null,
    meta: null,
  }));
  const save = vi.fn((slot: string) => {
    const entry = slots.find((s) => s.slot === slot)!;
    entry.status = "valid";
    entry.savedAt = "2026-10-24T00:00:00.000Z";
    entry.meta = { day: 3, location: locationId("loc:square"), mysteryId: "stolen-relic" };
    return Promise.resolve("{}");
  });
  const load = vi.fn(() => Promise.resolve());
  const feed = {
    snapshot: signal(null),
    places: new Map([["loc:square", "Village Square"]]),
    listSaves: () => Promise.resolve(structuredClone(slots)),
    save,
    load,
  } as unknown as SimFeed;
  mounted = await mount(
    <SimProvider feed={feed}>
      <SaveSlots mode="save" onClose={() => {}} />
    </SimProvider>,
  );
  const button = (label: string) =>
    mounted!.container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  expect(mounted.container.querySelectorAll(".save-slot")).toHaveLength(4);
  expect(button("Load slot 1").disabled).toBe(true);
  await mounted.act(() => button("Save to slot 1").click());
  await mounted.act(() => Promise.resolve());
  await mounted.act(() => Promise.resolve());
  expect(save).toHaveBeenCalledWith("manual-1");
  expect(mounted.container.textContent).toContain("Day 3 · Village Square");
  expect(button("Load slot 1").disabled).toBe(false);
  await mounted.act(() => button("Load slot 1").click());
  expect(load).toHaveBeenCalledWith("manual-1");
});
