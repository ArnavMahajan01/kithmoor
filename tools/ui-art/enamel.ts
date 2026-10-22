import { PALETTE as C, cornerPoint, litGradient, radial, ring, rr, stud, svg } from "./svg";

// Style "enamel" (spec 262b): night-blue enamel with a lantern-gold bevelled trim, a gem on top, and parchment with
// a stitched leather edge and brass studs. Every frame is a `border-image` source: only the trim is drawn, the fill is
// CSS (src/ui/styles/frames.css), and the middle of each edge stretches, so the corners are the only ornaments in the
// image. The top-centre gem is a separate file placed by CSS.
//
// Units: the slice sizes below are in these units; frames.css maps a slice onto the radius of the shape it follows
// (a 28-unit slice to the 14 px panel radius, so one unit is half a pixel).

const GOLD_BAND = (id: string, size: number, reverse = false) =>
  litGradient(
    id,
    size,
    [
      [0, C.goldLight],
      [0.3, C.gold],
      [0.7, C.gold],
      [1, C.goldDark],
    ],
    reverse,
  );

const BRASS = radial("brass", [
  [0, C.goldLight],
  [0.55, C.gold],
  [1, C.goldDark],
]);

/** A thin gold arc inside each corner that follows the frame's curve and ends in a small dot: the corner ornament. */
function cornerArcs(size: number, radius: number, inset: number, reach: number): string {
  const r = radius - inset;
  const arc = `M${inset} ${reach}V${inset + r}A${r} ${r} 0 0 1 ${inset + r} ${inset}H${reach}`;
  const dots = `<circle cx="${inset}" cy="${reach}" r="1.5" fill="url(#capGold)"/><circle cx="${reach}" cy="${inset}" r="1.5" fill="url(#capGold)"/>`;
  const place = (transform: string) =>
    `<g transform="${transform}">` +
    `<path d="${arc}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.45" stroke-width="3.2" stroke-linecap="round" transform="translate(0.5 0.7)"/>` +
    `<path d="${arc}" fill="none" stroke="url(#capGold)" stroke-width="1.7" stroke-linecap="round"/>` +
    dots +
    `</g>`;
  return (
    place("") +
    place(`translate(${size} 0) scale(-1 1)`) +
    place(`translate(0 ${size}) scale(1 -1)`) +
    place(`translate(${size} ${size}) scale(-1 -1)`)
  );
}

/** Night-blue enamel panel: outer shadow rim, bevelled gold band, a blue-steel line, gold corner arcs and rivets. */
export function inkPanel(): string {
  const size = 84;
  const radius = 28;
  const defs =
    GOLD_BAND("gold", size) +
    litGradient("capGold", size, [
      [0, C.goldLight],
      [0.5, C.gold],
      [1, C.goldDark],
    ]) +
    litGradient("hi", size, [
      [0, C.glint, 0.95],
      [0.45, C.glint, 0.15],
      [1, C.glint, 0],
    ]) +
    litGradient("steel", size, [
      [0, C.steelLight],
      [0.5, C.steel],
      [1, "#243d66"],
    ]) +
    BRASS;
  const near = cornerPoint(radius, 9);
  const rivet = (x: number, y: number) =>
    stud(x, y, 5.6, "brass") +
    `<circle cx="${x}" cy="${y}" r="2.1" fill="${C.goldDark}" opacity="0.55"/>`;
  const body =
    `<path d="${ring(size, 0.75, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.85" stroke-width="1.5"/>` +
    `<path d="${ring(size, 4.6, radius)}" fill="none" stroke="url(#gold)" stroke-width="6.2"/>` +
    `<path d="${ring(size, 2.8, radius)}" fill="none" stroke="url(#hi)" stroke-width="1.3"/>` +
    `<path d="${ring(size, 8.2, radius)}" fill="none" stroke="${C.goldDark}" stroke-opacity="0.8" stroke-width="1.2"/>` +
    `<path d="${ring(size, 11, radius)}" fill="none" stroke="url(#steel)" stroke-width="3.4"/>` +
    `<path d="${ring(size, 13, radius)}" fill="none" stroke="${C.glint}" stroke-opacity="0.16" stroke-width="0.8"/>` +
    cornerArcs(size, radius, 18, 24) +
    rivet(near, near) +
    rivet(size - near, near) +
    rivet(near, size - near) +
    rivet(size - near, size - near);
  return svg(size, size, defs, body);
}

