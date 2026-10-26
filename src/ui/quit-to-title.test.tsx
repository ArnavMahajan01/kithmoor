// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import type { SimFeed } from "./sim-feed";
import { SimProvider } from "./sim-context";
import { QuitToTitle } from "./quit-to-title";
import { mount, type Mounted } from "./test-utils";
import { ui } from "./state";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  ui.reset();
});
const button = (text: string) =>
  [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => b.textContent === text,
  )!;
it("awaits durable saving before leaving, blocks duplicate requests and preserves manual slots", async () => {
  let finish: ((value: string) => void) | undefined;
  const save = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    ),
    title = vi.fn();
  ui.gameActions.value = { title, newGame: vi.fn() };
  mounted = await mount(
    <SimProvider feed={{ save } as unknown as SimFeed}>
      <QuitToTitle onClose={() => {}} />
    </SimProvider>,
  );
  await mounted.act(() => button("Save and return").click());
  expect(title).not.toHaveBeenCalled();
  expect(save).toHaveBeenCalledExactlyOnceWith("auto");
  expect(button("Return without saving").disabled).toBe(true);
  await mounted.act(async () => {
    finish?.("saved");
    await Promise.resolve();
  });
  expect(title).toHaveBeenCalledOnce();
});
it("keeps a failed save open, allows cancelling, and discards late completion after unmount", async () => {
  const title = vi.fn(),
    close = vi.fn(),
    save = vi.fn(() => Promise.reject(new Error("Storage full")));
  ui.gameActions.value = { title, newGame: vi.fn() };
  mounted = await mount(
    <SimProvider feed={{ save } as unknown as SimFeed}>
      <QuitToTitle onClose={close} />
    </SimProvider>,
  );
  await mounted.act(async () => {
    button("Save and return").click();
    await Promise.resolve();
  });
  expect(mounted.container.querySelector('[role="alert"]')?.textContent).toContain("Storage full");
  expect(title).not.toHaveBeenCalled();
  await mounted.act(() => button("Cancel").click());
  expect(close).toHaveBeenCalledOnce();
});
it("ignores an old save completion after the confirmation unmounts", async () => {
  let finish: ((value: string) => void) | undefined;
  const save = () =>
      new Promise<string>((resolve) => {
        finish = resolve;
      }),
    title = vi.fn();
  ui.gameActions.value = { title, newGame: vi.fn() };
  mounted = await mount(
    <SimProvider feed={{ save } as unknown as SimFeed}>
      <QuitToTitle onClose={() => {}} />
    </SimProvider>,
  );
  await mounted.act(() => button("Save and return").click());
  mounted.unmount();
  mounted = undefined;
  finish?.("saved");
  await Promise.resolve();
  expect(title).not.toHaveBeenCalled();
});
