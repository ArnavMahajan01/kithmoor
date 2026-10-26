// @vitest-environment happy-dom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { MorningCard } from "./sleep-screen";
import { ui } from "./state";
const host = document.createElement("div");
afterEach(() => {
  render(null, host);
  ui.reset();
  vi.useRealTimers();
});
it("shows each requested morning for two seconds and allows early dismissal", async () => {
  vi.useFakeTimers();
  ui.dayCard.value = 4;
  await act(() => render(<MorningCard />, host));
  expect(host.textContent).toContain("Day 4 — Morning");
  await act(() => {
    vi.advanceTimersByTime(1999);
  });
  expect(ui.dayCard.value).toBe(4);
  await act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(host.textContent).toBe("");
  await act(() => {
    ui.dayCard.value = 5;
  });
  expect(host.textContent).toContain("Day 5 — Morning");
  await act(() => host.querySelector<HTMLButtonElement>("button")!.click());
  expect(ui.dayCard.value).toBeNull();
});
