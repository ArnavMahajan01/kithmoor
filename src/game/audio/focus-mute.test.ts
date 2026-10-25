import { expect, it, vi } from "vitest";
import { createFocusMute } from "./focus-mute";

it("mutes on real focus/visibility state, honors opt-out, and releases listeners", () => {
  const setMuted = vi.fn(),
    windowTarget = new EventTarget();
  let hidden = false,
    focused = true;
  const documentTarget = new (class extends EventTarget {
    get hidden() {
      return hidden;
    }
    hasFocus() {
      return focused;
    }
  })();
  const owner = createFocusMute({ setMuted }, windowTarget, documentTarget);
  expect(setMuted).toHaveBeenLastCalledWith(false);
  focused = false;
  windowTarget.dispatchEvent(new Event("blur"));
  expect(setMuted).toHaveBeenLastCalledWith(true);
  owner.setEnabled(false);
  expect(setMuted).toHaveBeenLastCalledWith(false);
  owner.setEnabled(true);
  expect(setMuted).toHaveBeenLastCalledWith(true);
  focused = true;
  windowTarget.dispatchEvent(new Event("focus"));
  expect(setMuted).toHaveBeenLastCalledWith(false);
  hidden = true;
  documentTarget.dispatchEvent(new Event("visibilitychange"));
  expect(setMuted).toHaveBeenLastCalledWith(true);
  windowTarget.dispatchEvent(new Event("focus"));
  expect(setMuted).toHaveBeenLastCalledWith(true);
  hidden = false;
  documentTarget.dispatchEvent(new Event("visibilitychange"));
  expect(setMuted).toHaveBeenLastCalledWith(false);
  owner.dispose();
  const calls = setMuted.mock.calls.length;
  windowTarget.dispatchEvent(new Event("blur"));
  documentTarget.dispatchEvent(new Event("visibilitychange"));
  owner.setEnabled(false);
  expect(setMuted).toHaveBeenCalledTimes(calls);
});
