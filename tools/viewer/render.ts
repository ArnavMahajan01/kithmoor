import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { STARTER_NPCS } from "@content/npcs";
import { buildNames, type NameLookup } from "@sim/perception-text";
import { MAP_SIZE } from "./layout";
import type { ViewerState } from "./state";
import {
  buildInspectorView,
  buildMapView,
  buildSummaryView,
  type ActorMarker,
  type InspectorView,
  type MapView,
  type SummaryView,
} from "./view";

// Turns views into HTML strings. Every piece of text from the world goes through `escapeHtml`, because villager
// names, speech, and object names are data, not markup.

export const VILLAGER_COLORS = [
  "#d1495b",
  "#2e86ab",
  "#e0a100",
  "#6a994e",
  "#8e5aa8",
  "#2a9d8f",
] as const;
const PLAYER_COLOR = "#222222";
export const STEP_MINUTES = [1, 10, 30, 60] as const;
export const THINK_REASONS = ["thought", "plan_finished", "spoken_to", "interrupted"] as const;

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function colorOf(marker: ActorMarker): string {
  if (marker.color === null) return PLAYER_COLOR;
  return VILLAGER_COLORS[marker.color % VILLAGER_COLORS.length] ?? PLAYER_COLOR;
}

const NODE = { width: 120, height: 40 } as const;

/** The village as an SVG: places, paths with their minutes, and who stands where. */
export function renderMap(view: MapView, selected: NpcId | null): string {
  const edges = view.edges
    .map((edge) => {
      const midX = (edge.a.x + edge.b.x) / 2;
      const midY = (edge.a.y + edge.b.y) / 2;
      return (
        `<line class="path" x1="${edge.a.x}" y1="${edge.a.y}" x2="${edge.b.x}" y2="${edge.b.y}"/>` +
        `<g class="minutes"><rect x="${midX - 14}" y="${midY - 9}" width="28" height="18" rx="4"/>` +
        `<text x="${midX}" y="${midY + 4}">${edge.minutes}m</text></g>`
      );
    })
    .join("");

  const nodes = view.nodes
    .map((node) => {
      const objects = node.objects.length > 0 ? node.objects.join(", ") : "nothing visible";
      const markers = node.actors
        .map((actor, index) => {
          const cx = node.x - ((node.actors.length - 1) * 24) / 2 + index * 24;
          const cy = node.y + NODE.height / 2 + 20;
          const ring = actor.id === selected ? " selected" : "";
          const attributes =
            actor.id === "player" ? "" : ` data-action="select" data-npc="${escapeHtml(actor.id)}"`;
          return (
            `<g class="actor${ring}"${attributes}><title>${escapeHtml(actor.id)}</title>` +
            `<circle cx="${cx}" cy="${cy}" r="11" fill="${colorOf(actor)}"/>` +
            `<text x="${cx}" y="${cy + 4}">${escapeHtml(actor.label)}</text></g>`
          );
        })
        .join("");
      return (
        `<g class="place${node.indoors ? " indoors" : ""}"><title>${escapeHtml(node.name)}: ${escapeHtml(objects)}</title>` +
        `<rect x="${node.x - NODE.width / 2}" y="${node.y - NODE.height / 2}" width="${NODE.width}" height="${NODE.height}" rx="8"/>` +
        `<text class="name" x="${node.x}" y="${node.y - 2}">${escapeHtml(node.name)}</text>` +
        `<text class="things" x="${node.x}" y="${node.y + 13}">${node.objects.length} visible</text>${markers}</g>`
      );
    })
    .join("");

  return `<svg class="map" viewBox="0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}" role="img" aria-label="Village map">${edges}${nodes}</svg>`;
}

function renderSummary(summary: SummaryView): string {
  const due =
    summary.due.length > 0
      ? summary.due.map((v) => `<li>${escapeHtml(v.name)}</li>`).join("")
      : '<li class="none">nobody</li>';
  const events =
    summary.events.length > 0
      ? summary.events.map((line) => `<li>${escapeHtml(line)}</li>`).join("")
      : '<li class="none">no events yet</li>';
  const violations =
    summary.violations.length > 0
      ? summary.violations.map((line) => `<li class="bad">${escapeHtml(line)}</li>`).join("")
      : '<li class="good">no problems</li>';
  return (
    `<section><h2>Due to think</h2><ul>${due}</ul></section>` +
    `<section><h2>Recent events</h2><ul class="events">${events}</ul></section>` +
    `<section><h2>Invariants</h2><ul>${violations}</ul></section>`
  );
}