/** Butter parchment: a stitched leather edge, a thin brass line inside it, and brass studs. */
export function parchmentPanel(): string {
  const size = 84;
  const radius = 28;
  const defs =
    litGradient("leather", size, [
      [0, C.leatherLight],
      [0.4, C.leather],
      [1, C.leatherDark],
    ]) +
    litGradient("brassline", size, [
      [0, C.goldLight],
      [0.5, C.gold],
      [1, C.goldDark],
    ]) +
    BRASS;
  const near = cornerPoint(radius, 8);
  const body =
    `<path d="${ring(size, 1.2, radius)}" fill="none" stroke="${C.leatherDark}" stroke-opacity="0.9" stroke-width="2.4"/>` +
    `<path d="${ring(size, 8, radius)}" fill="none" stroke="url(#leather)" stroke-width="13"/>` +
    `<path d="${ring(size, 3.6, radius)}" fill="none" stroke="${C.glint}" stroke-opacity="0.35" stroke-width="0.9"/>` +
    `<path d="${ring(size, 8, radius)}" fill="none" stroke="${C.parchmentShade}" stroke-opacity="0.75" stroke-width="1" stroke-dasharray="3.2 2.6" stroke-linecap="round"/>` +
    `<path d="${ring(size, 14.9, radius)}" fill="none" stroke="url(#brassline)" stroke-width="1.8"/>` +
    `<path d="${ring(size, 16.1, radius)}" fill="none" stroke="${C.leatherDark}" stroke-opacity="0.35" stroke-width="1"/>` +
    stud(near, near, 5.4, "brass") +
    stud(size - near, near, 5.4, "brass") +
    stud(near, size - near, 5.4, "brass") +
    stud(size - near, size - near, 5.4, "brass");
  return svg(size, size, defs, body);
}

/** A button's trim: a thin bevelled gold rim. `pressed` flips the light and darkens it. */
export function button(pressed: boolean): string {
  const size = 48;
  const radius = 16;
  const defs =
    (pressed
      ? litGradient(
          "gold",
          size,
          [
            [0, C.goldDark],
            [0.5, "#c98a2c"],
            [1, C.gold],
          ],
          false,
        )
      : GOLD_BAND("gold", size)) +
    litGradient("hi", size, [
      [0, C.glint, pressed ? 0.25 : 0.95],
      [0.5, C.glint, 0.1],
      [1, C.glint, 0],
    ]);
  const body =
    `<path d="${ring(size, 0.7, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="${pressed ? 0.95 : 0.75}" stroke-width="1.4"/>` +
    `<path d="${ring(size, 3, radius)}" fill="none" stroke="url(#gold)" stroke-width="4"/>` +
    `<path d="${ring(size, 2.1, radius)}" fill="none" stroke="url(#hi)" stroke-width="1"/>` +
    `<path d="${ring(size, 5.3, radius)}" fill="none" stroke="${C.goldDark}" stroke-opacity="${pressed ? 0.9 : 0.6}" stroke-width="0.9"/>`;
  return svg(size, size, defs, body);
}

/** An inventory cell: a recessed bevel (dark above and left, light below and right) with small gold corner brackets. */
export function slot(): string {
  const size = 48;
  const radius = 16;
  const defs =
    litGradient("dent", size, [
      [0, C.navyDeep],
      [0.5, "#1c2d52"],
      [1, C.steelLight],
    ]) +
    litGradient("bracket", size, [
      [0, C.goldLight],
      [1, C.goldDark],
    ]);
  const bracket = `<path d="M3.2 11.5V7.6Q3.2 3.2 7.6 3.2H11.5" fill="none" stroke="url(#bracket)" stroke-width="2.2" stroke-linecap="round"/>`;
  const body =
    `<path d="${ring(size, 1.1, radius)}" fill="none" stroke="url(#dent)" stroke-width="2.2"/>` +
    `<path d="${ring(size, 3.4, radius)}" fill="none" stroke="${C.steel}" stroke-opacity="0.55" stroke-width="1"/>` +
    bracket +
    `<g transform="translate(${size} 0) scale(-1 1)">${bracket}</g>` +
    `<g transform="translate(0 ${size}) scale(1 -1)">${bracket}</g>` +
    `<g transform="translate(${size} ${size}) scale(-1 -1)">${bracket}</g>`;
  return svg(size, size, defs, body);
}

/**
 * A tab: trim round the top and down both sides; the bottom stays open so the active tab joins the panel under it.
 * `parchment` draws the tab with the leather edge for the journal.
 */
