// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SimClient } from "@bridge/sim-client";
import { mountUi, type UiHandle } from "./mount";
import { ui } from "./state";

let handle: UiHandle | null = null;
let host: HTMLElement;
beforeEach(() => {
  ui.reset();
  host = document.createElement("div");
  host.id = "ui";
  document.body.append(host);
});
afterEach(() => {
  handle?.dispose();
  handle = null;
  host.remove();
});

describe("mountUi", () => {
  it("renders the overlay root into the host element", () => {
    handle = mountUi(host);
    expect(host.classList.contains("ui-host")).toBe(true);
    const root = host.querySelector(".ui-root");
    expect(root).not.toBeNull();
    expect(root?.getAttribute("style")).toContain("--ui-scale");
  });

  it("shows toasts from the store", async () => {
    handle = mountUi(host);
    ui.toast("Mara waves");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.querySelector("[role=status]")?.textContent).toBe("Mara waves");
  });

  it("follows the reduced-motion setting and the text scale", async () => {
    handle = mountUi(host);
    const root = host.querySelector<HTMLElement>(".ui-root")!;
    expect(root.classList.contains("ui-reduced-motion")).toBe(false);
    const before = Number(root.style.getPropertyValue("--ui-scale"));
    ui.reducedMotion.value = true;
    ui.textScale.value = 1.2;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(root.classList.contains("ui-reduced-motion")).toBe(true);
    expect(Number(root.style.getPropertyValue("--ui-scale"))).toBeGreaterThan(before);
  });

  it("reports blocked input while a text field has focus", () => {
    handle = mountUi(host);
    expect(handle.inputBlocked()).toBe(false);
    ui.setFocusInText(true);
    expect(handle.inputBlocked()).toBe(true);
  });

  it("takes a sim client and lets go of it", () => {
    handle = mountUi(host);
    let listeners = 0;
    const client = {
      requestSnapshot: () => {},
      onSnapshot: () => (listeners++, () => listeners--),
      onEvents: () => () => {},
      onThinking: () => (listeners++, () => listeners--),
      onError: () => () => {},
      onModelStatus: () => () => {},
      send: () => {},
    } as unknown as SimClient;
    handle.setSimClient(client);
    expect(listeners).toBe(2);
    handle.setSimClient(null);
    expect(listeners).toBe(0);
  });

  it("removes everything when disposed", () => {
    handle = mountUi(host);
    handle.dispose();
    handle = null;
    expect(host.querySelector(".ui-root")).toBeNull();
    expect(host.classList.contains("ui-host")).toBe(false);
  });
});
