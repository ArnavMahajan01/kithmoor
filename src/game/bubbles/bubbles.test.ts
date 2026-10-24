import { describe, expect, it } from "vitest";
import type { NpcId } from "@shared/ids";
import { ACTIVITY_LOOKS } from "@content/activities";
import { activityLook } from "../actors/activity-look";
import { ACTIVITY_ICON_SVG } from "./activity-icons";
import { distanceScale, FULL_SIZE_DISTANCE, onScreen, SCALE_RANGE } from "./bubble-layer";
import { createBubbleQueue, MAX_WAITING } from "./bubble-queue";
import {
  CHARS_PER_LINE,
  LINES_PER_PAGE,
  pageSeconds,
  paginate,
  READING,
  wrapLines,
} from "./speech-text";
import { pointerOver } from "./villager-bubbles";

const MARA = "npc:mara" as NpcId;
const TOM = "npc:tom" as NpcId;

describe("bubble placement (244)", () => {
  it("hides points behind the camera or off the screen, keeping a margin for wide bubbles", () => {
    expect(onScreen({ x: 100, y: 100, depth: 0.5 }, 800, 600)).toBe(true);
    expect(onScreen({ x: 100, y: 100, depth: 1.2 }, 800, 600)).toBe(false);
    expect(onScreen({ x: 100, y: 100, depth: -0.1 }, 800, 600)).toBe(false);
    expect(onScreen({ x: -50, y: 100, depth: 0.5 }, 800, 600)).toBe(true);
    expect(onScreen({ x: 1000, y: 100, depth: 0.5 }, 800, 600)).toBe(false);
  });

  it("shrinks a little with distance, within limits", () => {
    expect(distanceScale(FULL_SIZE_DISTANCE)).toBe(1);
    expect(distanceScale(60)).toBeCloseTo(0.75);
    expect(distanceScale(26)).toBe(SCALE_RANGE.max);
    expect(distanceScale(500)).toBe(SCALE_RANGE.min);
  });

  it("knows when the pointer is over a villager on the screen (249)", () => {
    const screen = { feet: { x: 200, y: 300 }, head: { x: 200, y: 240 } };
    expect(pointerOver(screen, { x: 210, y: 280 })).toBe(true);
    expect(pointerOver(screen, { x: 240, y: 280 })).toBe(false);
    expect(pointerOver(screen, { x: 200, y: 310 })).toBe(false);
    expect(pointerOver(null, { x: 200, y: 280 })).toBe(false);
    expect(pointerOver(screen, null)).toBe(false);
  });
});

describe("speech text (246)", () => {
  it("wraps at 28 characters a line, cutting a word longer than a line", () => {
    const lines = wrapLines("I saw someone near the chapel last night, carrying a lantern");
    expect(lines.every((line) => line.length <= CHARS_PER_LINE)).toBe(true);
    expect(lines.join(" ")).toBe("I saw someone near the chapel last night, carrying a lantern");
    expect(wrapLines("x".repeat(30))).toEqual(["x".repeat(28), "xx"]);
  });

  it("pages long lines three lines at a time", () => {
    const long =
      "The relic was in its place at dusk, I am sure of it, because I polished the glass myself and locked the case before I went home to eat.";
    const pages = paginate(long);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.every((page) => page.length <= LINES_PER_PAGE)).toBe(true);
    expect(pages.flat().join(" ")).toBe(long);
    expect(paginate("Morning.")).toEqual([["Morning."]]);
  });

  it("keeps longer pages up longer, within limits", () => {
    expect(pageSeconds(["Hi."])).toBeGreaterThanOrEqual(5);
    expect(pageSeconds(["Hi."])).toBe(READING.min);
    expect(pageSeconds(["x".repeat(28), "x".repeat(28)])).toBeGreaterThan(
      pageSeconds(["x".repeat(28)]),
    );
    expect(pageSeconds(["x".repeat(28), "x".repeat(28), "x".repeat(28)])).toBeLessThanOrEqual(
      READING.max,
    );
  });
});

