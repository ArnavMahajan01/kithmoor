import { expect, it, vi } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { locationId } from "@shared/ids";
import { createPlayerZoneSync } from "./player-zone-sync";

it("syncs spawn immediately, debounces edge flicker and retains location on unzoned paths (233)", () => {
  const square = locationId("loc:square"),
    chapel = locationId("loc:chapel");
  const zones = [square, chapel].map((id, i) => ({
    locationId: id,
    centre: new Vector3(i * 4, 0, 0),
    half: { x: 2, z: 2 },
    yaw: 0,
  }));
  const send = vi.fn();
  const sync = createPlayerZoneSync(zones, send);
  sync.update(Vector3.Zero(), 0);
  expect(send).toHaveBeenLastCalledWith(square);
  for (let i = 0; i < 10; i++) {
    sync.update(new Vector3(2.01, 0, 0), 0.05);
    sync.update(new Vector3(1.99, 0, 0), 0.05);
  }
  expect(send).toHaveBeenCalledTimes(1);
  sync.update(new Vector3(3, 0, 0), 0.1);
  expect(sync.location).toBe(square);
  sync.update(new Vector3(3, 0, 0), 0.1);
  expect(sync.location).toBe(chapel);
  sync.update(new Vector3(100, 0, 0), 1);
  expect(sync.location).toBe(chapel);
  expect(send).toHaveBeenCalledTimes(2);
});

it("restores a loaded location without sending a new arrival command (320)", () => {
  const square = locationId("loc:square"),
    send = vi.fn();
  const sync = createPlayerZoneSync(
    [{ locationId: square, centre: Vector3.Zero(), half: { x: 2, z: 2 }, yaw: 0 }],
    send,
  );
  sync.reset(square);
  sync.update(Vector3.Zero(), 1);
  expect(sync.location).toBe(square);
  expect(send).not.toHaveBeenCalled();
});
