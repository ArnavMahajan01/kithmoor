import { describe, expect, it } from "vitest";
import { tabTarget, trapTarget } from "./keyboard";

describe("trapTarget", () => {
  const items = ["a", "b", "c"];
  const base = { items, root: "root", inside: true, shift: false };

  it("lets the browser move focus in the middle of the dialog", () => {
    expect(trapTarget({ ...base, active: "a" })).toBeNull();
    expect(trapTarget({ ...base, active: "b", shift: true })).toBeNull();
  });

  it("wraps Tab on the last element to the first, and Shift+Tab on the first to the last", () => {
    expect(trapTarget({ ...base, active: "c" })).toBe("a");
    expect(trapTarget({ ...base, active: "a", shift: true })).toBe("c");
  });

  it("treats the dialog itself as before the first element", () => {
    expect(trapTarget({ ...base, active: "root", shift: true })).toBe("c");
    expect(trapTarget({ ...base, active: "root" })).toBeNull();
  });

  it("pulls focus that left the dialog back to the first element", () => {
    expect(trapTarget({ ...base, active: null, inside: false })).toBe("a");
    expect(trapTarget({ ...base, active: "outside", inside: false, shift: true })).toBe("a");
  });

  it("keeps focus on the dialog when there is nothing to focus", () => {
    expect(trapTarget({ ...base, items: [], active: "root" })).toBe("root");
  });

  it("wraps within a single element", () => {
    expect(trapTarget({ ...base, items: ["only"], active: "only" })).toBe("only");
    expect(trapTarget({ ...base, items: ["only"], active: "only", shift: true })).toBe("only");
  });
});

describe("tabTarget", () => {
  it("moves with the arrow keys and wraps at both ends", () => {
    expect(tabTarget("ArrowRight", 0, 3)).toBe(1);
    expect(tabTarget("ArrowRight", 2, 3)).toBe(0);
    expect(tabTarget("ArrowLeft", 0, 3)).toBe(2);
    expect(tabTarget("ArrowDown", 1, 3)).toBe(2);
    expect(tabTarget("ArrowUp", 1, 3)).toBe(0);
  });

  it("jumps with Home and End", () => {
    expect(tabTarget("Home", 2, 5)).toBe(0);
    expect(tabTarget("End", 0, 5)).toBe(4);
  });

  it("ignores other keys and an empty list", () => {
    expect(tabTarget("a", 0, 3)).toBeNull();
    expect(tabTarget("Tab", 0, 3)).toBeNull();
    expect(tabTarget("ArrowRight", 0, 0)).toBeNull();
  });
});
