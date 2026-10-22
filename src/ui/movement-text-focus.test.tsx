// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMovementInput } from "../game/input/movement-input";
import { TextInput } from "./components/text-input";
import { Modal } from "./components/modal";
import { ui } from "./state";
import { mount, type Mounted } from "./test-utils";

// Spec 270's check, with the real pieces on both sides: typing "w" in a text field does not move the player, and the
// keys come back when the field loses focus. The game side is wired as the world state wires it (`inputBlocked`).

function press(target: EventTarget, code: string): void {
  target.dispatchEvent(
    Object.assign(new Event("keydown", { bubbles: true, cancelable: true }), { code }),
  );
}

let mounted: Mounted | null = null;
beforeEach(() => ui.reset());
afterEach(() => {
  mounted?.unmount();
  mounted = null;
});

describe("typing in the overlay and the player's movement keys", () => {
  it("does not move the player while a text field has focus", async () => {
    mounted = await mount(<TextInput label="Say" value="" onInput={() => {}} />);
    const input = createMovementInput({ target: window, textFocused: () => ui.inputBlocked() });
    const field = mounted.container.querySelector("input")!;

    press(window, "KeyW");
    expect(input.read().y).toBe(1);
    input.read();

    await mounted.act(() => {
      field.focus();
    });
    // The key press comes from the field, and bubbles to the window like a real one.
    press(field, "KeyW");
    press(window, "KeyD");
    expect(input.read()).toEqual({ x: 0, y: 0, interact: false });

    await mounted.act(() => {
      field.blur();
    });
    press(window, "KeyW");
    expect(input.read().y).toBe(1);
    input.dispose();
  });

  it("does not move the player while a modal is open either", async () => {
    mounted = await mount(
      <Modal open onClose={() => {}} title="Pause">
        text
      </Modal>,
    );
    const input = createMovementInput({ target: window, textFocused: () => ui.inputBlocked() });
    press(window, "KeyA");
    expect(input.read()).toEqual({ x: 0, y: 0, interact: false });
    input.dispose();
  });
});