describe("bubble queue (245, 247)", () => {
  it("lets a solo line finish before the same speaker's conversation line starts", () => {
    const queue = createBubbleQueue();
    queue.say({ speaker: MARA, text: "Morning.", conversationId: null });
    queue.update(1);
    queue.say({ speaker: MARA, text: "Did you see Tom?", conversationId: "conv:1" });
    expect(queue.view(MARA)).toMatchObject({ lines: ["Morning."] });
    queue.update(pageSeconds(["Morning."]) - 1);
    expect(queue.view(MARA)).toMatchObject({ lines: ["Did you see Tom?"] });
    queue.update(pageSeconds(["Did you see Tom?"]) - 0.1);
    expect(queue.view(MARA)).toMatchObject({ lines: ["Did you see Tom?"] });
    queue.update(0.2);
    expect(queue.view(MARA)).toBeNull();
  });

  it("gives a blocked conversation speaker their full reading time without preempting another line", () => {
    const queue = createBubbleQueue();
    queue.say({ speaker: TOM, text: "Morning.", conversationId: "conv:1" });
    queue.say({ speaker: MARA, text: "Hello, Tom.", conversationId: "conv:1" });
    queue.say({ speaker: MARA, text: "A long morning by the river.", conversationId: null });
    const soloSeconds = pageSeconds(["A long morning by the river."]);
    queue.update(pageSeconds(["Morning."]));
    expect(queue.view(TOM)).toBeNull();
    expect(queue.view(MARA)).toMatchObject({ lines: ["A long morning by the river."] });
    queue.update(soloSeconds - pageSeconds(["Morning."]));
    expect(queue.view(MARA)).toMatchObject({ lines: ["Hello, Tom."] });
    queue.update(pageSeconds(["Hello, Tom."]) - 0.1);
    expect(queue.view(MARA)).toMatchObject({ lines: ["Hello, Tom."] });
  });

  it("shows thinking while a model call waits, and speech replaces it", () => {
    const queue = createBubbleQueue();
    queue.setThinking([MARA]);
    expect(queue.view(MARA)).toEqual({ kind: "thinking" });
    queue.say({ speaker: MARA, text: "Good morning.", conversationId: null });
    expect(queue.view(MARA)).toMatchObject({ kind: "speech", lines: ["Good morning."] });
    expect(queue.speaking(MARA)).toBe(true);
    queue.update(READING.max);
    expect(queue.view(MARA)).toEqual({ kind: "thinking" });
    queue.setThinking([]);
    expect(queue.view(MARA)).toBeNull();
  });

  it("alternates a conversation's speakers in order, one bubble at a time", () => {
    const queue = createBubbleQueue();
    queue.say({ speaker: MARA, text: "Did you see the relic?", conversationId: "conv:1" });
    queue.say({ speaker: TOM, text: "Not since the feast.", conversationId: "conv:1" });
    queue.say({ speaker: MARA, text: "Strange.", conversationId: "conv:1" });
    expect(queue.view(MARA)?.kind).toBe("speech");
    expect(queue.view(TOM)).toBeNull();
    queue.update(pageSeconds(["Did you see the relic?"]));
    expect(queue.view(MARA)).toBeNull();
    expect(queue.view(TOM)).toMatchObject({ lines: ["Not since the feast."] });
    queue.update(pageSeconds(["Not since the feast."]));
    expect(queue.view(TOM)).toBeNull();
    expect(queue.view(MARA)).toMatchObject({ lines: ["Strange."] });
  });

  it("pages a long line, and drops the oldest waiting lines beyond the limit", () => {
    const queue = createBubbleQueue();
    const long = "word ".repeat(40).trim();
    queue.say({ speaker: MARA, text: long, conversationId: null });
    const first = queue.view(MARA);
    expect(first).toMatchObject({ page: 1, pages: paginate(long).length });
    queue.update(pageSeconds(paginate(long)[0]!));
    expect(queue.view(MARA)).toMatchObject({ page: 2 });
    for (let i = 0; i < MAX_WAITING + 2; i += 1)
      queue.say({ speaker: MARA, text: `line ${i}`, conversationId: null });
    // Finish the long line: the next shown is the oldest line kept (lines 0 and 1 were dropped).
    const rest = paginate(long)
      .slice(1)
      .reduce((sum, page) => sum + pageSeconds(page), 0);
    queue.update(rest);
    expect(queue.view(MARA)).toMatchObject({ lines: ["line 2"] });
  });
});

describe("activity icons (248)", () => {
  it("finds an activity's icon and pose by its words; unknown gives nothing", () => {
    expect(activityLook("sleeping")).toEqual({ pose: "sleep", icon: "sleep" });
    expect(activityLook("Fishing by the river")).toEqual({ pose: "fish", icon: "fish" });
    expect(activityLook("having a drink")).toEqual({ pose: "sit", icon: "drink" });
    expect(activityLook("tending the chapel")).toEqual({});
    expect(activityLook("idle")).toEqual({});
    expect(activityLook("constructor")).toEqual({});
  });

  it("draws every icon the content names", () => {
    for (const look of Object.values(ACTIVITY_LOOKS))
      if (look.icon) expect(ACTIVITY_ICON_SVG[look.icon]).toMatch(/^<svg /);
    // A sleeping villager shows a z.
    expect(ACTIVITY_ICON_SVG.sleep).toContain("M4 9h7l-7 9h7");
  });
});

it("applies live text speed and bubble duration without rewinding revealed text", () => {
  let preferences = { textSpeed: 5, bubbleDuration: 20 };
  const queue = createBubbleQueue(() => preferences);
  queue.say({ speaker: MARA, text: "Hello world", conversationId: null });
  queue.update(1);
  expect(queue.view(MARA)).toMatchObject({ kind: "speech", lines: ["Hello"] });
  preferences = { textSpeed: 10, bubbleDuration: 20 };
  queue.update(0.5);
  expect(queue.view(MARA)).toMatchObject({ lines: ["Hello worl"] });
  queue.update(5);
  expect(queue.view(MARA)).toMatchObject({ lines: ["Hello world"] });
  preferences = { textSpeed: 10, bubbleDuration: 2 };
  queue.update(0.1);
  expect(queue.view(MARA)).toBeNull();
});
