import { defaultSettings } from "@ui/settings";
import { PERFORMANCE_PROFILES } from "@bridge/performance-preset";
import { DEFAULT_KEY_BINDINGS, remapKey } from "@bridge/key-bindings";
// Draws the visual village for one step of the story: a sketch of the map and the panels that step has switched on.
// Pure: a lab, the switched-on features and the page's own choices in, an HTML string out. Buttons carry `data-op`
// (and `data-arg`) attributes that main.ts turns into calls on the lab.

import { estimateTokens } from "@brain/tokens";
import { starterLocationEdges } from "@content/locations";
import type { LocationId, NpcId, ObjectId } from "@shared/ids";
import { PLAYER, type ActorId } from "@sim/actors";
import { formatTime, timeOfDay } from "@sim/clock";
import { activeConversations } from "@sim/conversation/session";
import { describeEvent } from "@sim/event-text";
import { inventoryOf } from "@sim/inventory";
import { checkInvariants } from "@sim/invariants";
import { memoriesOf } from "@sim/memory/store";
import { knows } from "@sim/knowledge/knowledge";
import { endingSummary } from "@sim/mystery/ending";
import { mysteryProgress } from "@sim/mystery/progress";
import { findRoute } from "@sim/pathing";
import { perceive } from "@sim/perception";
import { renderPerception } from "@sim/perception-text";
import { relationshipOf } from "@sim/relationships";
import { currentRoutine } from "@sim/routine";
import { dueThinkers } from "@sim/scheduler";
import { cast, namesOf, VILLAGERS, type Lab } from "./lab";
import { escapeHtml as esc } from "./markdown";
import type { Feature } from "./scenes";

/** What the page itself remembers between clicks (not part of the world). */
export interface StageUi {
  readonly place: LocationId | null;
  readonly routeFrom: LocationId | null;
  readonly openCall: number | null;
  readonly queue: readonly string[] | null;
  readonly similarity: number | null;
}

export const EMPTY_UI: StageUi = {
  place: null,
  routeFrom: null,
  openCall: null,
  queue: null,
  similarity: null,
};

/** A sketch of the village (the sim has no coordinates; only walking minutes). */
const PLACE_XY: Record<string, readonly [number, number]> = {
  "loc:chapel": [380, 60],
  "loc:cottage-mara": [580, 40],
  "loc:cottage-elda": [95, 115],
  "loc:tavern": [190, 200],
  "loc:square": [380, 230],
  "loc:farm": [640, 220],
  "loc:well": [410, 340],
  "loc:cottage-tom": [600, 390],
  "loc:river": [260, 430],
  "loc:forest-edge": [660, 470],
};
const DOT: Record<string, string> = {
  "npc:mara": "#2e86ab",
  "npc:tom": "#b7832f",
  "npc:elda": "#8a4f7d",
  player: "#2f7d4f",
};
const LETTER: Record<string, string> = {
  "npc:mara": "M",
  "npc:tom": "T",
  "npc:elda": "E",
  player: "You",
};

type On = ReadonlySet<Feature>;

function panel(
  on: On,
  focus: On,
  needs: Feature,
  title: string,
  body: string,
  also: readonly Feature[] = [],
): string {
  if (!on.has(needs)) return "";
  const isNew = [needs, ...also].some((f) => focus.has(f));
  return `<section class="panel${isNew ? " new" : ""}"><h4>${esc(title)}${isNew ? '<span class="badge">new in this step</span>' : ""}</h4>${body}</section>`;
}

function button(op: string, label: string, arg = ""): string {
  return `<button data-op="${op}" data-arg="${esc(arg)}">${esc(label)}</button>`;
}

function optionList(items: readonly (readonly [string, string])[], selected = ""): string {
  return items
    .map(
      ([v, l]) =>
        `<option value="${esc(v)}"${v === selected ? " selected" : ""}>${esc(l)}</option>`,
    )
    .join("");
}

// --- the map ---------------------------------------------------------------------------------------------------

