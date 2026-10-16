// The "Animated" tab: a guide's walkthrough played as two animations side by side, in step with it.
// - The village map: the world a step produced, after the world of the step before. Villagers who moved walk their real
//   route, people who spoke get a bubble, things that changed get a label, scenes get a banner, and the clock ticks.
// - How the code does it: boxes for the parts of the code (content, the sim, the minds, the brain, the model, tools).
//   The parts whose functions do the work in this step glow, and a packet travels to them from the part working in the
//   step before, labelled with the functions.
// Both are drawn from the walkthrough itself (its worlds and the functions it names), so nothing is animated by hand.
// Pure: the page keeps which step is showing (main.ts).

import { formatTime } from "@sim/clock";
import { describeEvent } from "@sim/event-text";
import type { WorldEvent } from "@sim/events";
import { findRoute } from "@sim/pathing";
import type { NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { layoutLocations, type Point } from "../viewer/layout";
import { escapeHtml, renderInline } from "./markdown";
import type { WalkUi } from "./walk-view";
import type { WalkStep } from "./walkthroughs/types";

// --- which part of the code a function belongs to ------------------------------------------------------------------

export const PARTS = ["tools", "content", "sim", "minds", "brain", "model", "shared"] as const;
export type Part = (typeof PARTS)[number];

const PART_LABEL: Record<Part, [string, string]> = {
  tools: ["Tools", "harness · viewer · guides"],
  content: ["Content", "places · villagers · mystery"],
  sim: ["World & rules", "src/sim · no model"],
  minds: ["Minds", "prompts · checks"],
  brain: ["Brain", "queue · retry · log"],
  model: ["Model", "Ollama or stand-in"],
  shared: ["Shared helpers", "ids · RNG · hashing"],
};

/** The part of the code a `path#name` (or a path) is in. */
export function partOf(ref: string): Part {
  const path = ref.split("#")[0] ?? "";
  if (path.startsWith("src/content/")) return "content";
  if (path.startsWith("src/sim/")) return "sim";
  if (path.startsWith("src/minds/")) return "minds";
  if (path.startsWith("src/brain/adapters/") || path.startsWith("src/brain/embeddings/ollama"))
    return "model";
  if (path.startsWith("src/brain/")) return "brain";
  if (path.startsWith("src/shared/")) return "shared";
  return "tools";
}

/** The parts a step works in, in the order its functions are named. */
export function partsOf(step: WalkStep | undefined): Part[] {
  const parts: Part[] = [];
  for (const ref of step?.code ?? []) {
    const part = partOf(ref);
    if (!parts.includes(part)) parts.push(part);
  }
  return parts;
}

const FLOW_W = 640;
const FLOW_H = 380;
const BOX_W = 132;
const BOX_H = 58;
const BOXES: Record<Part, Point> = {
  tools: { x: 254, y: 24 },
  content: { x: 20, y: 160 },
  sim: { x: 170, y: 160 },
  minds: { x: 320, y: 160 },
  brain: { x: 470, y: 160 },
  model: { x: 470, y: 290 },
  shared: { x: 170, y: 290 },
};
/** The usual direction of calls, drawn faintly behind the packets. */
const WIRES: [Part, Part][] = [
  ["content", "sim"],
  ["sim", "minds"],
  ["minds", "brain"],
  ["brain", "model"],
  ["tools", "sim"],
  ["tools", "minds"],
  ["sim", "shared"],
];

const centre = (part: Part): Point => {
  const box = BOXES[part];
  return { x: box.x + BOX_W / 2, y: box.y + BOX_H / 2 };
};

function curve(a: Point, b: Point, bend = 0.18): string {
  const mx = (a.x + b.x) / 2 - (b.y - a.y) * bend;
  const my = (a.y + b.y) / 2 + (b.x - a.x) * bend;
  return `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`;
}

/** The flow picture for one step. */
export function flowPicture(steps: readonly WalkStep[], index: number): string {
  const now = partsOf(steps[index]);
  const before = steps
    .slice(0, index)
    .map((s) => partsOf(s))
    .filter((p) => p.length > 0)
    .at(-1);
  const from = before?.at(-1);
  const wires = WIRES.map(
    ([a, b]) => `<path class="wire" d="${curve(centre(a), centre(b), 0.06)}"/>`,
  ).join("");
  const boxes = PARTS.map((part) => {
    const { x, y } = BOXES[part];
    const on = now.includes(part);
    const [title, sub] = PART_LABEL[part];
    return `<g class="part${on ? " on" : ""}" transform="translate(${x},${y})">
      <rect width="${BOX_W}" height="${BOX_H}" rx="12"/>
      <text x="${BOX_W / 2}" y="24" text-anchor="middle" class="ptitle">${escapeHtml(title)}</text>
      <text x="${BOX_W / 2}" y="42" text-anchor="middle" class="psub">${escapeHtml(sub)}</text>
    </g>`;
  }).join("");
  // Packets: from the part working before to each part working now, then along this step's own hand-offs.
  const hops: [Part, Part][] = [];
  if (from && now[0] && from !== now[0]) hops.push([from, now[0]]);
  for (let i = 1; i < now.length; i++) {
    const a = now[i - 1];
    const b = now[i];
    if (a && b) hops.push([a, b]);
  }
  const packets = hops
    .map(([a, b], i) => {
      const d = curve(centre(a), centre(b));
      const delay = (i * 0.9).toFixed(1);
      return `<path class="hop" d="${d}" style="animation-delay:${delay}s"/>
        <circle r="8" class="packet" opacity="0"><animate attributeName="opacity" values="0;1;1;0" dur="1.1s" begin="${delay}s" fill="freeze"/><animateMotion dur="1.1s" begin="${delay}s" fill="freeze" path="${d}"/></circle>`;
    })
    .join("");
  const pulse = now
    .map((part) => {
      const c = centre(part);
      return `<circle class="pulse" cx="${c.x}" cy="${c.y}" r="40"/>`;
    })
    .join("");
  const fns = (steps[index]?.code ?? []).map((r) => r.split("#")[1] ?? r).slice(0, 4);
  const anchor = now[0] ? BOXES[now[0]] : null;
  const label =
    anchor && fns.length
      ? `<g class="fnlabel" transform="translate(${Math.min(anchor.x, FLOW_W - 230)},${anchor.y + BOX_H + 10})"><text>${fns.map((f, i) => `<tspan x="0" dy="${i === 0 ? 12 : 16}">${escapeHtml(f)}()</tspan>`).join("")}</text></g>`
      : "";
  return `<svg class="flow" viewBox="0 0 ${FLOW_W} ${FLOW_H}" xmlns="http://www.w3.org/2000/svg">
      <g>${wires}</g>${pulse}<g>${boxes}</g>${packets}${label}
    </svg>`;
}

// --- the village map -----------------------------------------------------------------------------------------------

const MAP_W = 800;
const MAP_H = 520;
const COLORS: Readonly<Record<string, string>> = {
  "npc:mara": "#b5523b",
  "npc:tom": "#2e6f8e",
  "npc:elda": "#5e8a34",
  player: "#8a4fb0",
};

/** The world of the nearest step at or before `index` that has one, and of the one before that. */
export function worldsAround(
  steps: readonly WalkStep[],
  index: number,
): { now: WorldState | null; before: WorldState | null } {
  let now: WorldState | null = null;
  let at = -1;
  for (let i = Math.min(index, steps.length - 1); i >= 0; i--) {
    const w = steps[i]?.world;
    if (w) {
      now = w;
      at = i;
      break;
    }
  }
  let before: WorldState | null = null;
  for (let i = at - 1; i >= 0; i--) {
    const w = steps[i]?.world;
    if (w) {
      before = w;
      break;
    }
  }
  return { now, before };
}

/** Events in `now` that `before` doesn't have (or the last few, with nothing before). */
export function newEvents(before: WorldState | null, now: WorldState): WorldEvent[] {
  if (!before) return now.events.slice(-4);
  const seen = new Set(before.events.map((e) => e.id));
  return now.events.filter((e) => !seen.has(e.id));
}

const SHOWN_EVENTS = new Set<WorldEvent["type"]>([
  "said",
  "scene",
  "picked_up",
  "dropped",
  "gave",
  "used",
  "property_changed",
  "narrated",
  "accused",
  "action_rejected",
  "moved",
  "arrived",
  "claim_checked",
]);

function clip(text: string, n: number): string {
  return text.length > n ? `${text.slice(0, n - 1)}…` : text;
}

/** Up to two lines of about `n` characters, broken at a space; the second is cut short if needed. */
export function wrap(text: string, n: number): [string, string] {
  if (text.length <= n) return [text, ""];
  const cut = text.lastIndexOf(" ", n);
  const at = cut > n / 2 ? cut : n;
  return [text.slice(0, at), clip(text.slice(at).trim(), n)];
}

/** The map picture for one step: places, paths, villagers (walking if they moved), bubbles and labels. */
export function mapPicture(now: WorldState, before: WorldState | null, names: NameLookup): string {
  const ids = Object.keys(now.graph.locations) as (keyof typeof now.graph.locations)[];
  const at = layoutLocations(ids);
  const point = (id: string) => at.get(id as never) ?? { x: MAP_W / 2, y: MAP_H / 2 };

  const seenEdges = new Set<string>();
  const paths: string[] = [];
  for (const [from, list] of Object.entries(now.graph.neighbors)) {
    for (const n of list ?? []) {
      const key = [from, n.to].sort().join("|");
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      const a = point(from);
      const b = point(n.to);
      paths.push(`<line class="road" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`);
    }
  }
  const events = newEvents(before, now).filter((e) => SHOWN_EVENTS.has(e.type));
  const busyPlaces = new Set(events.map((e) => e.locationId));
  const places = ids
    .map((id) => {
      const p = point(id);
      const name = now.graph.locations[id]?.name ?? id;
      return `<g class="place${busyPlaces.has(id) ? " busy" : ""}"><circle cx="${p.x}" cy="${p.y}" r="22"/><text x="${p.x}" y="${p.y + 40}" text-anchor="middle">${escapeHtml(name)}</text></g>`;
    })
    .join("");

  // Actors: grouped at their place, walking along their route if they moved since the step before.
  const actors: { id: string; location: string }[] = [
    ...Object.values(now.npcs).map((n) => ({ id: n.id, location: n.location })),
    { id: "player", location: now.player.location },
  ];
  const byPlace = new Map<string, string[]>();
  for (const a of actors) byPlace.set(a.location, [...(byPlace.get(a.location) ?? []), a.id]);
  const spot = (id: string, location: string) => {
    const here = byPlace.get(location) ?? [id];
    const i = here.indexOf(id);
    const angle = (i / Math.max(1, here.length)) * Math.PI * 2 - Math.PI / 2;
    const p = point(location);
    const r = here.length > 2 ? 42 : 32;
    return { x: p.x + Math.cos(angle) * r, y: p.y + Math.sin(angle) * r };
  };
  const dots = actors
    .map((a) => {
      const was =
        a.id === "player"
          ? before?.player.location
          : before?.npcs[a.id as keyof typeof before.npcs]?.location;
      const end = spot(a.id, a.location);
      const label = (names.actors[a.id as never] ?? a.id).replace(/^the /, "");
      const body = `<circle r="13" fill="${COLORS[a.id] ?? "#666"}"/><text y="4" text-anchor="middle" class="initial">${escapeHtml(label.slice(0, 1).toUpperCase())}</text><text y="-18" text-anchor="middle" class="who">${escapeHtml(label)}</text>`;
      if (was && was !== a.location) {
        const route = findRoute(now.graph, was, a.location as never);
        const stops = route.ok ? route.value.steps.map((s) => point(s)) : [point(was)];
        const d = `M${stops.map((s) => `${s.x},${s.y}`).join(" L")} L${end.x},${end.y}`;
        return `<path class="trail" d="${d}"/><g class="actor">${body}<animateMotion dur="${Math.min(3, 0.8 + stops.length * 0.45).toFixed(2)}s" fill="freeze" path="${d}"/></g>`;
      }
      return `<g class="actor" transform="translate(${end.x},${end.y})">${body}</g>`;
    })
    .join("");

  // Someone who set off but hasn't arrived yet: a dashed line to where they're going.
  const walking = events
    .filter((e): e is Extract<WorldEvent, { type: "moved" }> => e.type === "moved")
    .map((e) => {
      const a = point(e.locationId);
      const b = point(e.to);
      return `<line class="heading-to" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
    })
    .join("");

  // Bubbles for speech, labels for everything else, stacked by place.
  const stack = new Map<string, number>();
  const notes = events
    .slice(-6)
    .map((e, i) => {
      const p = point(e.locationId);
      const k = stack.get(e.locationId) ?? 0;
      stack.set(e.locationId, k + 1);
      const said = describeEvent(e, names, null).split("\n")[0]?.trim() ?? "";
      // A claim check reads as the verdict: a fact passed on, a rumour, or a lie.
      const text =
        e.type === "claim_checked"
          ? e.category === "valid"
            ? "✓ a real fact: listeners learn it"
            : e.category === "lie"
              ? "✗ a lie: recorded against each listener"
              : `≈ ${e.category}: kept as a rumour, never a clue`
          : said;
      const [first, second] = wrap(text, 52);
      const h = second ? 44 : 28;
      const x = Math.min(MAP_W - 330, Math.max(10, p.x - 160));
      const y = Math.max(8, p.y - 96 - k * 50);
      const kind =
        e.type === "said"
          ? "bubble"
          : e.type === "scene"
            ? "banner"
            : e.type === "action_rejected" || (e.type === "claim_checked" && e.category === "lie")
              ? "refused"
              : e.type === "claim_checked"
                ? e.category === "valid"
                  ? "fact"
                  : "rumour"
                : "note";
      const body = second
        ? `<text x="10" y="18">${escapeHtml(first)}</text><text x="10" y="35">${escapeHtml(second)}</text>`
        : `<text x="10" y="19">${escapeHtml(first)}</text>`;
      return `<g class="${kind}" style="animation-delay:${(0.35 + i * 0.45).toFixed(2)}s" transform="translate(${x},${y})"><rect width="320" height="${h}" rx="10"/>${body}</g>`;
    })
    .join("");

  return `<svg class="village" viewBox="0 0 ${MAP_W} ${MAP_H}" xmlns="http://www.w3.org/2000/svg">
      <g>${paths.join("")}</g>${walking}<g>${places}</g><g>${dots}</g><g>${notes}</g>
      <g class="clock" transform="translate(14,${MAP_H - 48})"><rect width="154" height="34" rx="8"/><text x="77" y="23" text-anchor="middle">${escapeHtml(formatTime(now.time))}</text></g>
    </svg>`;
}

/** The whole tab, once the walkthrough has run. */
export function renderAnimTab(
  intro: string,
  steps: readonly WalkStep[],
  ui: WalkUi,
  names: (world: WorldState) => NameLookup,
): string {
  const step = steps[ui.step];
  if (!step) return '<p class="muted">This walkthrough has no steps.</p>';
  const { now, before } = worldsAround(steps, ui.step);
  const changed = step.world !== undefined;
  const dots = steps
    .map(
      (s, i) =>
        `<button class="sdot${i === ui.step ? " on" : i < ui.step ? " done" : ""}" data-walk="${i}" title="${escapeHtml(s.title)}">${i + 1}</button>`,
    )
    .join("");
  const map = now
    ? `${mapPicture(now, changed ? before : now, names(now))}${changed ? "" : '<p class="muted small">Nothing changes in the village at this step: the work is inside the code (right).</p>'}`
    : '<div class="no-village"><p>This part of the code doesn\'t touch the village: follow it on the right.</p></div>';
  return `
    <p class="walk-intro">${renderInline(intro, () => null)}</p>
    <div class="walk-bar">
      <button data-walk="prev" ${ui.step === 0 ? "disabled" : ""}>← Back</button>
      <button data-walk="play">${ui.playing ? "❚❚ Pause" : "▶ Play"}</button>
      <button data-walk="next" ${ui.step === steps.length - 1 ? "disabled" : ""}>Next →</button>
      <span class="sdots">${dots}</span>
    </div>
    <div class="anim-caption" data-step="${ui.step}"><b>Step ${ui.step + 1}: ${renderInline(step.title, () => null)}</b> ${renderInline(step.text, () => null)}</div>
    <div class="anim">
      <section><h4>In the village</h4>${map}</section>
      <section><h4>How the code does it</h4>${flowPicture(steps, ui.step)}
        <p class="muted small">Boxes are parts of the code. The glowing ones do this step's work; the dot carries the work over from the step before. Arrows behind show the usual direction of calls.</p></section>
    </div>`;
}
