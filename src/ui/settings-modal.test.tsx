// @vitest-environment happy-dom
import { afterEach, expect, it } from "vitest";
import { SettingsModal, TitleSettingsEntry } from "./settings-modal";
import { ui } from "./state";
import { key, mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
});
it("opens from the title entry, switches sections and dismisses without leaving blocked keys", async () => {
  ui.titleVisible.value = true;
  mounted = await mount(<TitleSettingsEntry />);
  await mounted.act(() => {
    mounted!.container.querySelector<HTMLButtonElement>("button")!.click();
  });
  expect(mounted.container.querySelector("[role=dialog]")?.textContent).toContain("Settings");
  expect(ui.inputBlocked()).toBe(true);
  const tabs = mounted.container.querySelectorAll<HTMLButtonElement>("[role=tab]");
  expect([...tabs].map((t) => t.textContent)).toEqual([
    "Model",
    "Game",
    "Audio",
    "Accessibility",
    "Reports",
  ]);
  await mounted.act(() => {
    key(tabs[0]!, "ArrowRight");
  });
  expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
  await mounted.act(() => {
    key(document, "Escape");
  });
  expect(mounted.container.querySelector("[role=dialog]")).toBeNull();
  expect(ui.inputBlocked()).toBe(false);
});
it("renders a single modal with an accessible section panel", async () => {
  mounted = await mount(<SettingsModal onClose={() => {}} />);
  expect(mounted.container.querySelectorAll("[role=dialog]")).toHaveLength(1);
  expect(
    mounted.container.querySelector("[role=tabpanel]")?.getAttribute("aria-labelledby"),
  ).toBeTruthy();
});
