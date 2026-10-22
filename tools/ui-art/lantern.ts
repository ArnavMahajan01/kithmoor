import { PALETTE as C, cornerPoint, litGradient, radial, ring, stud, svg } from "./svg";

// Style "lantern" (spec 262b, shortlisted option B): the same night-blue enamel, but with one thick, glossy gold tube
// for a rim, brass rivets on the corners and no gem. Simpler and bolder than "enamel". Only the pieces the comparison
// sample needs: a panel, a slot and a button. Same slice sizes as the enamel set.

const TUBE = (size: number) =>
  litGradient("tube", size, [
    [0, C.goldLight],
    [0.25, C.gold],
    [0.75, C.gold],
    [1, C.goldDark],
  ]);

export function lanternPanel(): string {
  const size = 84;
  const radius = 28;
  const defs =
    TUBE(size) +
    radial("rivet", [
      [0, C.goldLight],
      [0.6, C.gold],
      [1, C.goldDark],
    ]);
  const near = cornerPoint(radius, 6);
  const body =
    `<path d="${ring(size, 0.75, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.85" stroke-width="1.5"/>` +
    `<path d="${ring(size, 5.4, radius)}" fill="none" stroke="url(#tube)" stroke-width="8.6"/>` +
    `<path d="${ring(size, 3.2, radius)}" fill="none" stroke="${C.glint}" stroke-opacity="0.75" stroke-width="2"/>` +
    `<path d="${ring(size, 8.3, radius)}" fill="none" stroke="${C.goldDark}" stroke-opacity="0.8" stroke-width="1.8"/>` +
    `<path d="${ring(size, 10.6, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.7" stroke-width="1.8"/>` +
    stud(near, near, 4.2, "rivet") +
    stud(size - near, near, 4.2, "rivet") +
    stud(near, size - near, 4.2, "rivet") +
    stud(size - near, size - near, 4.2, "rivet");
  return svg(size, size, defs, body);
}

export function lanternSlot(): string {
  const size = 48;
  const radius = 16;
  const defs = TUBE(size);
  const body =
    `<path d="${ring(size, 0.7, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.85" stroke-width="1.4"/>` +
    `<path d="${ring(size, 2.8, radius)}" fill="none" stroke="url(#tube)" stroke-width="3.4"/>` +
    `<path d="${ring(size, 5, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.6" stroke-width="1.4"/>`;
  return svg(size, size, defs, body);
}

export function lanternButton(): string {
  const size = 48;
  const radius = 16;
  const defs = TUBE(size);
  const body =
    `<path d="${ring(size, 0.7, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.85" stroke-width="1.4"/>` +
    `<path d="${ring(size, 3.6, radius)}" fill="none" stroke="url(#tube)" stroke-width="5.2"/>` +
    `<path d="${ring(size, 2.2, radius)}" fill="none" stroke="${C.glint}" stroke-opacity="0.7" stroke-width="1.3"/>` +
    `<path d="${ring(size, 6.5, radius)}" fill="none" stroke="${C.goldDark}" stroke-opacity="0.8" stroke-width="1.2"/>`;
  return svg(size, size, defs, body);
}
