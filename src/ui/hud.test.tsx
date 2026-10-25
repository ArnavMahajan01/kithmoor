// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { locationId } from "@shared/ids";
import { signal } from "@preact/signals";
import type { ModelStatus } from "@bridge/model-status";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import { Hud, clockIcon } from "./hud";
import { SimProvider } from "./sim-context";
import { createSimFeed, simErrorMessage, startingModelStatus, type SimFeed } from "./sim-feed";
import type { Ready, SimClient, SimError } from "@bridge/sim-client";
import { ui } from "./state";
import { key, mount, type Mounted } from "./test-utils";

let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
});

function fixture(paused = false) {
  const snapshot = signal({
    time: { day: 3, minute: 460 },
    speed: 1,
    paused,
    actors: [],
    objects: [],
    outcome: null,
    player: {
      location: locationId("loc:square"),
      activity: "idle",
      walking: null,
      inventory: [],
      conversationId: null,
    },
  } as RenderSnapshot);
  const feed = {
    snapshot,
    thinking: signal([]),
    modelStatus: signal<ModelStatus>({
      state: "ready",
      model: "qwen2.5:1.5b",
      queued: 0,
      inFlight: 0,
      averageLatencyMs: 0,
    }),
    things: new Map(),
    people: new Map(),
    interaction: signal(null),
    places: new Map([
      ["loc:square", "Village Square"],
      ["loc:well", "The Well"],
    ]),
    pause: vi.fn(),
    resume: vi.fn(),
    setSpeed: vi.fn(),
    send: vi.fn(),
    onEvents: () => () => {},
    dispose: vi.fn(),
  } satisfies SimFeed;
  return feed;
}

it("updates clock, location and selected speed from snapshots", async () => {
  const feed = fixture();
  mounted = await mount(
    <SimProvider feed={feed}>
      <Hud />
    </SimProvider>,
  );
  expect(mounted.container.textContent).toContain("Day 3 · 07:40");
  expect(mounted.container.textContent).toContain("Village Square");
  await mounted.act(() => {
    feed.snapshot.value = {
      ...feed.snapshot.value,
      time: { day: 4, minute: 0 },
      speed: 4,
      player: { ...feed.snapshot.value.player, location: locationId("loc:well") },
    };
  });
  expect(mounted.container.textContent).toContain("Day 4 · 00:00");
  expect(mounted.container.textContent).toContain("The Well");
  expect(
    mounted.container.querySelector('[aria-label="Speed 4×"]')?.getAttribute("aria-pressed"),
  ).toBe("true");
  mounted.container.querySelector<HTMLButtonElement>('[aria-label="Speed 2×"]')!.click();
  expect(feed.setSpeed).toHaveBeenCalledWith(2);
});

it("opens Journal and guards Talk, typing and modifier keys", async () => {
  mounted = await mount(
    <SimProvider feed={fixture()}>
      <Hud />
    </SimProvider>,
  );
  for (const letter of ["t", "j"]) {
    ui.reset();
    await mounted.act(() => {
      key(document, letter);
    });
    if (letter === "t") expect(ui.toasts.value).toHaveLength(1);
    else expect(ui.openPanel.value).toBe("journal");
  }
  ui.reset();
  const input = document.createElement("input");
  document.body.append(input);
  input.focus();
  await mounted.act(() => {
    key(input, "e");
    key(input, "Escape");
  });
  expect(ui.toasts.value).toHaveLength(0);
  expect(mounted.container.querySelector('[role="dialog"]')).toBeNull();
  input.remove();
  await mounted.act(() => {
    key(document, "j", { ctrlKey: true });
  });
  expect(ui.toasts.value).toHaveLength(0);
});

it("pauses on Escape and resumes exactly once when the modal closes", async () => {
  const feed = fixture();
  mounted = await mount(
    <SimProvider feed={feed}>
      <Hud />
    </SimProvider>,
  );
  await mounted.act(() => {
    key(document, "Escape");
  });
  expect(feed.pause).toHaveBeenCalledOnce();
  expect(ui.inputBlocked()).toBe(true);
  await mounted.act(() => {
    key(document, "Escape");
  });
  expect(feed.resume).toHaveBeenCalledOnce();
  expect(ui.inputBlocked()).toBe(false);
});

it("does not resume a simulation that was already paused", async () => {
  const feed = fixture(true);
  mounted = await mount(
    <SimProvider feed={feed}>
      <Hud />
    </SimProvider>,
  );
  await mounted.act(() => {
    key(document, "Escape");
  });
  await mounted.act(() => {
    key(document, "Escape");
  });
  expect(feed.resume).not.toHaveBeenCalled();
});

it("uses existing day boundaries and sanitizes production error details", () => {
  expect([299, 300, 419, 420, 1079, 1080, 1259, 1260].map(clockIcon)).toEqual([
    "moon",
    "dawn",
    "dawn",
    "sun",
    "sun",
    "dusk",
    "dusk",
    "moon",
  ]);
  expect(simErrorMessage("private endpoint", true)).toBe("private endpoint");
  expect(simErrorMessage("private endpoint", false)).not.toContain("private endpoint");
});

