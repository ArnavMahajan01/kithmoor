import type { Vector3 } from "@babylonjs/core/Maths/math.vector";

// Which way a character model faces, as its yaw (rotation about Y). Models face +Z at yaw 0, so a yaw is
// `atan2(x, z)` of the direction faced. Markers give compass degrees, clockwise from the village's north.

/** The yaw that faces `degrees` clockwise from `north` (a ground direction). */
export function compassYaw(north: Vector3, degrees: number): number {
  return Math.atan2(north.x, north.z) + (degrees * Math.PI) / 180;
}

/** The yaw that faces from `from` towards `to` on the ground, or null when they stand on the same spot. */
export function yawToward(from: Vector3, to: Vector3): number | null {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return dx * dx + dz * dz < 1e-6 ? null : Math.atan2(dx, dz);
}

/** `current` turned towards `target` by the shortest way, a fraction `amount` (0–1) of the difference. */
export function turnToward(current: number, target: number, amount: number): number {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + difference * Math.min(1, Math.max(0, amount));
}