export function tab(parchment: boolean): string {
  const size = 48;
  const radius = 16;
  const defs = parchment
    ? litGradient("edge", size, [
        [0, C.leatherLight],
        [0.5, C.leather],
        [1, C.leatherDark],
      ])
    : litGradient("edge", size, [
        [0, C.goldLight],
        [0.4, C.gold],
        [1, C.goldDark],
      ]);
  // The path goes up the left side, round the top and down the right side. Open at the bottom.
  const open = (inset: number) => {
    const r = Math.max(radius - inset, 0.5);
    return `M${inset} ${size}V${inset + r}A${r} ${r} 0 0 1 ${inset + r} ${inset}H${size - inset - r}A${r} ${r} 0 0 1 ${size - inset} ${inset + r}V${size}`;
  };
  const body =
    `<path d="${open(0.7)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.8" stroke-width="1.4"/>` +
    `<path d="${open(3)}" fill="none" stroke="url(#edge)" stroke-width="4"/>` +
    `<path d="${open(2.1)}" fill="none" stroke="${C.glint}" stroke-opacity="0.55" stroke-width="0.9"/>` +
    `<path d="${open(5.3)}" fill="none" stroke="${parchment ? C.leatherDark : C.goldDark}" stroke-opacity="0.55" stroke-width="0.9"/>`;
  return svg(size, size, defs, body);
}

/** A chip: a thin rim for quick replies and tags. `parchment` is for chips on the dialogue box. */
export function chip(parchment: boolean): string {
  const size = 48;
  const radius = 16;
  const defs = litGradient("edge", size, [
    [0, parchment ? C.leatherLight : C.goldLight],
    [0.5, parchment ? C.leather : C.gold],
    [1, parchment ? C.leatherDark : C.goldDark],
  ]);
  const body =
    `<path d="${ring(size, 0.6, radius)}" fill="none" stroke="${parchment ? C.leatherDark : C.navyDeep}" stroke-opacity="0.55" stroke-width="1.2"/>` +
    `<path d="${ring(size, 2.4, radius)}" fill="none" stroke="url(#edge)" stroke-width="2.6"/>` +
    `<path d="${ring(size, 1.7, radius)}" fill="none" stroke="${C.glint}" stroke-opacity="0.5" stroke-width="0.8"/>`;
  return svg(size, size, defs, body);
}

/** The modal's frame: the ink panel's trim made richer: a double gold band and a curled corner flourish with a gem. */
export function modal(parchment: boolean): string {
  const size = 120;
  const radius = 32;
  const defs =
    (parchment
      ? litGradient("band", size, [
          [0, C.leatherLight],
          [0.4, C.leather],
          [1, C.leatherDark],
        ])
      : GOLD_BAND("band", size)) +
    GOLD_BAND("gold", size) +
    litGradient("steel", size, [
      [0, C.steelLight],
      [0.5, C.steel],
      [1, "#243d66"],
    ]) +
    litGradient("hi", size, [
      [0, C.glint, 0.95],
      [0.45, C.glint, 0.15],
      [1, C.glint, 0],
    ]) +
    BRASS +
    radial("gemCorner", [
      [0, C.glint],
      [0.35, parchment ? C.error : C.mind],
      [1, parchment ? "#8a1f1a" : "#4a2fa0"],
    ]);
  const flourish = (x: number, y: number) =>
    `<g transform="translate(${x} ${y})">` +
    `<circle r="9.4" fill="${C.navyDeep}" opacity="0.55"/>` +
    `<circle r="8.2" fill="url(#brass)"/>` +
    `<circle r="5.2" fill="${C.goldDark}" opacity="0.85"/>` +
    `<circle r="4.3" fill="url(#gemCorner)"/>` +
    `<circle cx="-1.4" cy="-1.6" r="1.3" fill="${C.glint}" opacity="0.9"/>` +
    `</g>`;
  const near = cornerPoint(radius, 11);
  const body = parchment
    ? `<path d="${ring(size, 1.4, radius)}" fill="none" stroke="${C.leatherDark}" stroke-opacity="0.9" stroke-width="2.8"/>` +
      `<path d="${ring(size, 10, radius)}" fill="none" stroke="url(#band)" stroke-width="16"/>` +
      `<path d="${ring(size, 10, radius)}" fill="none" stroke="${C.parchmentShade}" stroke-opacity="0.75" stroke-width="1.1" stroke-dasharray="3.4 2.8" stroke-linecap="round"/>` +
      `<path d="${ring(size, 4.2, radius)}" fill="none" stroke="${C.glint}" stroke-opacity="0.35" stroke-width="1"/>` +
      `<path d="${ring(size, 18.6, radius)}" fill="none" stroke="url(#gold)" stroke-width="2.2"/>` +
      flourish(near, near) +
      flourish(size - near, near) +
      flourish(near, size - near) +
      flourish(size - near, size - near)
    : `<path d="${ring(size, 0.8, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.85" stroke-width="1.6"/>` +
      `<path d="${ring(size, 5, radius)}" fill="none" stroke="url(#gold)" stroke-width="6.8"/>` +
      `<path d="${ring(size, 3.2, radius)}" fill="none" stroke="url(#hi)" stroke-width="1.4"/>` +
      `<path d="${ring(size, 8.8, radius)}" fill="none" stroke="${C.goldDark}" stroke-opacity="0.75" stroke-width="1.3"/>` +
      `<path d="${ring(size, 12.4, radius)}" fill="none" stroke="url(#steel)" stroke-width="3.6"/>` +
      `<path d="${ring(size, 17.2, radius)}" fill="none" stroke="url(#gold)" stroke-width="1.8"/>` +
      `<path d="${ring(size, 18.6, radius)}" fill="none" stroke="${C.navyDeep}" stroke-opacity="0.5" stroke-width="0.8"/>` +
      flourish(near, near) +
      flourish(size - near, near) +
      flourish(near, size - near) +
      flourish(size - near, size - near);
  return svg(size, size, defs, body);
}