it("shows worker errors and unsubscribes when the feed is disposed", () => {
  let listener: ((error: SimError) => void) | undefined;
  const stop = vi.fn();
  const resume = vi.fn();
  const client = {
    onError: (next: (error: SimError) => void) => {
      listener = next;
      return stop;
    },
    onEvents: () => () => {},
    onSnapshot: () => () => {},
    onThinking: () => () => {},
    onModelStatus: () => () => {},
    requestSnapshot: vi.fn(),
    resume,
  } as unknown as SimClient;
  const feed = createSimFeed(client);
  listener!({ message: "forced worker error", stopped: false });
  expect(ui.toasts.value[0]?.message).toBe("forced worker error");
  feed.dispose();
  feed.resume();
  expect(stop).toHaveBeenCalledOnce();
  expect(resume).not.toHaveBeenCalled();
});

const MODEL = { model: "qwen2.5:1.5b", queued: 0, inFlight: 0, averageLatencyMs: 0 };

it("shows the model status dot: green, amber, red or grey, with the words on hover and for screen readers", async () => {
  const feed = fixture();
  mounted = await mount(
    <SimProvider feed={feed}>
      <Hud />
    </SimProvider>,
  );
  const dot = () => mounted!.container.querySelector<HTMLElement>(".hud-model")!;
  expect(dot().className).toContain("hud-model--ready");
  expect(dot().getAttribute("role")).toBe("img");
  expect(dot().getAttribute("aria-label")).toContain(
    "qwen2.5:1.5b is ready. 0 waiting, 0 running.",
  );

  await mounted.act(() => {
    feed.modelStatus.value = {
      ...MODEL,
      state: "busy",
      queued: 4,
      inFlight: 1,
      averageLatencyMs: 12_400,
    };
  });
  expect(dot().className).toContain("hud-model--busy");
  expect(dot().getAttribute("aria-label")).toContain("4 waiting, 1 running, calls take about 12 s");

  await mounted.act(() => {
    feed.modelStatus.value = { ...MODEL, state: "down" };
  });
  expect(dot().className).toContain("hud-model--down");
  expect(dot().getAttribute("aria-label")).toContain("not answering");

  await mounted.act(() => {
    feed.modelStatus.value = { ...MODEL, state: "offline", model: "mock" };
  });
  expect(dot().className).toContain("hud-model--offline");
  expect(dot().getAttribute("aria-label")).toContain("no language model");

  // The state is an icon too, never colour alone: each state draws a different picture.
  const icons = new Set<string | null>();
  for (const state of ["offline", "checking", "ready", "busy", "down"] as const) {
    await mounted.act(() => {
      feed.modelStatus.value = { ...MODEL, state };
    });
    icons.add(dot().querySelector("img")?.getAttribute("src") ?? null);
  }
  expect(icons.size).toBe(5);

  // On hover the tooltip shows the text.
  await mounted.act(() => {
    dot().parentElement!.dispatchEvent(new MouseEvent("mouseenter"));
  });
  expect(mounted.container.querySelector("[role=tooltip]")?.textContent).toContain("not answering");
});

it("starts the dot as offline for the offline brain and checking for a real model", () => {
  expect(startingModelStatus(undefined).state).toBe("offline");
  expect(startingModelStatus({ model: "mock" } as Ready).state).toBe("offline");
  expect(startingModelStatus({ model: "replay" } as Ready).state).toBe("offline");
  expect(startingModelStatus({ model: "qwen2.5:1.5b" } as Ready)).toMatchObject({
    state: "checking",
    model: "qwen2.5:1.5b",
  });
});

it("follows the worker's status messages and stops when the feed is disposed", () => {
  let listener: ((status: ModelStatus) => void) | undefined;
  const stop = vi.fn();
  const client = {
    onError: () => () => {},
    onEvents: () => () => {},
    onSnapshot: () => () => {},
    onThinking: () => () => {},
    onModelStatus: (next: (status: ModelStatus) => void) => {
      listener = next;
      return stop;
    },
    requestSnapshot: vi.fn(),
  } as unknown as SimClient;
  const feed = createSimFeed(client, {
    model: "qwen2.5:1.5b",
    places: [],
    things: [],
    people: [],
  } as unknown as Ready);
  expect(feed.modelStatus.value.state).toBe("checking");
  listener!({ ...MODEL, state: "down" });
  expect(feed.modelStatus.value.state).toBe("down");
  feed.dispose();
  expect(stop).toHaveBeenCalledOnce();
});

it("shows the safe blocked-input message in production without exposing arbitrary worker errors", () => {
  expect(simErrorMessage("Your character wouldn't say that.", false)).toBe(
    "Your character wouldn't say that.",
  );
  expect(simErrorMessage("private debug", false)).toBe(
    "Something went wrong in the village simulation.",
  );
});

it("explains adaptive slow time while preserving the selected speed button", async () => {
  const feed = fixture();
  feed.snapshot.value = {
    ...feed.snapshot.value,
    speed: 0.5,
    requestedSpeed: 1,
    adaptiveTimeScale: 0.5,
  };
  mounted = await mount(
    <SimProvider feed={feed}>
      <Hud />
    </SimProvider>,
  );
  expect(mounted.container.textContent).toContain("Time slows while nearby villagers think.");
  expect(
    mounted.container.querySelector('[aria-label="Speed 1×"]')?.getAttribute("aria-pressed"),
  ).toBe("true");
  await mounted.act(() => {
    feed.snapshot.value = { ...feed.snapshot.value, speed: 1, adaptiveTimeScale: 1 };
  });
  expect(mounted.container.textContent).not.toContain("Time slows while nearby villagers think.");
});
