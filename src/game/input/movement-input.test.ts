import { describe, expect, it } from "vitest";
import { createMovementInput } from "./movement-input";

export function key(
  target: EventTarget,
  type: "keydown" | "keyup",
  code: string,
  extra = {},
): Event {
  const event = Object.assign(new Event(type, { cancelable: true }), { code, ...extra });
  target.dispatchEvent(event);
  return event;
}

describe("keyboard movement (231)", () => {
  it("normalises diagonals, combines aliases and cancels opposing directions", () => {
    const target = new EventTarget();
    const input = createMovementInput({ target });
    expect(key(target, "keydown", "ArrowUp").defaultPrevented).toBe(true);
    key(target, "keydown", "KeyW");
    key(target, "keydown", "KeyD");
    expect(Math.hypot(input.read().x, input.read().y)).toBeCloseTo(1);
    key(target, "keydown", "KeyS");
    expect(input.read()).toEqual({ x: 1, y: 0, interact: false });
    key(target, "keyup", "ArrowUp");
    key(target, "keyup", "KeyW");
    expect(input.read().y).toBeLessThan(0);
    input.dispose();
  });
  it("releases movement on blur, text focus and UI suspension, and removes listeners", () => {
    const target = new EventTarget();
    let text = false;
    const input = createMovementInput({ target, textFocused: () => text });
    for (const event of ["blur", "focusin"]) {
      key(target, "keydown", "KeyW");
      target.dispatchEvent(new Event(event));
      expect(input.read().y).toBe(0);
    }
    key(target, "keydown", "KeyW");
    text = true;
    expect(input.read().y).toBe(0);
    expect(key(target, "keydown", "ArrowUp").defaultPrevented).toBe(false);
    text = false;
    input.setSuspended(true);
    key(target, "keydown", "KeyW");
    input.setSuspended(false);
    expect(input.read().y).toBe(0);
    expect(key(target, "keydown", "KeyW", { ctrlKey: true }).defaultPrevented).toBe(false);
    input.dispose();
    key(target, "keydown", "KeyW");
    expect(input.read().y).toBe(0);
  });
});

it("E and Space trigger once per press, consume once and respect text focus (234)", () => {
  const target = new EventTarget();
  let text = false;
  const input = createMovementInput({ target, textFocused: () => text });
  for (const code of ["KeyE", "Space"]) {
    key(target, "keydown", code);
    expect(input.read().interact).toBe(true);
    expect(input.read().interact).toBe(false);
    key(target, "keydown", code, { repeat: true });
    expect(input.read().interact).toBe(false);
    key(target, "keyup", code);
  }
  text = true;
  expect(key(target, "keydown", "Space").defaultPrevented).toBe(false);
  expect(input.read().interact).toBe(false);
  input.dispose();
});

it("uses remapped movement/interact keys live while retaining documented alternatives", async () => {
  const { DEFAULT_KEY_BINDINGS } = await import("@bridge/key-bindings");
  let bindings = { ...DEFAULT_KEY_BINDINGS, moveUp: "KeyY", interact: "KeyF" };
  const target = new EventTarget(),
    input = createMovementInput({ target, keyBindings: () => bindings });
  key(target, "keydown", "KeyW");
  expect(input.read().y).toBe(0);
  key(target, "keydown", "KeyY");
  expect(input.read().y).toBe(1);
  key(target, "keyup", "KeyY");
  key(target, "keydown", "KeyF");
  expect(input.read().interact).toBe(true);
  key(target, "keyup", "KeyF");
  key(target, "keydown", "Space");
  expect(input.read().interact).toBe(true);
  bindings = { ...bindings, moveUp: "KeyZ" };
  key(target, "keydown", "KeyY");
  expect(input.read().y).toBe(0);
  key(target, "keydown", "KeyZ");
  expect(input.read().y).toBe(1);
  input.dispose();
});