function mapSvg(lab: Lab, on: On, focus: On, ui: StageUi): string {
  const world = lab.world;
  const names = namesOf(lab);
  const xy = (id: string) => PLACE_XY[id] ?? [0, 0];
  let route: readonly LocationId[] = [];
  let routeNote = "";
  if (on.has("route") && ui.routeFrom && ui.place && ui.routeFrom !== ui.place) {
    const found = findRoute(world.graph, ui.routeFrom, ui.place);
    if (found.ok) {
      route = found.value.steps;
      routeNote = `${names.locations[ui.routeFrom] ?? ""} → ${names.locations[ui.place] ?? ""}: ${found.value.minutes} minutes, via ${route.length - 2} place(s)`;
    }
  }
  const onRoute = (a: string, b: string) =>
    route.some((s, i) => (s === a && route[i + 1] === b) || (s === b && route[i + 1] === a));

  const edges = starterLocationEdges
    .map((e) => {
      const [x1, y1] = xy(e.from);
      const [x2, y2] = xy(e.to);
      const lit = onRoute(e.from, e.to);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="path${lit ? " lit" : ""}"/>
        <text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" class="mins">${e.minutes}</text>`;
    })
    .join("");

  const groups = new Map<string, ActorId[]>();
  const actors: ActorId[] = [...VILLAGERS, PLAYER];
  if (on.has("villagers")) {
    for (const id of actors) {
      const loc = id === PLAYER ? world.player.location : world.npcs[id]?.location;
      if (loc) groups.set(loc, [...(groups.get(loc) ?? []), id]);
    }
  }

  const places = Object.entries(world.graph.locations)
    .map(([id, loc]) => {
      const [x, y] = xy(id);
      const w = loc.name.length * 7.4 + 22;
      const things = Object.values(world.placements).filter((p) => "at" in p && p.at === id).length;
      const chosen = ui.place === id || ui.routeFrom === id;
      const badge =
        on.has("objects") && things > 0
          ? `<circle cx="${x + w / 2}" cy="${y - 13}" r="9" class="count"/><text x="${x + w / 2}" y="${y - 9.5}" class="count-text">${things}</text>`
          : "";
      return `<g class="place${chosen ? " chosen" : ""}" data-op="place" data-arg="${id}">
        <rect x="${x - w / 2}" y="${y - 14}" width="${w}" height="28" rx="14"/>
        <text x="${x}" y="${y + 4.5}">${esc(loc.name)}</text>${badge}</g>`;
    })
    .join("");

  const dots = [...groups.entries()]
    .flatMap(([loc, ids]) =>
      ids.map((id, i) => {
        const [x, y] = xy(loc);
        const cx = x + (i - (ids.length - 1) / 2) * 34;
        const cy = y + 32;
        const state = id === PLAYER ? world.player : world.npcs[id];
        const walking = state?.pending?.type === "move_to" ? state.pending.to : null;
        const arrow =
          on.has("walk") && walking
            ? (() => {
                const [tx, ty] = xy(walking);
                return `<line x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty + 32}" class="walking"/>`;
              })()
            : "";
        const label = LETTER[id] ?? "?";
        const faded = id === PLAYER && !on.has("player") ? " faded" : "";
        const picked = lab.selected === id ? " picked" : "";
        return `${arrow}<g class="dot${faded}${picked}" data-op="select" data-arg="${id}">
          <circle cx="${cx}" cy="${cy}" r="${label.length > 1 ? 17 : 14}" fill="${DOT[id] ?? "#777"}"/>
          <text x="${cx}" y="${cy + 4.5}">${label}</text></g>`;
      }),
    )
    .join("");

  const isNew =
    focus.has("map") ||
    focus.has("route") ||
    focus.has("villagers") ||
    focus.has("objects") ||
    focus.has("walk");
  return `<div class="map-wrap${isNew ? " new" : ""}">
    <svg viewBox="0 0 760 500" class="map">${edges}${places}${dots}</svg>
    <div class="map-note">${
      routeNote
        ? esc(routeNote)
        : on.has("route")
          ? "Click a place, then another, to find the quickest route."
          : "A sketch of the village map (the game has no art yet)."
    }${on.has("walk") ? " A dashed line means someone is walking there; they arrive when time reaches it." : ""}</div>
  </div>`;
}

// --- panels ------------------------------------------------------------------------------------------------------

function topBar(lab: Lab, on: On): string {
  const t = lab.world.time;
  const clock = on.has("clock")
    ? `<span class="clock">${esc(formatTime(t))}</span><span class="tod">${timeOfDay(t)}</span>`
    : "";
  const ticks = on.has("tick")
    ? [5, 30, 60, 180].map((m) => button("advance", `+${m} min`, String(m))).join("")
    : "";
  return `<div class="topbar">${clock}${ticks}${button("reset", "Reset village")}</div>`;
}

