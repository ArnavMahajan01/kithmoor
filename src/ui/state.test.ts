import { beforeEach, describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { createUiStore, MAX_VISIBLE_TOASTS, TOAST_MS } from "./state";

describe("the UI store", () => {
  let store = createUiStore();
  beforeEach(() => {
    store = createUiStore();
  });

  it("opens one panel at a time and toggles it shut", () => {
    expect(store.openPanel.value).toBeNull();
    store.open("inventory");
    store.open("journal");
    expect(store.openPanel.value).toBe("journal");
    store.toggle("journal");
    expect(store.openPanel.value).toBeNull();
    store.toggle("menu");
    expect(store.openPanel.value).toBe("menu");
    store.close();
    expect(store.openPanel.value).toBeNull();
  });

  it("remembers the selected villager", () => {
    store.selectNpc(npcId("npc:mara"));
    expect(store.selectedNpc.value).toBe("npc:mara");
    store.selectNpc(null);
    expect(store.selectedNpc.value).toBeNull();
  });

  it("blocks game input while a text field has focus or a modal is open", () => {
    expect(store.inputBlocked()).toBe(false);
    store.setFocusInText(true);
    expect(store.inputBlocked()).toBe(true);
    store.setFocusInText(false);
    store.modalOpened(1);
    store.modalOpened(1);
    expect(store.inputBlocked()).toBe(true);
    store.modalOpened(-1);
    expect(store.inputBlocked()).toBe(true);
    store.modalOpened(-1);
    expect(store.inputBlocked()).toBe(false);
    store.modalOpened(-1); // never below zero
    expect(store.modalDepth.value).toBe(0);
  });

  it("shows at most three toasts and promotes waiting ones in order", () => {
    const ids = ["a", "b", "c", "d", "e"].map((message) => store.toast(message));
    expect(store.toasts.value.map((t) => t.message)).toEqual(["a", "b", "c"]);
    expect(MAX_VISIBLE_TOASTS).toBe(3);
    store.dismissToast(ids[1]!);
    expect(store.toasts.value.map((t) => t.message)).toEqual(["a", "c", "d"]);
    store.dismissToast(ids[0]!);
    store.dismissToast(ids[2]!);
    expect(store.toasts.value.map((t) => t.message)).toEqual(["d", "e"]);
    store.dismissToast(999); // unknown ids change nothing
    expect(store.toasts.value).toHaveLength(2);
  });

  it("drops a waiting toast that is dismissed before it shows", () => {
    const ids = ["a", "b", "c", "d"].map((message) => store.toast(message));
    store.dismissToast(ids[3]!);
    store.dismissToast(ids[0]!);
    expect(store.toasts.value.map((t) => t.message)).toEqual(["b", "c"]);
  });

  it("gives each toast a kind and a four-second life", () => {
    store.toast("A new clue", "clue");
    expect(store.toasts.value[0]).toMatchObject({ kind: "clue", message: "A new clue" });
    expect(TOAST_MS).toBe(4000);
  });

  it("resets everything", () => {
    store.open("menu");
    store.toast("x");
    store.setFocusInText(true);
    store.textScale.value = 1.3;
    store.reset();
    expect(store.openPanel.value).toBeNull();
    expect(store.toasts.value).toEqual([]);
    expect(store.focusInText.value).toBe(false);
    expect(store.textScale.value).toBe(1);
  });
});
