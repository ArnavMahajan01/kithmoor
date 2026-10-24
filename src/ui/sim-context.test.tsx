// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { SimClient } from "@bridge/sim-client";
import { npcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import type { PlayerCommand } from "@sim/player/commands";
import { DebugClock, formatGameTime } from "./debug-clock";
import { SimProvider, useSend, useSimEvents, useSnapshot } from "./sim-context";
import { createSimFeed } from "./sim-feed";
import { mount, type Mounted } from "./test-utils";

/** A client that records what the feed asks of it and lets the test push messages in. */
function fakeClient() {
  const snapshotListeners = new Set<(snapshot: RenderSnapshot) => void>();
  const eventListeners = new Set<(events: readonly WorldEvent[]) => void>();
  const thinkingListeners = new Set<(ids: readonly ReturnType<typeof npcId>[]) => void>();
  const sent: PlayerCommand[] = [];
  const requested = vi.fn();
  const client = {
    onError: () => () => {},
    send: (command: PlayerCommand) => void sent.push(command),
    requestSnapshot: requested,
    onSnapshot: (l: (s: RenderSnapshot) => void) => {
      snapshotListeners.add(l);
      return () => snapshotListeners.delete(l);
    },
    onEvents: (l: (e: readonly WorldEvent[]) => void) => {
      eventListeners.add(l);
      return () => eventListeners.delete(l);
    },
    onModelStatus: () => () => {},
    onThinking: (l: (ids: readonly ReturnType<typeof npcId>[]) => void) => {
      thinkingListeners.add(l);
      return () => thinkingListeners.delete(l);
    },
  } as unknown as SimClient;
  return {
    client,
    sent,
    requested,
    pushSnapshot: (snapshot: RenderSnapshot) => snapshotListeners.forEach((l) => l(snapshot)),
    pushEvents: (events: readonly WorldEvent[]) => eventListeners.forEach((l) => l(events)),
    pushThinking: (ids: readonly ReturnType<typeof npcId>[]) =>
      thinkingListeners.forEach((l) => l(ids)),
    listeners: () => snapshotListeners.size + eventListeners.size + thinkingListeners.size,
  };
}

const snapshotAt = (day: number, minute: number) =>
  ({ time: { day, minute } }) as unknown as RenderSnapshot;
const said = (text: string) => ({ type: "said", text }) as unknown as WorldEvent;

let mounted: Mounted | null = null;
afterEach(() => {
  mounted?.unmount();
  mounted = null;
});

describe("the sim feed", () => {
  it("asks for a snapshot straight away and keeps the newest", () => {
    const fake = fakeClient();
    const feed = createSimFeed(fake.client);
    expect(fake.requested).toHaveBeenCalledOnce();
    expect(feed.snapshot.value).toBeNull();
    fake.pushSnapshot(snapshotAt(1, 480));
    fake.pushSnapshot(snapshotAt(1, 490));
    expect(feed.snapshot.value?.time).toEqual({ day: 1, minute: 490 });
    fake.pushThinking([npcId("npc:mara")]);
    expect(feed.thinking.value).toEqual(["npc:mara"]);
  });

  it("sends commands to the client and stops every subscription when disposed", () => {
    const fake = fakeClient();
    const feed = createSimFeed(fake.client);
    const command = { type: "say", text: "hello" } as unknown as PlayerCommand;
    feed.send(command);
    expect(fake.sent).toEqual([command]);
    feed.onEvents(() => {});
    expect(fake.listeners()).toBe(4);
    feed.dispose();
    expect(fake.listeners()).toBe(1);
  });
});

describe("formatGameTime", () => {
  it("writes the day and a 24-hour clock", () => {
    expect(formatGameTime({ day: 1, minute: 460 })).toBe("Day 1, 07:40");
    expect(formatGameTime({ day: 12, minute: 0 })).toBe("Day 12, 00:00");
  });
});

describe("the hooks", () => {
  it("show the game time in a debug component", async () => {
    const fake = fakeClient();
    const feed = createSimFeed(fake.client);
    mounted = await mount(
      <SimProvider feed={feed}>
        <DebugClock />
      </SimProvider>,
    );
    expect(mounted.container.textContent).toBe("no world");
    await mounted.act(() => fake.pushSnapshot(snapshotAt(2, 75)));
    expect(mounted.container.textContent).toBe("Day 2, 01:15");
    await mounted.act(() => fake.pushSnapshot(snapshotAt(2, 80)));
    expect(mounted.container.textContent).toBe("Day 2, 01:20");
    feed.dispose();
  });

  it("useSnapshot is null without a world", async () => {
    function Probe() {
      return <p>{useSnapshot() === null ? "none" : "some"}</p>;
    }
    mounted = await mount(
      <SimProvider feed={null}>
        <Probe />
      </SimProvider>,
    );
    expect(mounted.container.textContent).toBe("none");
  });

  it("useSimEvents collects only events that pass the filter, newest kept up to the limit", async () => {
    const fake = fakeClient();
    const feed = createSimFeed(fake.client);
    function Log() {
      const events = useSimEvents((event) => event.type === "said", 2);
      return <p>{events.map((e) => (e as unknown as { text: string }).text).join("|")}</p>;
    }
    mounted = await mount(
      <SimProvider feed={feed}>
        <Log />
      </SimProvider>,
    );
    await mounted.act(() =>
      fake.pushEvents([said("one"), { type: "arrived" } as unknown as WorldEvent, said("two")]),
    );
    expect(mounted.container.textContent).toBe("one|two");
    await mounted.act(() => fake.pushEvents([said("three")]));
    expect(mounted.container.textContent).toBe("two|three");
    feed.dispose();
  });

  it("useSend sends through the feed, and does nothing without one", async () => {
    const fake = fakeClient();
    const feed = createSimFeed(fake.client);
    const command = { type: "say", text: "hi" } as unknown as PlayerCommand;
    function Button() {
      const send = useSend();
      return (
        <button type="button" onClick={() => send(command)}>
          go
        </button>
      );
    }
    mounted = await mount(
      <>
        <SimProvider feed={feed}>
          <Button />
        </SimProvider>
        <SimProvider feed={null}>
          <Button />
        </SimProvider>
      </>,
    );
    for (const button of Array.from(mounted.container.querySelectorAll("button"))) button.click();
    expect(fake.sent).toEqual([command]);
    feed.dispose();
  });
});

it("announces only new journal entries and clears unread status when opened", async () => {
  const { ui } = await import("./state");
  ui.reset();
  const fake = fakeClient(),
    feed = createSimFeed(fake.client);
  const first = { ...snapshotAt(1, 480), journalCounts: { clues: 2, rumors: 1 } };
  fake.pushSnapshot(first);
  expect(ui.toasts.value).toHaveLength(0);
  fake.pushSnapshot({ ...first, journalCounts: { clues: 3, rumors: 1 } });
  expect(ui.toasts.value.map((t) => t.message)).toEqual(["New clue"]);
  expect(ui.journalUnread.value).toBe(true);
  fake.pushSnapshot({ ...first, journalCounts: { clues: 3, rumors: 1 } });
  expect(ui.toasts.value).toHaveLength(1);
  ui.open("journal");
  expect(ui.journalUnread.value).toBe(false);
  fake.pushSnapshot({ ...first, journalCounts: { clues: 3, rumors: 2 } });
  expect(ui.toasts.value.map((t) => t.message)).toEqual(["New clue", "New rumor"]);
  expect(ui.journalUnread.value).toBe(false);
  feed.dispose();
  ui.reset();
});
