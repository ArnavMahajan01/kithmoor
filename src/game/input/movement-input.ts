import { DEFAULT_KEY_BINDINGS, type KeyBindings } from "@bridge/key-bindings";
import type { InputSource } from "./input-state";

export function isTextEntry(target: EventTarget | null | undefined): boolean {
  return (
    typeof Element !== "undefined" &&
    target instanceof Element &&
    !!target.closest("input, textarea, select, [contenteditable]")
  );
}

/** O(1) work and space; clears held keys on focus changes so returning cannot cause a stuck walk. */
export function createMovementInput(
  options: {
    readonly target?: EventTarget | null;
    readonly keyBindings?: () => KeyBindings;
    readonly textFocused?: () => boolean;
  } = {},
): InputSource {
  const target =
    options.target === undefined ? (typeof window === "undefined" ? null : window) : options.target;
  const bindings = () => options.keyBindings?.() ?? DEFAULT_KEY_BINDINGS;
  const held = new Set<string>();
  let suspended = false;
  let interact = false;
  const blocked = () =>
    suspended || (options.textFocused?.() ?? isTextEntry(globalThis.document?.activeElement));
  const clear = () => {
    held.clear();
    interact = false;
  };
  const keydown = (event: Event) => {
    const e = event as KeyboardEvent;
    const keys = bindings();
    if (
      ![
        keys.moveUp,
        keys.moveDown,
        keys.moveLeft,
        keys.moveRight,
        keys.interact,
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Space",
      ].includes(e.code)
    )
      return;
    if (blocked() || isTextEntry(e.target) || e.ctrlKey || e.metaKey || e.altKey) {
      clear();
      return;
    }
    e.preventDefault();
    if ((e.code === keys.interact || e.code === "Space") && !e.repeat && !held.has(e.code))
      interact = true;
    held.add(e.code);
  };
  const keyup = (event: Event) => held.delete((event as KeyboardEvent).code);
  target?.addEventListener("keydown", keydown);
  target?.addEventListener("keyup", keyup);
  target?.addEventListener("blur", clear);
  target?.addEventListener("focusin", clear);
  globalThis.document?.addEventListener("visibilitychange", clear);
  return {
    read() {
      if (blocked()) clear();
      const down = (a: string, b: string) => (held.has(a) || held.has(b) ? 1 : 0);
      const keys = bindings();
      const x = down(keys.moveRight, "ArrowRight") - down(keys.moveLeft, "ArrowLeft");
      const y = down(keys.moveUp, "ArrowUp") - down(keys.moveDown, "ArrowDown");
      const length = Math.hypot(x, y) || 1;
      const pending = interact;
      interact = false;
      return { x: x / length, y: y / length, interact: pending };
    },
    setSuspended(value) {
      suspended = value;
      clear();
    },
    dispose() {
      clear();
      target?.removeEventListener("keydown", keydown);
      target?.removeEventListener("keyup", keyup);
      target?.removeEventListener("blur", clear);
      target?.removeEventListener("focusin", clear);
      globalThis.document?.removeEventListener("visibilitychange", clear);
    },
  };
}
