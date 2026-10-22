// @vitest-environment happy-dom
import { useState } from "preact/hooks";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ui, TOAST_MS } from "../state";
import { key, mount, type Mounted } from "../test-utils";
import { Modal } from "./modal";
import { Tabs } from "./tabs";
import { TextInput } from "./text-input";
import { ToastHost } from "./toast";

let mounted: Mounted | null = null;
beforeEach(() => ui.reset());
afterEach(() => {
  mounted?.unmount();
  mounted = null;
  vi.useRealTimers();
});

describe("Modal", () => {
  it("renders nothing while closed", async () => {
    mounted = await mount(
      <Modal open={false} onClose={() => {}} title="Pause">
        body
      </Modal>,
    );
    expect(mounted.container.querySelector("[role=dialog]")).toBeNull();
    expect(ui.modalDepth.value).toBe(0);
  });

  it("is a labelled dialog with the modal frame, and keeps game keys while open", async () => {
    mounted = await mount(
      <Modal open onClose={() => {}} title="Journal" variant="parchment">
        <button type="button">first</button>
      </Modal>,
    );
    const dialog = mounted.container.querySelector("[role=dialog]")!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)?.textContent).toBe(
      "Journal",
    );
    expect(dialog.className).toContain("frame-modal");
    expect(dialog.className).toContain("frame-modal-parchment");
    expect(ui.inputBlocked()).toBe(true);
    mounted.unmount();
    mounted = null;
    expect(ui.inputBlocked()).toBe(false);
  });

  it("moves focus in, traps Tab, closes on Escape and gives focus back", async () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const onClose = vi.fn();
    function Host(props: { open: boolean }) {
      return (
        <Modal open={props.open} onClose={onClose} title="Menu">
          <button type="button" id="inside-a">
            a
          </button>
          <button type="button" id="inside-b">
            b
          </button>
        </Modal>
      );
    }
    mounted = await mount(<Host open />);
    const dialog = mounted.container.querySelector<HTMLElement>("[role=dialog]")!;
    // The first focusable is the header's close button.
    expect(dialog.contains(document.activeElement)).toBe(true);
    const b = document.getElementById("inside-b")!;
    b.focus();
    const tab = key(document, "Tab");
    expect(tab.defaultPrevented).toBe(true);
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(b);
    const back = key(document, "Tab", { shiftKey: true });
    expect(back.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(b);

    key(document, "Escape");
    expect(onClose).toHaveBeenCalledOnce();

    const { render } = await import("preact");
    await mounted.act(() => {
      render(<Host open={false} />, mounted!.container);
    });
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("closes from the close button and from a click on the backdrop, but not from a click inside", async () => {
    const onClose = vi.fn();
    mounted = await mount(
      <Modal open onClose={onClose} title="Menu">
        <p>text</p>
      </Modal>,
    );
    mounted.container
      .querySelector<HTMLElement>("[role=dialog]")!
      .dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(onClose).not.toHaveBeenCalled();
    mounted.container
      .querySelector<HTMLElement>(".ui-backdrop")!
      .dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
    mounted.container.querySelector<HTMLElement>("[aria-label=Close]")!.click();
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("Tabs", () => {
  const TABS = [
    { id: "clues", label: "Clues" },
    { id: "rumors", label: "Rumors" },
    { id: "people", label: "People" },
  ] as const;

  function Host() {
    const [value, setValue] = useState("clues");
    return (
      <Tabs tabs={TABS} value={value} onChange={setValue} label="Journal">
        <p id="content">{value}</p>
      </Tabs>
    );
  }

  it("has the tab roles and one tab in the tab order", async () => {
    mounted = await mount(<Host />);
    const list = mounted.container.querySelector("[role=tablist]")!;
    expect(list.getAttribute("aria-label")).toBe("Journal");
    const tabs = Array.from(list.querySelectorAll<HTMLElement>("[role=tab]"));
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs[0]?.className).toContain("frame-tab");
    const panel = mounted.container.querySelector("[role=tabpanel]")!;
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs[0]?.id);
    expect(tabs[0]?.getAttribute("aria-controls")).toBe(panel.id);
  });

  it("moves with the arrow keys, wrapping, and with Home and End", async () => {
    mounted = await mount(<Host />);
    const list = mounted.container.querySelector("[role=tablist]")!;
    const selected = () => list.querySelector("[aria-selected=true]")?.textContent;
    await mounted.act(() => {
      key(list.querySelector("[role=tab]")!, "ArrowRight");
    });
    expect(selected()).toBe("Rumors");
    expect(document.activeElement?.textContent).toBe("Rumors");
    expect(mounted.container.querySelector("#content")?.textContent).toBe("rumors");
    await mounted.act(() => {
      key(list.querySelector("[aria-selected=true]")!, "End");
    });
    expect(selected()).toBe("People");
    await mounted.act(() => {
      key(list.querySelector("[aria-selected=true]")!, "ArrowRight");
    });
    expect(selected()).toBe("Clues");
    await mounted.act(() => {
      key(list.querySelector("[aria-selected=true]")!, "ArrowLeft");
    });
    expect(selected()).toBe("People");
    await mounted.act(() => {
      key(list.querySelector("[aria-selected=true]")!, "Home");
    });
    expect(selected()).toBe("Clues");
  });

  it("selects on click", async () => {
    mounted = await mount(<Host />);
    await mounted.act(() => {
      mounted!.container.querySelectorAll<HTMLElement>("[role=tab]")[2]?.click();
    });
    expect(mounted.container.querySelector("#content")?.textContent).toBe("people");
  });
});

describe("Toasts", () => {
  it("shows toasts at the top right as status messages, at most three", async () => {
    mounted = await mount(<ToastHost />);
    await mounted.act(() => {
      for (const message of ["a", "b", "c", "d"]) ui.toast(message, "clue");
    });
    const toasts = mounted.container.querySelectorAll("[role=status]");
    expect(Array.from(toasts).map((t) => t.textContent)).toEqual(["a", "b", "c"]);
    expect(mounted.container.querySelector(".ui-toasts")?.getAttribute("aria-live")).toBe("polite");
    expect(toasts[0]?.className).toContain("ui-toast--clue");
  });

  it("dismisses each after four seconds and lets the waiting one in", async () => {
    vi.useFakeTimers();
    mounted = await mount(<ToastHost />);
    await mounted.act(() => {
      for (const message of ["a", "b", "c", "d"]) ui.toast(message);
    });
    await mounted.act(() => {
      vi.advanceTimersByTime(TOAST_MS - 1);
    });
    expect(mounted.container.querySelectorAll("[role=status]")).toHaveLength(3);
    await mounted.act(() => {
      vi.advanceTimersByTime(1);
    });
    // a, b and c go together, d came in when a left and then has its own four seconds.
    expect(
      Array.from(mounted.container.querySelectorAll("[role=status]")).map((t) => t.textContent),
    ).toEqual(["d"]);
    await mounted.act(() => {
      vi.advanceTimersByTime(TOAST_MS);
    });
    expect(mounted.container.querySelectorAll("[role=status]")).toHaveLength(0);
  });
});

describe("TextInput", () => {
  it("sets focusInText on focus and clears it on blur", async () => {
    mounted = await mount(<TextInput label="Say something" value="" onInput={() => {}} />);
    const input = mounted.container.querySelector("input")!;
    expect(ui.focusInText.value).toBe(false);
    await mounted.act(() => {
      input.focus();
    });
    expect(ui.focusInText.value).toBe(true);
    expect(ui.inputBlocked()).toBe(true);
    await mounted.act(() => {
      input.blur();
    });
    expect(ui.focusInText.value).toBe(false);
  });

  it("reports what is typed, submits on Enter and gives focus back on Escape", async () => {
    const onInput = vi.fn();
    const onSubmit = vi.fn();
    mounted = await mount(
      <TextInput label="Say" value="hi" onInput={onInput} onSubmit={onSubmit} />,
    );
    const input = mounted.container.querySelector("input")!;
    input.focus();
    input.value = "hello";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(onInput).toHaveBeenCalledWith("hello");
    key(input, "Enter");
    expect(onSubmit).toHaveBeenCalledWith("hello");
    key(input, "Escape");
    expect(document.activeElement).not.toBe(input);
  });

  it("does not leave the game's keys switched off when it disappears with focus", async () => {
    mounted = await mount(<TextInput label="Say" value="" onInput={() => {}} />);
    mounted.container.querySelector("input")!.focus();
    expect(ui.focusInText.value).toBe(true);
    mounted.unmount();
    mounted = null;
    expect(ui.focusInText.value).toBe(false);
  });

  it("can be a multi-line field", async () => {
    mounted = await mount(<TextInput label="Notes" value="" multiline onInput={() => {}} />);
    expect(mounted.container.querySelector("textarea")?.className).toContain("ui-input--multiline");
  });
});