function selectedPanel(lab: Lab, on: On, focus: On): string {
  if (!on.has("villagers")) return "";
  const world = lab.world;
  const names = namesOf(lab);
  const id = lab.selected;
  const state = id === PLAYER ? world.player : world.npcs[id];
  if (!state) return "";
  const npc = id === PLAYER ? null : world.npcs[id];
  const profile = id === PLAYER ? null : cast.profiles[id];
  const name = id === PLAYER ? "You (the newcomer)" : (profile?.name ?? id);
  const idText = on.has("ids") ? ` <code>${esc(id)}</code>` : "";
  const rows: string[] = [
    `<b>${esc(name)}</b>${idText}${profile ? ` · ${esc(profile.role)}, ${profile.age}` : ""}`,
    `At <b>${esc(names.locations[state.location] ?? state.location)}</b>${on.has("ids") ? ` <code>${esc(state.location)}</code>` : ""} · ${esc(state.activity)}${state.busyUntil ? ` until ${esc(formatTime(state.busyUntil).replace(/Day \d+, /, ""))}` : ""}`,
  ];
  if (npc && on.has("needs")) {
    const bar = (label: string, v: number, bad: boolean) =>
      `<div class="bar"><span>${label} ${v}</span><i style="width:${v}%" class="${bad ? "warnbar" : ""}"></i></div>`;
    rows.push(
      bar("energy", npc.energy, npc.energy < 30) + bar("hunger", npc.hunger, npc.hunger > 70),
    );
  }
  if (on.has("objects")) {
    const held = inventoryOf(world, id).map((o) => names.objects[o] ?? o);
    rows.push(`Carrying: ${held.length ? esc(held.join(", ")) : "nothing"}`);
  }
  if (npc && on.has("plans") && npc.plan.length)
    rows.push(`Plan: ${esc(npc.plan.map((a) => a.type).join(" → "))}`);
  if (npc && on.has("content") && profile) {
    const habit = currentRoutine(profile, timeOfDay(world.time));
    if (habit) rows.push(`Habit now: <i>${esc(habit.hint)}</i>`);
  }
  if (npc && on.has("think")) {
    if (npc.lastThought) rows.push(`Last thought: “${esc(npc.lastThought)}”`);
    if (npc.currentIntent) rows.push(`Intent: ${esc(npc.currentIntent)}`);
  }
  if (npc && on.has("reflect") && npc.goals.length)
    rows.push(`Goals: ${esc(npc.goals.join("; "))}`);
  if (npc && on.has("reflect") && npc.opinionOfPlayer)
    rows.push(`Of the newcomer: <i>${esc(npc.opinionOfPlayer)}</i>`);
  const pick = [...VILLAGERS, ...(on.has("player") ? [PLAYER] : [])]
    .map(
      (a) =>
        `<button data-op="select" data-arg="${a}" class="${a === id ? "on" : ""}">${esc(a === PLAYER ? "You" : (cast.profiles[a as NpcId]?.name ?? a))}</button>`,
    )
    .join("");
  return panel(
    on,
    focus,
    "villagers",
    "Selected",
    `<div class="pick">${pick}</div>${rows.map((r) => `<div>${r}</div>`).join("")}`,
    ["needs", "plans", "content", "ids"],
  );
}

function placePanel(lab: Lab, on: On, focus: On, ui: StageUi): string {
  if (!on.has("objects") || !ui.place) return "";
  const world = lab.world;
  const names = namesOf(lab);
  const describe = (id: ObjectId): string => {
    const obj = world.objects[id];
    const props = Object.entries(obj?.properties ?? {})
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(", ");
    const inside = Object.entries(world.placements)
      .filter(([, p]) => "inside" in p && p.inside === id)
      .map(([o]) => describe(o as ObjectId));
    return `<li>${esc(names.objects[id] ?? id)}${props ? ` <span class="muted">(${esc(props)})</span>` : ""}${inside.length ? `<ul>${inside.join("")}</ul>` : ""}</li>`;
  };
  const here = Object.entries(world.placements)
    .filter(([, p]) => "at" in p && p.at === ui.place)
    .map(([o]) => describe(o as ObjectId));
  return panel(
    on,
    focus,
    "objects",
    `At ${names.locations[ui.place] ?? ui.place}`,
    here.length
      ? `<ul class="tree">${here.join("")}</ul>`
      : "<p class=muted>Nothing on the ground here.</p>",
  );
}

