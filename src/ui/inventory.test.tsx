// @vitest-environment happy-dom
import { afterEach, expect, it } from "vitest";
import { createWorkerHost } from "@bridge/worker-host";
import { createSimClient, type WorkerLike } from "@bridge/sim-client";
import { startingWorld } from "@bridge/starting-world";
import type { WorldTarget } from "@bridge/world-interaction";
import { locationId, objectId, npcId } from "@shared/ids";
import { createLogger } from "@shared/logger";
import { Hud } from "./hud";
import { Inventory } from "./inventory";
import { createSimFeed } from "./sim-feed";
import { SimProvider } from "./sim-context";
import { ui, inventoryRequest } from "./state";
import { mount, key, type Mounted } from "./test-utils";

const ROPE = objectId("obj:rope");
const BASKET = objectId("obj:basket");
const MARA = npcId("npc:mara");
let mounted: Mounted | undefined;
let dispose = () => {};
afterEach(() => {
  mounted?.unmount();
  dispose();
  ui.reset();
});

async function setup(
  options: { held?: readonly import("@shared/ids").ObjectId[]; river?: boolean } = {},
) {
  const world = startingWorld(42, "stolen-relic");
  const square = locationId("loc:square");
  const logger = createLogger("test", { sink: () => {} });
  const worker: WorkerLike = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage: (message) => host.receive(message),
    terminate: () => {},
  };
  const host = createWorkerHost({
    logger,
    createBrain: () => ({ brain: { think: () => new Promise(() => {}) }, model: "mock" }),
    startingWorld: () => ({
      ...world,
      player: { ...world.player, location: options.river ? locationId("loc:river") : square },
      placements: {
        ...world.placements,
        [ROPE]: { at: square },
        [BASKET]: { at: square },
        ...Object.fromEntries(
          (options.held ?? []).map((id) => [id, { heldBy: "player" as const }]),
        ),
      },
      objects: {
        ...world.objects,
        [BASKET]: {
          ...world.objects[BASKET]!,
          properties: { ...world.objects[BASKET]!.properties, open: true, tieable: true },
        },
      },
      npcs: { ...world.npcs, [MARA]: { ...world.npcs[MARA]!, location: square } },
    }),
    post: (message) => worker.onmessage?.({ data: structuredClone(message) } as MessageEvent),
  });
  const client = createSimClient({ createWorker: () => worker, logger });
  const ready = await client.start({ seed: 42, mystery: "stolen-relic" });
  const feed = createSimFeed(client, ready);
  let target: WorldTarget | null = { kind: "object", targetId: ROPE };
  const listeners = new Set<(target: WorldTarget) => void>();
  feed.interaction.value = {
    selected: () => target,
    request: () => {
      if (target) for (const listener of listeners) listener(target);
    },
    onInteract: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  mounted = await mount(
    <SimProvider feed={feed}>
      <Hud />
      <Inventory />
    </SimProvider>,
  );
  dispose = () => {
    feed.dispose();
    client.stop();
  };
  const press = async (letter: string) =>
    mounted!.act(() => {
      key(document, letter);
    });
  const step = async () =>
    mounted!.act(() => {
      for (let i = 0; i < 12; i++) host.step();
    });
  const click = async (label: string) =>
    mounted!.act(() => {
      const button = [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")].find(
        (b) => b.getAttribute("aria-label") === label || b.textContent === label,
      );
      if (!button) throw new Error("Missing button: " + label);
      button.click();
    });
  return {
    host,
    feed,
    press,
    step,
    click,
    setTarget: (next: WorldTarget | null) => {
      target = next;
    },
  };
}

it("picks up a world object, displays six slots and the real description, then drops it", async () => {
  const test = await setup();
  await test.press("e");
  await test.step();
  await test.press("i");
  expect(mounted!.container.querySelectorAll(".ui-slot")).toHaveLength(6);
  expect(test.feed.snapshot.value?.player.inventory).toContain(ROPE);
  const name = test.feed.things.get(ROPE)!.name;
  await test.click(name);
  expect(mounted!.container.textContent).toContain(test.feed.things.get(ROPE)!.description);
  await test.click("Drop");
  await test.step();
  expect(test.feed.snapshot.value?.player.inventory).not.toContain(ROPE);
  expect(test.host.world()?.placements[ROPE]).toEqual({ at: "loc:square" });
});

it("shows the sim rejection for an object the player cannot pick up", async () => {
  const test = await setup();
  test.setTarget({ kind: "object", targetId: objectId("obj:reliquary") });
  await test.press("e");
  await test.step();
  expect(ui.toasts.value.some((t) => t.kind === "warning")).toBe(true);
  expect(test.feed.snapshot.value?.player.inventory).not.toContain("obj:reliquary");
});

