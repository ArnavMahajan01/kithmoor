import { describe, expect, it } from "vitest";
import { record } from "../../memory/test-support";
import { mara } from "../../test-support";
import { memoryBlock, memoryLine, relativeTime } from "./memories";

const at = (day: number, hour: number, minute = 0) => ({ day, minute: hour * 60 + minute });

describe("relativeTime", () => {
  const now = at(5, 20);

  it("says just now for the last half hour", () => {
    expect(relativeTime(at(5, 19, 30), now)).toBe("just now");
    expect(relativeTime(now, now)).toBe("just now");
  });

  it("names the part of today", () => {
    expect(relativeTime(at(5, 6), now)).toBe("at dawn today");
    expect(relativeTime(at(5, 8), now)).toBe("this morning");
    expect(relativeTime(at(5, 12), now)).toBe("at midday today");
    expect(relativeTime(at(5, 15), now)).toBe("this afternoon");
    expect(relativeTime(at(5, 18), now)).toBe("this evening");
    expect(relativeTime(at(5, 2), now)).toBe("last night");
    expect(relativeTime(at(5, 21), at(5, 23))).toBe("tonight");
  });

  it("names the part of yesterday", () => {
    expect(relativeTime(at(4, 8), now)).toBe("yesterday morning");
    expect(relativeTime(at(4, 19), now)).toBe("yesterday evening");
    expect(relativeTime(at(4, 22), now)).toBe("last night");
  });

  it("counts days after that", () => {
    expect(relativeTime(at(3, 12), now)).toBe("2 days ago");
    expect(relativeTime(at(1, 6), now)).toBe("4 days ago");
  });
});

describe("memoryBlock", () => {
  it("lists memories oldest first with relative times and repeat counts, under one heading", () => {
    const now = at(2, 10);
    const block = memoryBlock(
      [
        record(mara, "Tom waited 20 minutes, fishing.", at(2, 7, 30), { count: 3 }),
        record(mara, 'Elda said: "Morning."', at(1, 19)),
      ],
      now,
    );
    expect(block).toBe(
      [
        "## What you remember",
        '- Yesterday evening: Elda said: "Morning."',
        "- This morning: Tom waited 20 minutes, fishing. (3 times)",
      ].join("\n"),
    );
  });

  it("is empty when there is nothing to remember, so the prompt leaves it out", () => {
    expect(memoryBlock([], at(1, 6))).toBe("");
  });

  it("shows the text only, never ids or scores", () => {
    const line = memoryLine(
      record(mara, "Tom picked up the rope.", at(1, 6), { importance: 9, subjects: ["obj:rope"] }),
      at(1, 9),
    );
    expect(line).toBe("- At dawn today: Tom picked up the rope.");
  });
});
