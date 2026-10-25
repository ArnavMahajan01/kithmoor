import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PALETTE as C } from "./svg";

// The UI icon set (spec 262b): game-icons.net icons (CC BY 3.0) recoloured to the palette. The originals are copied
// unmodified into assets/third-party/ui/game-icons-net/<author>/ and each icon is drawn twice: a lantern-gold set for
// ink panels (`gold`) and a dark-ink set for parchment (`ink`), both with a thin outline so they read over a busy scene.
// Code asks for an icon by name (src/ui/icons.ts), never by file, so any icon can be swapped for our own art later.

/** Our icon name → `<author folder>/<game-icons.net name>`. */
export const ICONS: Record<string, string> = {
  interact: "lorc/hand",
  talk: "skoll/talk",
  give: "delapouite/present",
  inventory: "delapouite/backpack",
  journal: "lorc/open-book",
  clue: "lorc/magnifying-glass",
  rumor: "lorc/conversation",
  people: "delapouite/three-friends",
  places: "delapouite/village",
  notes: "lorc/quill-ink",
  accuse: "lorc/pointing",
  verified: "delapouite/check-mark",
  close: "lorc/cross-mark",
  sun: "lorc/sun",
  moon: "lorc/moon",
  dawn: "lorc/sunrise",
  dusk: "delapouite/sunset",
  rain: "lorc/raining",
  snow: "lorc/snowing",
  wind: "lorc/windy-stripes",
  cloud: "delapouite/sun-cloud",
  clock: "lorc/stopwatch",
  place: "delapouite/pin",
  settings: "lorc/cog",
  pause: "guard13007/pause-button",
  play: "guard13007/play-button",
  fast: "delapouite/fast-forward-button",
  save: "delapouite/save",
  load: "delapouite/load",
  exit: "delapouite/exit-door",
  mind: "lorc/brain",
  thought: "seregacthtuf/thought-bubble",
  heart: "skoll/hearts",
  happy: "lorc/rainbow-star",
  sad: "lorc/tear-tracks",
  eye: "lorc/eyeball",
  lock: "lorc/padlock",
  sound: "delapouite/sound-on",
  muted: "delapouite/speaker-off",
  alert: "delapouite/ringing-alarm",
  info: "delapouite/info",
  rest: "delapouite/bed",
  fire: "lorc/campfire",
  calendar: "delapouite/calendar",
  coins: "delapouite/coins",
  drink: "delapouite/drinking",
  bread: "delapouite/bread",
};

const SHAPE = /<(path|circle|rect|ellipse|polygon|line|polyline)\b[^>]*?\/>/g;

/** The drawn shapes of a game-icons.net file: everything after its first element, which is the black background. */
function shapes(svg: string): { viewBox: string; shapes: string[] } {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 512 512";
  const all = svg.match(SHAPE) ?? [];
  return { viewBox, shapes: all.slice(1) };
}

function paint(shape: string, fill: string, stroke: string, extra = 0): string {
  const strokeWidth = /stroke-width="([\d.]+)"/.exec(shape);
  const hasStroke = /stroke="/.test(shape);
  const hasFill = /fill="/.test(shape) || !hasStroke;
  let out = shape.replace(/ (fill|stroke)="[^"]*"/g, "");
  const width = (strokeWidth ? Number(strokeWidth[1]) : 0) + extra;
  out = out.replace(/ stroke-width="[\d.]+"/, "");
  const attrs =
    `fill="${hasFill ? fill : "none"}"` +
    (hasStroke || extra > 0
      ? ` stroke="${hasStroke ? stroke : extra > 0 ? stroke : "none"}"`
      : "") +
    (width > 0 && (hasStroke || extra > 0)
      ? ` stroke-width="${width}" stroke-linejoin="round"`
      : "");
  return out.replace(/^<(\w+)/, `<$1 ${attrs}`);
}

export function recolour(original: string, tone: "gold" | "ink"): string {
  const { viewBox, shapes: list } = shapes(original);
  const size = Number(viewBox.split(" ")[2] ?? 512);
  const outline = size * 0.05;
  const defs =
    tone === "gold"
      ? `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.goldLight}"/><stop offset="0.55" stop-color="${C.gold}"/><stop offset="1" stop-color="${C.goldDark}"/></linearGradient>`
      : `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.leatherDark}"/><stop offset="1" stop-color="${C.ink}"/></linearGradient>`;
  const under =
    tone === "gold"
      ? list.map((s) => paint(s, C.navyDeep, C.navyDeep, outline)).join("")
      : list.map((s) => paint(s, C.glint, C.glint, outline * 0.6)).join("");
  const over = list.map((s) => paint(s, "url(#g)", "url(#g)")).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><defs>${defs}</defs>` +
    `<g opacity="${tone === "gold" ? 0.92 : 0.75}">${under}</g>${over}</svg>\n`
  );
}

// Original project-drawn flag, kept in the same palette/icon pipeline as the licensed set.
export const ORIGINAL_ICONS: Record<string, string> = {
  flag: '<svg viewBox="0 0 512 512"><path d="M0 0h512v512H0z"/><path d="M96 40h36v432H96zM148 56c96-48 164 64 268 4v200c-104 60-172-52-268-4z"/></svg>',
};
export function buildOriginalIcons(): void {
  for (const [name, original] of Object.entries(ORIGINAL_ICONS))
    for (const tone of ["gold", "ink"] as const) {
      mkdirSync(`assets/art/ui/icons/${tone}`, { recursive: true });
      writeFileSync(`assets/art/ui/icons/${tone}/${name}.svg`, recolour(original, tone));
    }
}

/** Copies each used original into assets/third-party/ui/game-icons-net/ (unmodified) and writes both recoloured sets. */
export function buildIcons(packRoot: string): void {
  const third = "assets/third-party/ui/game-icons-net";
  for (const [name, source] of Object.entries(ICONS)) {
    const [author, file] = source.split("/") as [string, string];
    const from = `${packRoot}/${author}/${file}.svg`;
    if (!existsSync(from)) throw new Error(`missing icon ${source} (${name})`);
    mkdirSync(`${third}/${author}`, { recursive: true });
    copyFileSync(from, `${third}/${author}/${file}.svg`);
    const original = readFileSync(from, "utf8");
    for (const tone of ["gold", "ink"] as const) {
      mkdirSync(`assets/art/ui/icons/${tone}`, { recursive: true });
      writeFileSync(`assets/art/ui/icons/${tone}/${name}.svg`, recolour(original, tone));
    }
  }
  buildOriginalIcons();
  copyFileSync(`${packRoot}/license.txt`, `${third}/license.txt`);
}

/** `src/ui/icon-names.ts`: the names the UI can ask for, as a type, written beside the art so they cannot drift. */
export function iconNamesModule(): string {
  const names = [...Object.keys(ICONS), ...Object.keys(ORIGINAL_ICONS)].sort();
  return (
    "// Written by `npm run ui:art -- --icons <folder>` (tools/ui-art/icons.ts). Do not edit by hand.\n" +
    `export const ICON_NAMES = [\n${names.map((n) => `  "${n}",`).join("\n")}\n] as const;\n` +
    "export type IconName = (typeof ICON_NAMES)[number];\n"
  );
}