function actionPanel(lab: Lab, on: On, focus: On): string {
  if (!on.has("actions")) return "";
  const names = namesOf(lab);
  const actor = lab.selected;
  if (actor === PLAYER && !on.has("player"))
    return panel(
      on,
      focus,
      "actions",
      "Do something",
      "<p class=muted>The player can't act until phase 10. Select a villager.</p>",
    );
  const types: [string, string, Feature][] = [
    ["move_to", "walk to", "walk"],
    ["pick_up", "pick up", "handle"],
    ["drop", "drop", "handle"],
    ["give", "give", "handle"],
    ["say", "say", "speak"],
    ["wait", "wait", "speak"],
    ["use", "use", "use"],
  ];
  const open = types.filter(([, , f]) => on.has(f));
  if (!open.length)
    return panel(
      on,
      focus,
      "actions",
      "Do something",
      "<p class=muted>The seven actions exist as a list; each switches on in its own guide.</p>",
    );
  const places = Object.entries(names.locations);
  const objects = Object.entries(names.objects);
  const people = ([...VILLAGERS, PLAYER] as string[])
    .filter((p) => p !== actor)
    .map(
      (p) =>
        [p, p === PLAYER ? "the newcomer" : (cast.profiles[p as NpcId]?.name ?? p)] as [
          string,
          string,
        ],
    );
  const who = actor === PLAYER ? "You" : (cast.profiles[actor]?.name ?? actor);
  const body = `
    <div class="form">
      <label>${esc(who)} will <select id="act-type">${optionList(open.map(([v, l]) => [v, l]))}</select></label>
      <label>place <select id="act-place">${optionList(places)}</select></label>
      <label>thing <select id="act-object">${optionList(objects)}</select></label>
      <label>to / on <select id="act-to"><option value="">(nobody)</option>${optionList(people)}${optionList(objects.map(([v, l]) => [v, `the ${l}`]))}</select></label>
      <label>words <input id="act-text" value="Good morning."></label>
      <label>minutes <input id="act-minutes" type="number" value="15" min="1"></label>
      ${button("act", "Do it")}
    </div>
    <p class="muted">Only the fields the action needs are used. The world checks it and refuses in words if it can't happen.</p>`;
  return panel(on, focus, "actions", "Do something", body, ["walk", "handle", "speak", "use"]);
}

function perceptionPanel(lab: Lab, on: On, focus: On): string {
  if (!on.has("perception") || lab.selected === PLAYER) return "";
  const text = renderPerception(perceive(lab.world, lab.selected), namesOf(lab));
  return panel(
    on,
    focus,
    "perception",
    "What they perceive",
    `<pre class="soft">${esc(text)}</pre>`,
  );
}

function worldPanel(lab: Lab, on: On, focus: On): string {
  const w = lab.world as unknown as Record<string, unknown>;
  const size = (v: unknown) =>
    Array.isArray(v)
      ? `${v.length} items`
      : v && typeof v === "object"
        ? `${Object.keys(v).length} entries`
        : String(v);
  const rows = Object.keys(w)
    .sort()
    .map((k) => `<tr><td><code>${esc(k)}</code></td><td>${esc(size(w[k]))}</td></tr>`)
    .join("");
  return panel(
    on,
    focus,
    "world",
    "World state (one value)",
    `<table class="small">${rows}</table>`,
  );
}

function eventsPanel(lab: Lab, on: On, focus: On): string {
  const names = namesOf(lab);
  const lines = lab.world.events
    .filter((e) => e.type !== "think_started" && e.type !== "think_finished")
    .slice(-14)
    .map(
      (e) =>
        `<div><span class="t">${esc(formatTime(e.time).replace(/Day \d+, /, ""))}</span> ${esc(describeEvent(e, names, null))}</div>`,
    )
    .join("");
  return panel(
    on,
    focus,
    "events",
    "Event log (newest last)",
    `<div class="log">${lines || "<span class=muted>No events yet.</span>"}</div>`,
  );
}

