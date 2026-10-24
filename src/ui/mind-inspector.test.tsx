// @vitest-environment happy-dom
import { afterEach, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import type { SimFeed } from "./sim-feed";
import { MindInspector } from "./mind-inspector";
import { SimProvider } from "./sim-context";
import { ui } from "./state";
import { key, mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
});
it("toggles with M, follows selection, and leaves typing alone", async () => {
  const tom = npcId("npc:tom");
  const feed = {
    people: new Map([[tom, "Tom"]]),
    roles: new Map([[tom, "Fisher"]]),
  } as unknown as SimFeed;
  mounted = await mount(
    <SimProvider feed={feed}>
      <MindInspector />
    </SimProvider>,
  );
  await mounted.act(() => {
    key(document, "m");
  });
  expect(mounted.container.textContent).toContain("Choose a villager");
  await mounted.act(() => {
    ui.selectNpc(tom);
  });
  expect(mounted.container.textContent).toContain("Fisher");
  await mounted.act(() => {
    ui.setFocusInText(true);
    key(document, "m");
  });
  expect(ui.openPanel.value).toBe("inspector");
  await mounted.act(() => {
    ui.setFocusInText(false);
    key(document, "Escape");
  });
  expect(ui.openPanel.value).toBeNull();
});

it("ignores a late mind response from a previous selection", async () => {
  const { NpcMindSchema } = await import("@bridge/npc-mind");
  const tom = npcId("npc:tom"),
    mara = npcId("npc:mara");
  const mind = (thought: string) =>
    NpcMindSchema.parse({
      thought,
      intent: "Rest",
      goals: [],
      topMemories: [],
      opinionOfPlayer: "",
      relationships: [],
    });
  let answerTom: ((value: ReturnType<typeof mind>) => void) | undefined;
  const feed = {
    people: new Map([
      [tom, "Tom"],
      [mara, "Mara"],
    ]),
    inspectNpc: (id: string) =>
      id === tom
        ? new Promise<ReturnType<typeof mind>>((resolve) => {
            answerTom = resolve;
          })
        : Promise.resolve(mind("Mara's thought")),
  } as unknown as SimFeed;
  ui.selectNpc(tom);
  ui.open("inspector");
  mounted = await mount(
    <SimProvider feed={feed}>
      <MindInspector />
    </SimProvider>,
  );
  await mounted.act(() => {
    ui.selectNpc(mara);
  });
  expect(mounted.container.textContent).toContain("Mara's thought");
  await mounted.act(() => {
    answerTom?.(mind("Stale Tom"));
  });
  expect(mounted.container.textContent).not.toContain("Stale Tom");
});

it("closes and blocks inspection when access is off or item-gated", async () => {
  const feed = { people: new Map() } as unknown as SimFeed;
  ui.open("inspector");
  mounted = await mount(
    <SimProvider feed={feed}>
      <MindInspector />
    </SimProvider>,
  );
  await mounted.act(() => {
    ui.inspectorAccess.value = "off";
  });
  expect(mounted.container.textContent).toBe("");
  expect(ui.openPanel.value).toBeNull();
  await mounted.act(() => {
    key(document, "m");
  });
  expect(ui.openPanel.value).toBeNull();
  await mounted.act(() => {
    ui.inspectorAccess.value = "item";
    key(document, "m");
  });
  expect(ui.openPanel.value).toBeNull();
  await mounted.act(() => {
    ui.inspectorAccess.value = "always";
  });
  await mounted.act(() => {
    key(document, "m");
  });
  expect(ui.openPanel.value).toBe("inspector");
});