it("gives a held item to the selected nearby NPC", async () => {
  const test = await setup();
  await test.press("e");
  await test.step();
  test.setTarget({ kind: "npc", targetId: MARA });
  await test.press("g");
  expect(inventoryRequest.value?.kind).toBe("give");
  await test.click(test.feed.things.get(ROPE)!.name);
  await test.step();
  expect(test.host.world()?.placements[ROPE]).toEqual({ heldBy: MARA });
});

it("does not give to a stale target", async () => {
  const test = await setup();
  await test.press("e");
  await test.step();
  test.setTarget({ kind: "npc", targetId: MARA });
  await test.press("g");
  test.setTarget(null);
  await test.click(test.feed.things.get(ROPE)!.name);
  await test.step();
  expect(test.host.world()?.placements[ROPE]).toEqual({ heldBy: "player" });
  expect(ui.toasts.value.at(-1)?.message).toContain("no longer within reach");
});

it("offers Put for an open container and moves the selected item inside", async () => {
  const test = await setup();
  await test.press("e");
  await test.step();
  test.setTarget({ kind: "object", targetId: BASKET });
  await test.press("e");
  expect(mounted!.container.querySelector('[role="dialog"]')).not.toBeNull();
  await test.click("Put…");
  await test.click(test.feed.things.get(ROPE)!.name);
  await test.step();
  expect(test.host.world()?.placements[ROPE]).toEqual({ inside: BASKET });
  expect(test.feed.snapshot.value?.player.inventory).not.toContain(ROPE);
});

it("I toggles and Escape closes the satchel without pausing the sim", async () => {
  const test = await setup();
  await test.press("i");
  expect(ui.openPanel.value).toBe("inventory");
  await test.press("Escape");
  expect(ui.openPanel.value).toBeNull();
  expect(mounted!.container.querySelector('[role="dialog"]')).toBeNull();
  await test.press("i");
  await test.press("i");
  expect(ui.openPanel.value).toBeNull();
});

it("uses the bucket at the river and toasts the actual rule result", async () => {
  const bucket = objectId("obj:bucket");
  const test = await setup({ held: [bucket], river: true });
  await test.press("i");
  await test.click(test.feed.things.get(bucket)!.name);
  await test.click("Use…");
  await test.click(`Current location: ${test.feed.places.get(locationId("loc:river"))}`);
  await test.step();
  expect(test.host.world()?.objects[bucket]?.properties.wet).toBe(true);
  const used = test.host
    .world()
    ?.events.findLast((event) => event.type === "used" && event.actorId === "player");
  expect(
    used?.type === "used" && ui.toasts.value.some((toast) => toast.message === used.result),
  ).toBe(true);
});

it("uses food on self through the ordinary sim command", async () => {
  const bread = objectId("obj:bread");
  const test = await setup({ held: [bread] });
  await test.press("i");
  await test.click(test.feed.things.get(bread)!.name);
  await test.click("Use…");
  await test.click("Yourself");
  await test.step();
  expect(test.host.world()?.placements[bread]).toEqual({ gone: true });
});

it("uses a held rope on the highlighted object", async () => {
  const test = await setup({ held: [ROPE] });
  test.setTarget({ kind: "object", targetId: BASKET });
  await test.press("i");
  await test.click(test.feed.things.get(ROPE)!.name);
  await test.click("Use…");
  await test.click(`Highlighted: ${test.feed.things.get(BASKET)!.name}`);
  await test.step();
  expect(ui.toasts.value.some((toast) => toast.message.includes("firmly around"))).toBe(true);
});

it("cancels target selection without issuing use, and rejects a stale target", async () => {
  const test = await setup({ held: [ROPE] });
  test.setTarget({ kind: "object", targetId: BASKET });
  await test.press("i");
  await test.click(test.feed.things.get(ROPE)!.name);
  await test.click("Use…");
  await test.click("Cancel");
  expect(mounted!.container.querySelector(".inventory-panel")).not.toBeNull();
  await test.step();
  expect(test.host.world()?.events.some((event) => event.type === "used")).toBe(false);
  await test.click("Use…");
  test.setTarget(null);
  await test.click(`Highlighted: ${test.feed.things.get(BASKET)!.name}`);
  expect(ui.toasts.value.at(-1)?.message).toContain("no longer within reach");
});

it("keeps unsupported uses inside the sim rules and shows the refusal", async () => {
  const test = await setup({ held: [ROPE] });
  await test.press("i");
  await test.click(test.feed.things.get(ROPE)!.name);
  await test.click("Use…");
  await test.click("Yourself");
  await test.step();
  expect(ui.toasts.value.some((toast) => toast.kind === "warning")).toBe(true);
  expect(test.host.world()?.placements[ROPE]).toEqual({ heldBy: "player" });
});