function duePanel(lab: Lab, on: On, focus: On): string {
  const due = dueThinkers(lab.world).map((id) => cast.profiles[id]?.name ?? id);
  const problems = checkInvariants(lab.world);
  return panel(
    on,
    focus,
    "tick",
    "Who is due · the checker",
    `<div>Due to think now: <b>${due.length ? esc(due.join(", ")) : "nobody"}</b>${on.has("think") ? "" : ' <span class="muted">(nothing answers yet)</span>'}</div>
     <div>Invariant checker: ${problems.length ? `<b class="bad">${problems.length} problem(s)</b>` : '<b class="good">all fine</b>'}</div>`,
  );
}

function brainPanel(lab: Lab, on: On, focus: On, ui: StageUi): string {
  if (!on.has("brainlog")) return "";
  const calls = lab.calls
    .map((c, i) => ({ c, i }))
    .slice(-8)
    .reverse()
    .map(({ c, i }) => {
      const head = `<button class="call ${c.ok ? "ok" : "fail"}" data-op="call" data-arg="${i}">${c.ok ? "✓" : "✗"} ${esc(c.purpose)} · ${esc(c.who || "-")} · ${esc(c.priority)}${c.replies.length > 1 ? ` · ${c.replies.length} tries` : ""}</button>`;
      if (ui.openCall !== i) return head;
      const prompt = on.has("prompt")
        ? `<details open><summary>Prompt${on.has("budget") ? ` (≈ ${estimateTokens(c.system + c.user)} tokens)` : ""}</summary><pre class="soft">${esc(c.system)}\n\n${esc(c.user)}</pre></details>`
        : "";
      const replies = c.replies
        .map(
          (r, k) => `<div><span class="muted">reply ${k + 1}:</span> <code>${esc(r)}</code></div>`,
        )
        .join("");
      return `${head}<div class="call-body">${prompt}${replies}<div class="muted">checked result:</div><pre class="soft">${esc(c.result)}</pre></div>`;
    })
    .join("");
  const extras = on.has("retry") ? button("retry", "Ask with a bad first reply") : "";
  return panel(
    on,
    focus,
    "brainlog",
    "Brain calls (scripted, no real model)",
    `${extras}<div class="calls">${calls || '<span class="muted">No calls yet.</span>'}</div>`,
    ["retry", "prompt", "budget"],
  );
}

function queuePanel(on: On, focus: On, ui: StageUi): string {
  const order = ui.queue ? `<ol>${ui.queue.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>` : "";
  return panel(
    on,
    focus,
    "queue",
    "The queue",
    `<p>Three villagers ask, then you ask. One call runs at a time.</p>${button("queue", "Run the queue demo")}${order}`,
  );
}

function embedPanel(on: On, focus: On, ui: StageUi): string {
  return panel(
    on,
    focus,
    "embed",
    "Similarity (mock embedder)",
    `<div class="form"><input id="sim-a" value="Tom went fishing at the river"><input id="sim-b" value="fishing by the river this morning">${button("similar", "Compare")}</div>
     ${ui.similarity === null ? "" : `<p>Similarity: <b>${ui.similarity.toFixed(2)}</b> (1 = same direction, 0 = unrelated)</p>`}`,
  );
}

function mindPanel(on: On, focus: On): string {
  const buttons = [
    on.has("think")
      ? button(
          "think",
          on.has("mindloop") ? "Everyone due thinks (one mind-loop round)" : "Everyone due thinks",
        )
      : "",
    on.has("fallback") ? button("broken", "Think with a broken model") : "",
    on.has("referee") ? button("odd", "Try an odd idea (referee)") : "",
  ].join("");
  return panel(
    on,
    focus,
    "think",
    "Minds",
    `<div class="buttons">${buttons}</div><p class="muted">Decisions are scripted, taken in turn from a short list. The plans are real: refused steps show ✗ in the log.</p>`,
    ["fallback", "mindloop", "referee", "mapping"],
  );
}

