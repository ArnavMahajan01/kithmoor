import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { LocationId } from "@shared/ids";
import { zoneAt, type Zone } from "../map/zones";

export const ZONE_DEBOUNCE_SECONDS = 0.15;
export interface PlayerZoneSync {
  readonly location: LocationId | null;
  update(position: Vector3, dtSeconds: number): void;
  reset(location: LocationId): void;
}

/** O(Z) per frame for Z authored zones, O(1) state. Unzoned paths retain the last sim location. */
export function createPlayerZoneSync(
  zones: readonly Zone[],
  send: (location: LocationId) => void,
): PlayerZoneSync {
  let location: LocationId | null = null;
  let candidate: LocationId | null = null;
  let elapsed = 0;
  let initial = true;
  return {
    reset(restored) {
      location = restored;
      candidate = null;
      elapsed = 0;
      initial = false;
    },
    get location() {
      return location;
    },
    update(position, dtSeconds) {
      const next = zoneAt(zones, position);
      if (!next || next === location) {
        candidate = null;
        elapsed = 0;
        return;
      }
      if (next !== candidate) {
        candidate = next;
        elapsed = 0;
      }
      elapsed += Math.max(0, dtSeconds);
      if (initial || elapsed >= ZONE_DEBOUNCE_SECONDS) {
        initial = false;
        location = next;
        candidate = null;
        elapsed = 0;
        send(next);
      }
    },
  };
}