/** The gem set into the top edge of a panel (`accent`: the gem colour). 28 wide, 32 tall. */
export function gem(accent: string, deep: string): string {
  const defs =
    litGradient("bezel", 32, [
      [0, C.goldLight],
      [0.5, C.gold],
      [1, C.goldDark],
    ]) +
    `<linearGradient id="face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.glint}"/><stop offset="0.3" stop-color="${accent}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`;
  const body =
    `<path d="M14 1.2 25.6 12.5 14 30.8 2.4 12.5Z" fill="${C.navyDeep}" opacity="0.5" transform="translate(0 1)"/>` +
    `<path d="M14 0.6 26 12.4 14 31 2 12.4Z" fill="url(#bezel)"/>` +
    `<path d="M14 5 22.2 12.4 14 25.6 5.8 12.4Z" fill="url(#face)"/>` +
    `<path d="M14 5 22.2 12.4H5.8Z" fill="${C.glint}" opacity="0.45"/>` +
    `<path d="M14 12.4 22.2 12.4 14 25.6Z" fill="${deep}" opacity="0.35"/>` +
    `<path d="M9.8 9.4 12.4 6.8" stroke="${C.glint}" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/>`;
  return svg(28, 32, defs, body);
}

export const GEMS = {
  gold: [C.player, C.goldDark],
  mind: [C.mind, "#4a2fa0"],
  sim: [C.sim, "#0f6f5c"],
  verified: [C.verified, "#2f7d22"],
  error: [C.error, "#8a1f1a"],
} as const;

/** The fine paper grain laid over the parchment fill: a faint warm noise and a few fibres, tiled. */
export function parchmentGrain(): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">` +
    `<filter id="paper" x="0" y="0" width="100%" height="100%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" stitchTiles="stitch"/>` +
    `<feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.28  0 0 0 0 0.12  0 0 0 0.55 -0.12"/></filter>` +
    `<filter id="fibre" x="0" y="0" width="100%" height="100%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.012 0.18" numOctaves="2" seed="3" stitchTiles="stitch"/>` +
    `<feColorMatrix values="0 0 0 0 0.7  0 0 0 0 0.45  0 0 0 0 0.2  0 0 0 0.5 -0.18"/></filter>` +
    `<rect width="160" height="160" filter="url(#paper)" opacity="0.55"/>` +
    `<rect width="160" height="160" filter="url(#fibre)" opacity="0.22"/></svg>\n`
  );
}

/** Every file of the style, by file name. */
export function enamelSet(): Record<string, string> {
  const files: Record<string, string> = {
    "panel-ink.svg": inkPanel(),
    "panel-parchment.svg": parchmentPanel(),
    "button.svg": button(false),
    "button-pressed.svg": button(true),
    "slot.svg": slot(),
    "tab-ink.svg": tab(false),
    "tab-parchment.svg": tab(true),
    "chip-ink.svg": chip(false),
    "chip-parchment.svg": chip(true),
    "modal-ink.svg": modal(false),
    "modal-parchment.svg": modal(true),
    "parchment-grain.svg": parchmentGrain(),
  };
  for (const [name, [accent, deep]] of Object.entries(GEMS)) {
    files[`gem-${name}.svg`] = gem(accent, deep);
  }
  return files;
}

export { rr };
