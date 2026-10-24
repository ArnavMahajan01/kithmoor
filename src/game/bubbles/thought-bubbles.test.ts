// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { npcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import type { BubbleLayer } from "./bubble-layer";
import type { NpcActor } from "../actors/npc-actor";
import { createThoughtBubbles } from "./thought-bubbles";
it("shows only enabled visible thoughts and removes pins on toggle, expiry and disposal", () => {
  let enabled = false,
    now = 0;
  const remove = vi.fn();
  const pin = vi.fn((element: HTMLElement) => ({ remove, element }));
  const layer = { pin } as unknown as BubbleLayer;
  const id = npcId("npc:tom");
  const actor = {
    position: Vector3.Zero(),
    opacity: 1,
    root: { isEnabled: () => true },
  } as unknown as NpcActor;
  const clouds = createThoughtBubbles({
    layer,
    actors: new Map([[id, actor]]),
    enabled: () => enabled,
    now: () => now,
  });
  const event = { type: "thought", actorId: id, text: "The river is quiet." } as WorldEvent;
  clouds.events([event]);
  expect(pin).not.toHaveBeenCalled();
  enabled = true;
  clouds.events([event]);
  expect(pin).toHaveBeenCalledOnce();
  expect(pin.mock.calls[0]?.[0]?.textContent).toBe("The river is quiet.");
  enabled = false;
  clouds.update();
  expect(remove).toHaveBeenCalledOnce();
  enabled = true;
  clouds.events([event]);
  now = 6001;
  clouds.update();
  expect(remove).toHaveBeenCalledTimes(2);
  clouds.events([event]);
  clouds.dispose();
  expect(remove).toHaveBeenCalledTimes(3);
});