function memoryPanel(lab: Lab, on: On, focus: On): string {
  if (!on.has("memories") || lab.selected === PLAYER) return "";
  const mems = memoriesOf(lab.world, lab.selected)
    .slice(-10)
    .reverse()
    .map(
      (m) =>
        `<li><span class="imp">${m.importance}</span> ${esc(m.text)} <span class="muted">${esc(m.kind)}</span></li>`,
    )
    .join("");
  const night = on.has("reflect") ? button("night", "Night: skip to 23:00 and reflect") : "";
  return panel(
    on,
    focus,
    "memories",
    `${cast.profiles[lab.selected]?.name ?? ""}'s memories (newest first)`,
    `${night}<ul class="mems">${mems || "<li class=muted>None yet.</li>"}</ul>`,
    ["recall", "reflect"],
  );
}

function relationsPanel(lab: Lab, on: On, focus: On): string {
  const everyone: ActorId[] = [...VILLAGERS, PLAYER];
  const label = (a: ActorId) => (a === PLAYER ? "You" : (cast.profiles[a]?.name ?? a));
  const head = `<tr><th>feels about →</th>${everyone.map((a) => `<th>${esc(label(a))}</th>`).join("")}</tr>`;
  const rows = VILLAGERS.map(
    (v) =>
      `<tr><th>${esc(label(v))}</th>${everyone
        .map((a) => {
          if (a === v) return "<td>—</td>";
          const r = relationshipOf(lab.world, v, a);
          return `<td>trust ${r.trust}<br>affection ${r.affection}</td>`;
        })
        .join("")}</tr>`,
  ).join("");
  return panel(
    on,
    focus,
    "relations",
    "Relationships",
    `<table class="small">${head}${rows}</table>`,
  );
}

function knowledgePanel(lab: Lab, on: On, focus: On): string {
  if (!on.has("facts")) return "";
  const world = lab.world;
  const everyone: ActorId[] = [...VILLAGERS, PLAYER];
  const label = (a: ActorId) => (a === PLAYER ? "You" : (cast.profiles[a]?.name ?? a));
  const facts = Object.values(world.facts)
    .filter((f) => f !== undefined)
    .map(
      (f) =>
        `<tr><td>${f.truth ? "" : '<span class="bad">false: </span>'}${esc(f.statement)}</td>${everyone
          .map((a) => `<td class="c">${world.knowledge[a]?.[f.id] ? "✓" : ""}</td>`)
          .join("")}</tr>`,
    )
    .join("");
  const table = `<table class="small"><tr><th>fact</th>${everyone.map((a) => `<th>${esc(label(a))}</th>`).join("")}</tr>${facts}</table>`;
  let claims = "";
  if (on.has("claims")) {
    const rumours = world.rumors
      .map(
        (r) =>
          `<li>≈ “${esc(r.statement)}” heard by ${esc(r.heardBy.map(label).join(", ") || "nobody")}</li>`,
      )
      .join("");
    const lies = world.lies
      .map(
        (l) =>
          `<li>✗ ${esc(label(l.speaker))} lied to ${esc(label(l.listener))}${l.discovered ? " (found out)" : ""}</li>`,
      )
      .join("");
    claims = `<div class="buttons">
        ${button("gather", "Gather everyone at the well (dev shortcut)", "loc:well")}
        ${button("claim", "Elda guesses about a lantern", "elda-guess")}
        ${button("claim", "Tom says what he saw", "tom-saw")}
        ${button("claim", "Mara denies the relic", "mara-lie")}
      </div>
      <div class="cols"><div><b>Rumours</b><ul>${rumours || "<li class=muted>none</li>"}</ul></div><div><b>Lies</b><ul>${lies || "<li class=muted>none</li>"}</ul></div></div>
      <div class="muted">Claims checked: ${Object.entries(world.claimCounts)
        .map(([k, v]) => `${k} ${v}`)
        .join(" · ")}</div>`;
  }
  return panel(on, focus, "facts", "Knowledge: who knows which fact", table + claims, ["claims"]);
}

function conversationPanel(lab: Lab, on: On, focus: On): string {
  if (!on.has("talk")) return "";
  const names = namesOf(lab);
  const active = activeConversations(lab.world)
    .map((c) => {
      const who = c.participants
        .map((p) => (p === PLAYER ? "You" : (names.actors[p] ?? p)))
        .join(" and ");
      const lines = c.turns
        .map(
          (t) =>
            `<div><b>${esc(t.speaker === PLAYER ? "You" : (names.actors[t.speaker] ?? ""))}:</b> ${esc(t.text)}</div>`,
        )
        .join("");
      return `<div class="conv"><div class="muted">${esc(who)}, ${c.lineCount} line(s)</div>${lines}</div>`;
    })
    .join("");
  const buttons = `<div class="buttons">
      ${button("gather", "Gather everyone at the well (dev shortcut)", "loc:well")}
      ${button("talk", "Mara talks to Tom", "npc:mara>npc:tom")}
      ${on.has("turns") ? button("turn", "Next turn (one game minute)") : ""}
    </div>`;
  return panel(
    on,
    focus,
    "talk",
    "Conversations",
    `${buttons}${active || '<p class="muted">No conversation going on.</p>'}`,
    ["turns"],
  );
}

