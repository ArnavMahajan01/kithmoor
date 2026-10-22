// Small helpers for drawing the UI frames as SVG strings (spec 262b). Every colour comes from the palette in
// context/ui-context.md; the frames are written once, here, so every size and variant stays on the palette.

export const PALETTE = {
  navyDeep: "#0b1630",
  navy: "#17233d", // --bg-panel
  navyRaised: "#22325a", // --bg-panel-raised
  steel: "#3a5a8c", // --border-panel
  steelLight: "#6f95cc",
  parchment: "#fbecc6", // --bg-parchment
  parchmentShade: "#f0d59a", // --bg-parchment-shade
  leather: "#b4692f", // --border-parchment
  leatherDark: "#5a3a26", // the Wood ramp's second step
  leatherLight: "#d39a62", // the Dirt path ramp
  gold: "#f2b840", // --trim-gold
  goldLight: "#ffe08a", // --trim-gold-light
  goldDark: "#a8621f", // --trim-gold-dark
  glint: "#fffbe8", // --glint
  ink: "#3a2418", // --text-ink
  player: "#ffbf3c", // --accent-player
  mind: "#a07bff", // --accent-mind
  sim: "#2ec4a0", // --accent-sim
  verified: "#6fd34f", // --state-verified
  error: "#ff5a4e", // --state-error
} as const;

/** A rounded rectangle path: x, y, width, height and corner radius. */
export function rr(x: number, y: number, w: number, h: number, r: number): string {
  const k = Math.min(r, w / 2, h / 2);
  return (
    `M${x + k} ${y}H${x + w - k}A${k} ${k} 0 0 1 ${x + w} ${y + k}V${y + h - k}` +
    `A${k} ${k} 0 0 1 ${x + w - k} ${y + h}H${x + k}A${k} ${k} 0 0 1 ${x} ${y + h - k}` +
    `V${y + k}A${k} ${k} 0 0 1 ${x + k} ${y}Z`
  );
}

/** The outline of a frame `inset` units inside a `size` × `size` box whose corners have radius `radius`. */
export function ring(size: number, inset: number, radius: number): string {
  return rr(inset, inset, size - 2 * inset, size - 2 * inset, Math.max(radius - inset, 0.5));
}

/** A diagonal gradient from the top left (lit) to the bottom right (shaded) over the whole image. */
export function litGradient(
  id: string,
  size: number,
  stops: readonly (readonly [number, string, number?])[],
  reverse = false,
): string {
  const [a, b] = reverse ? [size, 0] : [0, size];
  return (
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a}" y1="${a}" x2="${b}" y2="${b}">` +
    stops
      .map(
        ([offset, color, opacity = 1]) =>
          `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`,
      )
      .join("") +
    `</linearGradient>`
  );
}

export function radial(id: string, stops: readonly (readonly [number, string])[]): string {
  return (
    `<radialGradient id="${id}" cx="0.38" cy="0.32" r="0.8">` +
    stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("") +
    `</radialGradient>`
  );
}

export function svg(width: number, height: number, defs: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs>${defs}</defs>${body}</svg>\n`
  );
}

/** A round brass or gold stud with a glint, centred at (x, y). */
export function stud(x: number, y: number, r: number, gradient: string): string {
  return (
    `<circle cx="${x}" cy="${y}" r="${r + 0.9}" fill="${PALETTE.navyDeep}" opacity="0.55"/>` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${gradient})"/>` +
    `<circle cx="${x - r * 0.3}" cy="${y - r * 0.34}" r="${r * 0.32}" fill="${PALETTE.glint}" opacity="0.85"/>`
  );
}

/** The point on a corner arc's diagonal: for the top-left corner of a `radius`-sized corner, `inset` units in. */
export function cornerPoint(radius: number, inset: number): number {
  return radius - (radius - inset) * Math.SQRT1_2;
}

/** A path drawn once for the four corners (a top-left shape mirrored with a transform). */
export function mirrorFour(size: number, shape: string): string {
  return (
    `<g>${shape}</g>` +
    `<g transform="translate(${size} 0) scale(-1 1)">${shape}</g>` +
    `<g transform="translate(0 ${size}) scale(1 -1)">${shape}</g>` +
    `<g transform="translate(${size} ${size}) scale(-1 -1)">${shape}</g>`
  );
}
