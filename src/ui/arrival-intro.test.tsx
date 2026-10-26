// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { ArrivalIntro } from "./arrival-intro";
import { ui } from "./state";
import { mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
  vi.useRealTimers();
});
it("shows the fixed premise with a skippable crawl and cleans up the overlay", async () => {
  vi.useFakeTimers();
  const finishIntro = vi.fn(() => {
    ui.arrivalIntro.value = null;
  });
  ui.gameActions.value = { newGame: vi.fn(), title: vi.fn(), finishIntro };
  ui.arrivalIntro.value = "A relic vanished from the chapel.";
  mounted = await mount(<ArrivalIntro />);
  expect(mounted.container.querySelector(".arrival-accessible")?.textContent).toBe(
    ui.arrivalIntro.value,
  );
  expect(mounted.container.querySelector(".arrival-premise")?.textContent?.trim()).toBe("");
  await mounted.act(() => {
    vi.advanceTimersByTime(320);
  });
  expect(mounted.container.querySelector(".arrival-premise")?.textContent).toBe("A relic");
  await mounted.act(() => {
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")]
      .find((button) => button.textContent === "Skip intro")!
      .click();
  });
  expect(finishIntro).toHaveBeenCalledOnce();
  expect(mounted.container.querySelector('[role="dialog"]')).toBeNull();
  expect(ui.modalDepth.value).toBe(0);
});
it("shows the full text immediately with reduced motion", async () => {
  ui.reducedMotion.value = true;
  ui.arrivalIntro.value = "The seed's exact premise.";
  ui.gameActions.value = { newGame: vi.fn(), title: vi.fn(), finishIntro: vi.fn() };
  mounted = await mount(<ArrivalIntro />);
  expect(mounted.container.querySelector(".arrival-premise")?.textContent).toBe(
    "The seed's exact premise.",
  );
  expect(mounted.container.textContent).toContain("Begin investigation");
});