function playerPanel(lab: Lab, on: On, focus: On): string {
  if (!on.has("player")) return "";
  const world = lab.world;
  const names = namesOf(lab);
  const here = VILLAGERS.filter((v) => world.npcs[v]?.location === world.player.location).map(
    (v) => [v, cast.profiles[v]?.name ?? v] as [string, string],
  );
  const journal = on.has("journal")
    ? `<div class="cols"><div><b>Clues</b><ul>${world.journal.clues.map((c) => `<li>✓ ${esc(world.facts[c.factId]?.statement ?? c.factId)}</li>`).join("") || "<li class=muted>none</li>"}</ul></div>
       <div><b>Rumours heard</b><ul>${world.journal.rumors.map((r) => `<li>≈ ${esc(world.rumors.find((x) => x.id === r.rumorId)?.statement ?? "")}</li>`).join("") || "<li class=muted>none</li>"}</ul></div></div>`
    : "";
  const body = `
    <div>You are at <b>${esc(names.locations[world.player.location] ?? "")}</b>. Select <b>You</b> above to walk or take things.</div>
    <div class="buttons">${button("gather", "Gather everyone at the river (dev shortcut)", "loc:river")}</div>
    <div class="form">
      <label>Talk to <select id="talk-to">${here.length ? optionList(here) : "<option value=''>(nobody here)</option>"}</select></label>${button("ptalk", "Talk")}
      <input id="talk-text" value="Could I borrow your rod?" size="34">${button("psay", "Say it")}
    </div>${journal}`;
  return panel(on, focus, "player", "You, the player", body, ["journal"]);
}

function mysteryPanel(lab: Lab, on: On, focus: On): string {
  const world = lab.world;
  const mystery = world.mystery;
  if (!on.has("mystery") || mystery === null) return "";
  const progress = mysteryProgress(world);
  const required = mystery.solution.requiredFactIds
    .map(
      (id) =>
        `<li>${knows(world, PLAYER, id) ? "✓" : "·"} ${esc(world.facts[id]?.statement ?? id)}</li>`,
    )
    .join("");
  const culprit = cast.profiles[mystery.solution.culprit]?.name ?? "";
  let body = `<p><b>${esc(mystery.title)}.</b> ${esc(mystery.premise)}</p>
    <p class="muted">The truth (only code knows it): ${esc(culprit)} did it. Mara's prompt says she may deny it, and that the guilt weighs on her.</p>
    <div>You hold <b>${progress.known} of ${progress.total}</b> facts the solution needs:</div><ul class="checks">${required}</ul>`;
  if (on.has("director")) {
    const timeline = mystery.timeline
      .map(
        (t) =>
          `<li>${mystery.timelineDone.includes(t.id) ? "✓" : "·"} day ${t.at.day}, ${formatTime(t.at).replace(/Day \d+, /, "")}: ${esc(t.speaker ? `${t.speaker}: "${t.text}"` : t.text)}</li>`,
      )
      .join("");
    const nudges = mystery.nudgeLog
      .map(
        (n) =>
          `<li>day ${n.day}: ${esc(n.nudge.kind)} for “${esc(world.facts[n.nudge.factId]?.statement ?? "")}”</li>`,
      )
      .join("");
    const days = mystery.progress.map((p) => `day ${p.day}: ${p.known}/${p.total}`).join(" · ");
    body += `<div class="buttons">${button("skip3", "Skip to day 3, 10:10 (the agent arrives)")}${button("wait2", "Let 2 days pass with no progress")}</div>
      <div class="cols"><div><b>Timeline</b><ul class="checks">${timeline}</ul></div><div><b>Director's nudges</b><ul>${nudges || "<li class=muted>none yet</li>"}</ul></div></div>
      <div class="muted">Progress by day: ${esc(days || "nothing recorded yet")}. Stuck = no change for 2 days, after day 2.</div>`;
  }
  if (on.has("accuse")) {
    if (world.outcome === null) {
      const who = VILLAGERS.map((v) => [v, cast.profiles[v]?.name ?? v] as [string, string]);
      body += `<div class="form"><label>Accuse <select id="accuse-who">${optionList(who)}</select></label>${button("accuse", "Accuse")}${button("giveup", "Give up")}</div>
        <p class="muted">The right person with all ${progress.total} facts held is solved; the right person without them is only suspected; anyone else is wrong and ends the run.</p>`;
    } else {
      body += `<pre class="soft">${esc(endingSummary(world, namesOf(lab)))}</pre>`;
    }
  }
  return panel(on, focus, "mystery", "The mystery", body, ["director", "accuse"]);
}

