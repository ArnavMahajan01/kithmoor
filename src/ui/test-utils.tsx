import { render, type ComponentChild } from "preact";
import { act } from "preact/test-utils";

// Helpers for component tests (happy-dom): render into a fresh container, run effects, and clean up.

export interface Mounted {
  readonly container: HTMLElement;
  /** Runs `change` and lets the render and its effects settle. */
  act(change: () => void | Promise<void>): Promise<void>;
  unmount(): void;
}

export async function mount(vnode: ComponentChild): Promise<Mounted> {
  const container = document.createElement("div");
  document.body.append(container);
  await act(() => {
    render(vnode, container);
  });
  return {
    container,
    act: async (change) => {
      await act(change);
    },
    unmount() {
      render(null, container);
      container.remove();
    },
  };
}

/** A keyboard event on `target` that bubbles, like a real key press. */
export function key(
  target: EventTarget,
  name: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}
