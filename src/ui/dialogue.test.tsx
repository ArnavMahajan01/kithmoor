// @vitest-environment happy-dom
import { Journal } from "./journal";
import { afterEach, expect, it, vi } from "vitest";
import { signal } from "@preact/signals";
import { conversationId, eventId, locationId, npcId, objectId, rumorId } from "@shared/ids";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { WorldInteraction } from "@bridge/world-interaction";
import { Dialogue, dialogueAction, DIALOGUE_CLOSE_MS, OverheardLog } from "./dialogue";
import { SimProvider } from "./sim-context";
import type { SimFeed } from "./sim-feed";
import { ui } from "./state";
import { key, mount, type Mounted } from "./test-utils";

let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  ui.reset();
  vi.useRealTimers();
});
const id = conversationId("conv:1"),
  npc = npcId("npc:tom"),
  item = objectId("obj:rope");
function fixture() {
  const snapshot = signal<RenderSnapshot | null>({
    time: { day: 1, minute: 360 },
    speed: 1,
    paused: false,
    actors: [],
    objects: [],
    outcome: null,
    player: {
      location: locationId("loc:square"),
      activity: "idle",
      walking: null,
      inventory: [item],
      conversationId: id,
    },
    dialogue: {
      id,
      npcId: npc,
      turns: [],
      pending: false,
      ended: false,
      reason: null,
      partial: "",
      options: ["Hello!", "How are you?", "What happened?"],
      offer: null,
    },
  });
  const feed = {
    inputRejection: signal(0),
    snapshot,
    interaction: signal<WorldInteraction | null>(null),
    things: new Map([[item, { id: item, name: "Rope" }]]),
    people: new Map([[npc, "Tom"]]),
    places: new Map(),
    thinking: signal([]),
    modelStatus: signal({
      state: "offline" as const,
      model: "mock",
      queued: 0,
      inFlight: 0,
      averageLatencyMs: 0,
    }),
    send: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    setSpeed: vi.fn(),
    onEvents: () => () => {},
    dispose: vi.fn(),
  } satisfies SimFeed;
  return feed;
}
function button(text: string) {
  const found = Array.from(mounted!.container.querySelectorAll("button")).find(
    (element) => element.textContent === text,
  );
  if (!found) throw new Error(`No button ${text}`);
  return found;
}
it("opens Talk only for a selected nearby NPC, without optimistically opening a panel", () => {
  const feed = fixture();
  dialogueAction(feed, "Talk");
  expect(feed.send).not.toHaveBeenCalled();
  feed.interaction.value = {
    selected: () => ({ kind: "npc", targetId: npc }),
    request() {},
    onInteract: () => () => {},
  };
  feed.snapshot.value = {
    ...feed.snapshot.value!,
    player: { ...feed.snapshot.value!.player, conversationId: null },
  };
  dialogueAction(feed, "Talk");
  expect(feed.send).toHaveBeenCalledWith({ type: "talk", to: npc });
  expect(ui.openPanel.value).toBeNull();
});
it("sends text on Enter once, shows the counter, disables Send until reply and escapes while typing", async () => {
  const feed = fixture();
  mounted = await mount(
    <SimProvider feed={feed}>
      <Dialogue />
    </SimProvider>,
  );
  const input = mounted.container.querySelector("input")!;
  expect(input.maxLength).toBe(280);
  await mounted.act(() => {
    input.value = "Hello Tom";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(mounted.container.textContent).toContain("9/280");
  await mounted.act(() => {
    key(input, "Enter");
  });
  expect(feed.send).toHaveBeenCalledWith({
    type: "playerSay",
    conversationId: id,
    text: "Hello Tom",
  });
  expect(button("Send").disabled).toBe(true);
  await mounted.act(() => {
    key(input, "Escape");
  });
  expect(feed.send).toHaveBeenLastCalledWith({ type: "endConversation", conversationId: id });
  expect(mounted.container.querySelector("input")).toBeNull();
  expect(ui.inputBlocked()).toBe(false);
});
it("renders live history and suggestions as keyboard-accessible buttons", async () => {
  const feed = fixture();
  mounted = await mount(
    <SimProvider feed={feed}>
      <Dialogue />
    </SimProvider>,
  );
  expect(button("Hello!").tagName).toBe("BUTTON");
  await mounted.act(() => {
    button("Hello!").click();
  });
  expect(feed.send).toHaveBeenCalledWith({ type: "playerSay", conversationId: id, text: "Hello!" });
  await mounted.act(() => {
    const before = feed.snapshot.value!;
    feed.snapshot.value = {
      ...before,
      dialogue: {
        ...before.dialogue!,
        turns: [
          { speaker: npc, text: "Good morning.", eventId: eventId("evt:2"), time: before.time },
        ],
        pending: true,
        partial: "A new reply",
      },
    };
  });
  expect(mounted.container.querySelector('[role="log"]')?.textContent).toContain("Good morning.");
  expect(mounted.container.querySelector('[role="status"]')?.textContent).toBe("A new reply");
});
it("waits for an offer decision before the three-second automatic close", async () => {
  vi.useFakeTimers();
  const feed = fixture();
  feed.snapshot.value = {
    ...feed.snapshot.value!,
    dialogue: { ...feed.snapshot.value!.dialogue!, ended: true, offer: { objectId: item } },
  };
  mounted = await mount(
    <SimProvider feed={feed}>
      <Dialogue />
    </SimProvider>,
  );
  await mounted.act(() => {
    vi.advanceTimersByTime(10_000);
  });
  expect(button("Accept")).toBeTruthy();
  await mounted.act(() => {
    button("Decline").click();
  });
  expect(feed.send).toHaveBeenCalledWith({
    type: "resolveOffer",
    conversationId: id,
    accept: false,
  });
  await mounted.act(() => {
    feed.snapshot.value = {
      ...feed.snapshot.value!,
      dialogue: { ...feed.snapshot.value!.dialogue!, offer: null },
    };
  });
  await mounted.act(() => {
    vi.advanceTimersByTime(DIALOGUE_CLOSE_MS - 1);
  });
  expect(button("Goodbye")).toBeTruthy();
  await mounted.act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(mounted.container.querySelector(".dialogue-panel")).toBeNull();
});
it("opens a linked rumor without presenting it as a verified clue", async () => {
  const feed = fixture(),
    rumor = rumorId("rumor:1");
  feed.snapshot.value = {
    ...feed.snapshot.value!,
    overheard: [
      {
        eventId: eventId("evt:3"),
        speaker: npc,
        text: "Strange lights.",
        time: { day: 1, minute: 360 },
        rumorId: rumor,
      },
    ],
    journalRumors: [
      {
        id: rumor,
        statement: "Strange lights near the river.",
        source: npc,
        time: { day: 1, minute: 360 },
      },
    ],
  };
  mounted = await mount(
    <SimProvider feed={feed}>
      <OverheardLog />
      <Journal />
    </SimProvider>,
  );
  await mounted.act(() => {
    button("Overheard (1)").click();
  });
  await mounted.act(() => {
    button("Tom: Strange lights.").click();
  });
  expect(mounted.container.querySelector('[role="dialog"]')?.textContent).toContain(
    "Strange lights near the river.",
  );
  expect(mounted.container.textContent).toContain("unverified");
});

it("returns a rejected line to the draft and releases the send lock", async () => {
  const feed = fixture();
  mounted = await mount(
    <SimProvider feed={feed}>
      <Dialogue />
    </SimProvider>,
  );
  const input = mounted.container.querySelector<HTMLInputElement>(
    'input[aria-label="What do you say?"]',
  )!;
  await mounted.act(() => {
    input.value = "Please reconsider";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await mounted.act(() => {
    button("Send").click();
  });
  expect(button("Send").disabled).toBe(true);
  await mounted.act(() => {
    feed.inputRejection.value++;
  });
  expect(input.value).toBe("Please reconsider");
  expect(button("Send").disabled).toBe(false);
});
