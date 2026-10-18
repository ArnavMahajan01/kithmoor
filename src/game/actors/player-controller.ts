import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import type { Navmesh } from "../map/navmesh";
import type { InputState } from "../input/input-state";
import type { PlayerActor } from "./player-actor";

export const PLAYER_SPEED = 2.5;
/** Long frames discard excess time rather than teleporting after a background tab resumes. */
export const MAX_MOVE_SECONDS = 0.1;

export interface PlayerController {
  update(dtSeconds: number, input: InputState): void;
}

/** Camera-relative, normalised walking and shortest-angle turning. O(1) per frame. */
export function createPlayerController(options: {
  readonly player: PlayerActor;
  readonly camera: TargetCamera;
  readonly navmesh: Pick<Navmesh, "moveAlong">;
}): PlayerController {
  const { player, camera } = options;
  return {
    update(dtSeconds, move) {
      const dt = Math.min(MAX_MOVE_SECONDS, Math.max(0, dtSeconds));
      const forward = camera.getTarget().subtract(camera.position);
      forward.y = 0;
      forward.normalize();
      const right = Vector3.Cross(Vector3.Up(), forward).normalize();
      const direction = forward.scale(move.y).addInPlace(right.scale(move.x));
      const magnitude = Math.min(1, direction.length());
      direction.normalize();
      const previous = player.position.clone();
      const wanted = previous.add(direction.scale(PLAYER_SPEED * magnitude * dt));
      player.position.copyFrom(options.navmesh.moveAlong(previous, wanted));
      const displacement = player.position.subtract(previous);
      const speed = dt > 0 ? Math.hypot(displacement.x, displacement.z) / dt : 0;
      if (speed > 0.02) {
        const wanted = Math.atan2(displacement.x, displacement.z);
        const difference = Math.atan2(
          Math.sin(wanted - player.root.rotation.y),
          Math.cos(wanted - player.root.rotation.y),
        );
        player.root.rotation.y += difference * (1 - Math.exp(-12 * dt));
      }
      player.update(dt, speed);
    },
  };
}