function settingsPanel(on: On, focus: On): string {
  if (!on.has("settings")) return "";
  const preferences = defaultSettings();
  const rows = Object.entries(PERFORMANCE_PROFILES)
    .map(
      ([name, value]) =>
        `<tr><td>${esc(name)}</td><td>${value.memories}</td><td>${value.thinkGapMinutes} min</td><td>${value.conversationTurns}</td></tr>`,
    )
    .join("");
  const conflict = remapKey(DEFAULT_KEY_BINDINGS, "journal", "KeyW");
  const body = `<p>Preferences live outside the investigation. Default text scale: ${preferences.textScale * 100}%.</p><table><tr><th>Preset</th><th>Memories</th><th>Think gap</th><th>NPC lines</th></tr>${rows}</table><p>Try assigning Journal to W: ${esc(conflict.ok ? "accepted" : conflict.error)}</p><p><a href="/tools/live-demo/index.html?panel=none&relaxed" target="_blank" rel="noopener">Open the live 3D demo</a>, then choose Escape and Settings. The demo villagers use scripted decisions.</p>`;
  return panel(on, focus, "settings", "Preferences and controls", body);
}

function safetyPanel(on: On, focus: On): string {
  if (!on.has("safety")) return "";
  return panel(
    on,
    focus,
    "safety",
    "A line worth reviewing",
    `<p>Mara: “Let us speak of village matters.”</p><p>The flag beside each NPC line opens a category and optional note. It captures only that selected line locally.</p><p>Filters run before publication; the flag remains available when a check misses something. Nothing is uploaded.</p><p><a href="/tools/live-demo/index.html?panel=none&relaxed" target="_blank" rel="noopener">Try the report flag in the live village</a></p>`,
  );
}

/** The whole visual village for the features switched on so far, with the step's new ones outlined. */
export function renderStage(lab: Lab, on: On, focus: On, ui: StageUi): string {
  const right = [
    safetyPanel(on, focus),
    settingsPanel(on, focus),
    mysteryPanel(lab, on, focus),
    selectedPanel(lab, on, focus),
    placePanel(lab, on, focus, ui),
    actionPanel(lab, on, focus),
    playerPanel(lab, on, focus),
    mindPanel(on, focus),
    conversationPanel(lab, on, focus),
    knowledgePanel(lab, on, focus),
    memoryPanel(lab, on, focus),
    perceptionPanel(lab, on, focus),
    on.has("tick") ? duePanel(lab, on, focus) : "",
    on.has("relations") ? relationsPanel(lab, on, focus) : "",
    brainPanel(lab, on, focus, ui),
    queuePanel(on, focus, ui),
    embedPanel(on, focus, ui),
    on.has("events") ? eventsPanel(lab, on, focus) : "",
    on.has("world") ? worldPanel(lab, on, focus) : "",
  ];
  // The panels new in this step come first, so they are in view without scrolling.
  const isNew = (html: string) => html.startsWith('<section class="panel new"');
  const panels = [...right.filter(isNew), ...right.filter((html) => html && !isNew(html))].join("");
  const map = on.has("map")
    ? mapSvg(lab, on, focus, ui)
    : `<div class="map-wrap empty">${on.has("clock") ? "No places yet: the map arrives with the next guide." : "Nothing to show yet: the village is built up guide by guide."}</div>`;
  return `${topBar(lab, on)}<div class="note">${esc(lab.note)}</div><div class="stage">${map}<div class="panels">${panels}</div></div>`;
}
