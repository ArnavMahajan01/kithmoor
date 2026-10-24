// @vitest-environment happy-dom
import { signal } from "@preact/signals";
import { afterEach, expect, it, vi } from "vitest";
import { Journal } from "./journal";
import { SimProvider } from "./sim-context";
import type { SimFeed } from "./sim-feed";
import { ui } from "./state";
import { key, mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
});
it("opens a six-tab parchment book and closes with Escape", async () => {
  const feed = {
    snapshot: signal(null),
    people: new Map(),
    getJournal: () =>
      Promise.resolve({
        clues: [],
        rumors: [],
        notes: [],
        clueDetails: [],
        rumorDetails: [],
        metPeople: [],
        people: [],
        places: [],
        visitedPlaces: [],
      }),
  } as unknown as SimFeed;
  ui.open("journal");
  mounted = await mount(
    <SimProvider feed={feed}>
      <Journal />
    </SimProvider>,
  );
  expect(mounted.container.querySelectorAll('[role="tab"]')).toHaveLength(6);
  expect(mounted.container.querySelector('[role="dialog"]')?.textContent).toContain("Journal");
  await mounted.act(() => {
    key(document, "Escape");
  });
  expect(ui.openPanel.value).toBeNull();
});

it("labels a known clue with its verified status, source and day", async () => {
  const { factId, npcId } = await import("@shared/ids");
  const tom = npcId("npc:tom");
  const feed = {
    snapshot: signal(null),
    people: new Map([[tom, "Tom"]]),
    getJournal: () =>
      Promise.resolve({
        clues: [],
        rumors: [],
        notes: [],
        clueDetails: [
          {
            factId: factId("fact:test"),
            source: tom,
            time: { day: 2, minute: 400 },
            statement: "Tom saw a lantern.",
            verified: true,
          },
        ],
      }),
  } as unknown as SimFeed;
  ui.open("journal");
  mounted = await mount(
    <SimProvider feed={feed}>
      <Journal />
    </SimProvider>,
  );
  expect(mounted.container.textContent).toContain("Tom saw a lantern.");
  expect(mounted.container.textContent).toContain("Verified");
  expect(mounted.container.textContent).toContain("Tom told you, Day 2");
});

it("requires confirmation and preserves the selected case after cancellation", async () => {
  const { JournalViewSchema } = await import("@bridge/journal-view");
  const { factId, npcId } = await import("@shared/ids");
  const mara = npcId("npc:mara"),
    clue = factId("fact:one"),
    send = vi.fn();
  const view = JournalViewSchema.parse({
    clues: [],
    rumors: [],
    notes: [],
    canAccuse: true,
    clueDetails: [
      {
        factId: clue,
        source: "witnessed",
        time: { day: 2, minute: 400 },
        statement: "A lantern was seen.",
        verified: true,
      },
    ],
  });
  const feed = {
    snapshot: signal(null),
    people: new Map([[mara, "Mara"]]),
    getJournal: () => Promise.resolve(view),
    send,
  } as unknown as SimFeed;
  ui.open("journal");
  ui.journalTab.value = "accuse";
  mounted = await mount(
    <SimProvider feed={feed}>
      <Journal />
    </SimProvider>,
  );
  const button = (text: string) =>
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")].find(
      (b) => b.textContent?.trim() === text,
    )!;
  await mounted.act(() => {
    const select = mounted!.container.querySelector<HTMLSelectElement>(
      'select[aria-label="Accused villager"]',
    )!;
    select.value = mara;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    mounted!.container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
  });
  await mounted.act(() => {
    button("Review accusation").click();
  });
  expect(send).not.toHaveBeenCalled();
  expect(mounted.container.textContent).toContain("A final accusation ends this run");
  await mounted.act(() => {
    button("Keep investigating").click();
  });
  expect(mounted.container.querySelector<HTMLSelectElement>("select")?.value).toBe(mara);
  await mounted.act(() => {
    button("Review accusation").click();
  });
  await mounted.act(() => {
    button("Confirm accusation").click();
  });
  expect(send).toHaveBeenCalledWith({ type: "accuse", npc: mara, factIds: [clue] });
});