function renderInspector(
  inspector: InspectorView | null,
  state: ViewerState,
  names: NameLookup,
): string {
  const picker = sortedKeys(state.world.npcs)
    .map((id) => {
      const active = id === state.selected ? " active" : "";
      return `<button class="pick${active}" data-action="select" data-npc="${escapeHtml(id)}">${escapeHtml(names.actors[id] ?? id)}</button>`;
    })
    .join("");
  if (!inspector) {
    return `<section><h2>Villager</h2><div class="picker">${picker}</div><p class="none">Select a villager (click one here or on the map).</p></section>`;
  }

  const places = sortedKeys(state.world.graph.locations)
    .map(
      (id) => `<option value="${escapeHtml(id)}">${escapeHtml(names.locations[id] ?? id)}</option>`,
    )
    .join("");
  const options = (choices: readonly { id: string; label: string }[], none: string) =>
    choices.length > 0
      ? choices
          .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`)
          .join("")
      : `<option value="">${escapeHtml(none)}</option>`;
  const disabledUnless = (enabled: boolean) => (enabled ? "" : " disabled");
  const reasons = THINK_REASONS.map((reason) => `<option>${reason}</option>`).join("");
  const facts: [string, string][] = [
    ["Role", inspector.role],
    ["Place", inspector.place],
    ["Doing", inspector.activity + (inspector.busy ? ` (busy until ${inspector.busy})` : "")],
    ["Energy / hunger", `${inspector.energy} / ${inspector.hunger}`],
    ["Mood", inspector.mood],
    ["Next think", `${inspector.nextThink}${inspector.due ? " (due now)" : ""}`],
    ["Carrying", inspector.carrying.join(", ") || "nothing"],
    [
      "Plan",
      inspector.plan.length > 0
        ? inspector.plan.map((s, i) => `${i + 1}. ${s}`).join("  ")
        : "none",
    ],
  ];
  const rows = facts
    .map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`)
    .join("");
  const lastLook = state.lastLook
    ? `<h3>Last look</h3><pre>${escapeHtml(state.lastLook)}</pre>`
    : "";

  return (
    `<section><h2>${escapeHtml(inspector.name)}</h2><div class="picker">${picker}</div>` +
    `<table>${rows}</table>` +
    `<h3>Would see and hear now</h3><pre>${escapeHtml(inspector.perception)}</pre>${lastLook}` +
    `<div class="controls">` +
    `<button data-action="look">Look (marks speech as heard)</button>` +
    `<div><select id="think-reason">${reasons}</select> <button data-action="schedule">Schedule think</button></div>` +
    `<div><select id="pick-object">${options(inspector.visibleObjects, "nothing here")}</select> <button data-action="pickUp"${disabledUnless(inspector.visibleObjects.length > 0)}>Pick up</button></div>` +
    `<div><select id="drop-object">${options(inspector.carried, "carrying nothing")}</select> into <select id="drop-into"><option value="">the ground</option>${options(inspector.containers, "")}</select> <button data-action="drop"${disabledUnless(inspector.carried.length > 0)}>Drop</button></div>` +
    `<div><select id="give-object">${options(inspector.carried, "carrying nothing")}</select> to <select id="give-to">${options(inspector.peopleHere, "nobody here")}</select> <button data-action="give"${disabledUnless(inspector.carried.length > 0 && inspector.peopleHere.length > 0)}>Give</button></div>` +
    `<div><select id="use-object">${options(inspector.usable, "nothing to use")}</select> on <select id="use-target"><option value="">(nothing: the place)</option>${options(inspector.useTargets, "")}</select> <button data-action="use"${disabledUnless(inspector.usable.length > 0)}>Use</button></div>` +
    `<div><input id="say-text" placeholder="say something" autocomplete="off"/> to <select id="say-to"><option value="">everyone</option>${options(inspector.peopleHere, "")}</select> <button data-action="say">Say</button></div>` +
    `<div><input id="wait-minutes" value="30" size="3"/> min <input id="wait-label" placeholder="doing what? (fishing)" autocomplete="off"/> <button data-action="wait">Wait</button></div>` +
    `<div><select id="move-to">${places}</select> <button data-action="walk">Walk to</button></div>` +
    `<div class="plan"><label><input type="checkbox" id="queue-step"/> Queue the button above as a plan step instead of doing it now</label> ` +
    `<button data-action="clearPlan"${disabledUnless(inspector.plan.length > 0)}>Clear plan</button></div>` +
    `<div class="dev"><span>Dev edit:</span> <button data-action="teleport">Teleport to the place above</button></div>` +
    `</div></section>`
  );
}

/** The whole page body for a state. */
export function renderApp(state: ViewerState): string {
  const names = buildNames(state.world, STARTER_NPCS);
  const summary = buildSummaryView(state.world, names);
  const inspector = state.selected
    ? buildInspectorView(state.world, state.selected, names, STARTER_NPCS)
    : null;
  const steps = STEP_MINUTES.map(
    (minutes) => `<button data-action="step" data-minutes="${minutes}">+${minutes}</button>`,
  ).join("");
  const notice = state.notice ? `<p class="notice">${escapeHtml(state.notice)}</p>` : "";

  return (
    `<header><h1>Kithmoor world viewer <small>dev tool</small></h1>` +
    `<div class="clock"><strong>${escapeHtml(summary.time)}</strong> (${escapeHtml(summary.timeOfDay)}) ${steps} minutes</div>` +
    `<div class="seed"><label>Seed <input id="seed-input" value="${state.seed}" size="8"/></label> <button data-action="reset">Reset</button></div></header>` +
    `${notice}<main><div class="left">${renderMap(buildMapView(state.world, names), state.selected)}</div>` +
    `<div class="right">${renderInspector(inspector, state, names)}${renderSummary(summary)}</div></main>`
  );
}
