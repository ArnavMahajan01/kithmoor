import { describe, expect, it } from "vitest";
import { keepAwakeCommand } from "./keep-awake";

describe("keeping the machine awake for long runs", () => {
  it("uses caffeinate on macOS, tied to this process", () => {
    expect(keepAwakeCommand("darwin", 123)).toEqual(["caffeinate", "-i", "-w", "123"]);
  });

  it("does nothing elsewhere", () => {
    expect(keepAwakeCommand("linux", 123)).toBeNull();
    expect(keepAwakeCommand("win32", 123)).toBeNull();
  });
});
