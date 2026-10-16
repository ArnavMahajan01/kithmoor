// Dev-only guide map (npm run guides). Served by the Vite dev server; never part of the production build.
// Shows context/guide-story.md as a timeline and any guide or context file beside its place in the story, and for
// each guide four tabs: a visual village (stage.ts) running the real simulation with scripted answers (lab.ts), the
// guide text, the code graph of the files it explains (guide-graph.ts, graph-view.ts, built from the code by
// code-graph.ts), and a walkthrough with questions (walk-view.ts, walkthroughs/). The parsing and rendering are pure;
// this file only connects them to the page.
import storyText from "../../context/guide-story.md?raw";
import codeGraph from "virtual:code-graph";
import { ActionSchema } from "@sim/actions/types";
import { npcId, type LocationId, type NpcId } from "@shared/ids";
import type { ActorId } from "@sim/actors";
import {
  act,
  advance,
  askWithRetry,
  createLab,
  gather,
  nextTurn,
  night,
  playerCommand,
  playerLine,
  queueOrder,
  sayAndCheck,
  select,
  similarity,
  startTalk,
  thinkAll,
  thinkBroken,
  thinkOdd,
  skipTo,
  waitTwoDays,
  accuseVillager,
  giveUp,
  type Lab,
} from "./lab";
import { featuresUpTo, SCENES, type Feature } from "./scenes";
import { focusFiles, guideGraph } from "./guide-graph";
import { samples } from "./samples";
import { renderTypesTab } from "./types-view";
import { EMPTY_GRAPH_UI, editorHref, renderGraphTab, type GraphUi } from "./graph-view";
import { EMPTY_WALK_UI, renderWalkTab, type WalkUi } from "./walk-view";
import { renderAnimTab } from "./anim-view";
import { buildNames } from "@sim/perception-text";
import { STARTER_NPCS } from "@content/npcs";
import { WALKTHROUGHS } from "./walkthroughs";
import type { WalkStep } from "./walkthroughs/types";
import { EMPTY_UI, renderStage, type StageUi } from "./stage";
import { docHash, parseHash, resolveLink } from "./links";
import { escapeHtml, renderInline, renderMarkdown, slug, type LinkResolver } from "./markdown";
import { allSteps, parseStory, storyGaps, usedBy, type StoryPhase, type StoryStep } from "./story";

// Every markdown file the page can open, loaded only when opened. Keys are "/guides/…" and "/context/…".
const loaders = import.meta.glob(["/guides/**/*.md", "/context/**/*.md"], {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;
const DOCS = Object.keys(loaders)
  .map((key) => key.slice(1))
  .sort();

const story = parseStory(storyText);
const steps = allSteps(story);
const stepOf = new Map(steps.map((s, i) => [`guides/${s.path}`, { step: s, index: i }]));
const phaseOf = new Map(story.phases.flatMap((p) => p.steps.map((s) => [s.path, p] as const)));
const gaps = storyGaps(
  story,
  DOCS.filter((d) => d.startsWith("guides/")).map((d) => d.slice("guides/".length)),
);

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`guide map page is missing #${id}`);
  return found as T;
}
const nav = element("nav");
const main = element("main");
const filter = element<HTMLInputElement>("filter");

/** Links in a document at `from`: other documents open in the page, anchors scroll, source files show as names. */
function linksFrom(from: string): LinkResolver {
  return (href) => {
    const link = resolveLink(from, href);
    switch (link.kind) {
      case "doc":
        return loaders[`/${link.path}`] ? { href: docHash(link.path, link.anchor) } : null;
      case "anchor":
        return { href: docHash(from, link.anchor) };
      case "external":
        return { href: link.href, external: true };
      case "file":
        // Source files open in the editor; folders and other files just show their name.
        return /\.[a-z]+$/i.test(link.path)
          ? { href: editorHref(codeGraph.root, link.path), external: true }
          : null;
    }
  };
}

const storyLinks = linksFrom("context/guide-story.md");
const guideLink = (path: string, label: string) =>
  `<a href="${docHash(`guides/${path}`)}">${escapeHtml(label)}</a>`;
const titleOf = (path: string) => stepOf.get(`guides/${path}`)?.step.title ?? path;

function stepFields(step: StoryStep): string {
  const after = usedBy(story, step.path);
  const chips = (paths: readonly string[]) =>
    paths.length === 0
      ? '<span class="muted">nothing earlier</span>'
      : paths.map((p) => `<span class="chip">${guideLink(p, titleOf(p))}</span>`).join(" ");
  return `
    <dl class="fields">
      <dt>Adds</dt><dd>${renderInline(step.adds, storyLinks)}</dd>
      <dt>Builds on</dt><dd>${chips(step.buildsOn)}</dd>
      <dt>Changes</dt><dd>${renderInline(step.changes, storyLinks)}</dd>
      <dt>Leads to</dt><dd>${renderInline(step.leadsTo, storyLinks)}</dd>
      <dt>Used by</dt><dd>${after.length ? chips(after.map((s) => s.path)) : '<span class="muted">no later guide lists it yet</span>'}</dd>
    </dl>`;
}

function stepCard(step: StoryStep, number: number): string {
  return `
    <article class="step" id="${slug(step.path)}">
      <div class="dot">${number}</div>
      <div class="body">
        <h3>${guideLink(step.path, step.title)} <span class="path">${escapeHtml(step.path)}</span></h3>
        ${stepFields(step)}
      </div>
    </article>`;
}

function phaseBlock(phase: StoryPhase): string {
  return `
    <section class="phase" id="${slug(phase.folder)}">
      <h2>${escapeHtml(phase.folder)}: ${escapeHtml(phase.title)}</h2>
      ${renderMarkdown(phase.summary, storyLinks)}
      <div class="timeline">${phase.steps.map((s) => stepCard(s, steps.indexOf(s) + 1)).join("")}</div>
    </section>`;
}

function gapsBanner(): string {
  if (gaps.missing.length === 0 && gaps.unknown.length === 0) return "";
  const list = (items: readonly string[]) =>
    items.map((i) => `<code>${escapeHtml(i)}</code>`).join(", ");
  return `<div class="warn">The story is out of date.
    ${gaps.missing.length ? `Guides with no entry: ${list(gaps.missing)}.` : ""}
    ${gaps.unknown.length ? `Entries for files that don't exist: ${list(gaps.unknown)}.` : ""}
    Update <code>context/guide-story.md</code>.</div>`;
}

function showStory(anchor: string): void {
  visualStep = null;
  main.innerHTML = `
    ${gapsBanner()}
    <p class="tip">Open any guide on the left: its <b>Visual</b> tab shows the village as it was after that step, running the real code.</p>
    <div class="intro">${renderMarkdown(story.intro, storyLinks)}</div>
    ${story.phases.map(phaseBlock).join("")}`;
  scrollTo(anchor);
}

function storyPanel(path: string): string {
  const found = stepOf.get(path);
  if (!found) return "";
  const { step, index } = found;
  const phase = phaseOf.get(step.path);
  const prev = steps[index - 1];
  const next = steps[index + 1];
  return `
    <aside class="story-card">
      <div class="where">
        <a href="#/::${slug(phase?.folder ?? "")}">${escapeHtml(phase?.folder ?? "")}</a>
        · step ${index + 1} of ${steps.length} in the story
      </div>
      ${stepFields(step)}
      <div class="prevnext">
        ${prev ? `<a href="${docHash(`guides/${prev.path}`)}">← ${escapeHtml(prev.title)}</a>` : "<span></span>"}
        ${next ? `<a href="${docHash(`guides/${next.path}`)}">${escapeHtml(next.title)} →</a>` : "<span></span>"}
      </div>
    </aside>`;
}

// --- the visual village ------------------------------------------------------------------------------------------

/** The village shared by every guide's Visual tab; it keeps going as you move between guides until Reset. */
let lab: Lab = createLab();
let ui: StageUi = EMPTY_UI;
type Tab = "visual" | "text" | "graph" | "types" | "walk" | "anim";
/** The tab guides open on; `?tab=graph` (or text, walk) in the address picks another. */
let tab: Tab =
  (["visual", "text", "graph", "types", "walk", "anim"] as const).find(
    (t) => t === new URLSearchParams(window.location.search).get("tab"),
  ) ?? "visual";
let graphUi: GraphUi = EMPTY_GRAPH_UI;
let walkUi: WalkUi = EMPTY_WALK_UI;
/** Each guide's walkthrough once it has run, by guide path. */
const walkRuns = new Map<string, readonly WalkStep[] | Error>();
let player: ReturnType<typeof setInterval> | null = null;
/** The guide document showing, with its text. */
let shown: { path: string; text: string } | null = null;
/** The story step whose Visual tab is showing, or null. */
let visualStep: number | null = null;

const STEP_PATHS = steps.map((s) => s.path);

/** What the step switches on; an overview outlines everything its phase adds. */
function focusOf(index: number): Set<Feature> {
  const step = steps[index];
  if (!step) return new Set();
  const own = SCENES[step.path]?.unlocks ?? [];
  if (own.length || !step.path.endsWith("00-overview.md")) return new Set(own);
  const phase = phaseOf.get(step.path);
  return new Set(phase?.steps.flatMap((s) => SCENES[s.path]?.unlocks ?? []) ?? []);
}

function sceneHeader(index: number): string {
  const step = steps[index];
  const scene = step ? SCENES[step.path] : undefined;
  if (!scene) return "";
  const list = (items: readonly string[]) =>
    `<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
  return `<div class="scene">
      <div class="helped"><h5>What this step improved</h5>${list(scene.helped)}</div>
      <div class="notyet"><h5>Not yet, or limits</h5>${list(scene.notYet)}</div>
      <div class="try"><h5>Try this</h5>${list(scene.tryThis)}</div>
    </div>
    <p class="muted small">The village below has only what exists up to this guide. Parts outlined in blue are new in this step.
      It runs the real simulation; the model's answers are scripted.</p>`;
}

function drawStage(): void {
  const host = document.getElementById("stage");
  if (!host || visualStep === null) return;
  // An overview unlocks nothing itself; show what its phase will add, so the outlines have something to outline.
  const on = featuresUpTo(STEP_PATHS, visualStep);
  const focus = focusOf(visualStep);
  if (steps[visualStep]?.path.endsWith("00-overview.md")) for (const f of focus) on.add(f);
  // Redrawing replaces the form fields, so keep what was chosen in them.
  const kept = new Map<string, string>();
  for (const field of host.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    "input[id], select[id]",
  )) {
    kept.set(field.id, field.value);
  }
  host.innerHTML = renderStage(lab, on, focus, ui);
  for (const [id, saved] of kept) {
    const field = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
    if (
      field &&
      (!(field instanceof HTMLSelectElement) || [...field.options].some((o) => o.value === saved))
    ) {
      field.value = saved;
    }
  }
}

const value = (id: string) =>
  (document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null)?.value ?? "";

/** The action described by the Do something form, checked by the sim's own schema. */
function formAction(): unknown {
  const type = value("act-type");
  const to = value("act-to");
  const objectId = value("act-object");
  switch (type) {
    case "move_to":
      return { type, to: value("act-place") };
    case "pick_up":
      return { type, objectId };
    case "drop":
      return to.startsWith("obj:") ? { type, objectId, into: to } : { type, objectId };
    case "give":
      return { type, objectId, to };
    case "say":
      return to && !to.startsWith("obj:")
        ? { type, text: value("act-text"), to }
        : { type, text: value("act-text") };
    case "wait":
      return { type, minutes: Number(value("act-minutes")), activity: "waiting" };
    case "use":
      return to ? { type, objectId, targetId: to } : { type, objectId };
    default:
      return { type };
  }
}

const LINES: Record<string, [string, string]> = {
  "elda-guess": [
    "npc:elda",
    "Someone was out by the well with a lantern last night, I'd bet on it.",
  ],
  "tom-saw": ["npc:tom", "I saw a lantern by the old well at midnight, but not who carried it."],
  "mara-lie": ["npc:mara", "The relic? I never touched it."],
};

async function runOp(op: string, arg: string): Promise<void> {
  switch (op) {
    case "reset":
      lab = createLab();
      ui = EMPTY_UI;
      break;
    case "advance":
      lab = advance(lab, Number(arg));
      break;
    case "select":
      lab = select(lab, arg as ActorId);
      break;
    case "place":
      ui = {
        ...ui,
        routeFrom: ui.place && ui.place !== arg ? ui.place : null,
        place: arg as LocationId,
      };
      break;
    case "act": {
      const parsed = ActionSchema.safeParse(formAction());
      lab = parsed.success
        ? act(lab, lab.selected, parsed.data)
        : { ...lab, note: "✗ That action needs other fields (pick a thing, a person or a place)." };
      break;
    }
    case "retry":
      lab = await askWithRetry(lab);
      break;
    case "queue":
      ui = { ...ui, queue: await queueOrder() };
      break;
    case "similar":
      ui = { ...ui, similarity: await similarity(value("sim-a"), value("sim-b")) };
      break;
    case "think":
      lab = await thinkAll(lab);
      break;
    case "broken":
      lab = await thinkBroken(lab);
      break;
    case "odd":
      lab = await thinkOdd(lab);
      break;
    case "night":
      lab = await night(lab);
      break;
    case "gather":
      lab = gather(lab, arg as LocationId);
      break;
    case "claim": {
      const line = LINES[arg];
      if (line) lab = await sayAndCheck(lab, npcId(line[0]), line[1]);
      break;
    }
    case "talk": {
      const [from = "", to = ""] = arg.split(">");
      lab = startTalk(lab, npcId(from), npcId(to));
      break;
    }
    case "turn":
      lab = await nextTurn(lab);
      break;
    case "ptalk": {
      const to = value("talk-to");
      lab = to
        ? playerCommand(lab, { type: "talk", to: to as NpcId })
        : { ...lab, note: "Nobody is here to talk to." };
      break;
    }
    case "psay":
      lab = await playerLine(lab, value("talk-text"));
      break;
    case "skip3":
      lab = skipTo(lab, 3, 10 * 60 + 10);
      break;
    case "wait2":
      lab = waitTwoDays(lab);
      break;
    case "accuse":
      lab = accuseVillager(lab, npcId(value("accuse-who") || arg));
      break;
    case "giveup":
      lab = giveUp(lab);
      break;
    case "call":
      ui = { ...ui, openCall: ui.openCall === Number(arg) ? null : Number(arg) };
      break;
  }
  drawStage();
}

const TABS: readonly Tab[] = ["visual", "text", "graph", "types", "walk", "anim"];

/** The example values for the Types tab, once built (they take a second: two village days). */
let examples: Record<string, unknown> | null = null;

function stopPlaying(): void {
  if (player !== null) clearInterval(player);
  player = null;
  walkUi = { ...walkUi, playing: false };
}

/** Clicks in the code graph and walkthrough tabs. Returns true if the click was one of theirs. */
function graphOrWalkClick(target: Element): boolean {
  const attr = (name: string) => target.getAttribute(name);
  const node = attr("data-gnode");
  if (node !== null) {
    graphUi = node.startsWith("dir:")
      ? { ...graphUi, folder: node.slice(4), file: null }
      : { ...graphUi, file: graphUi.file === node ? null : node };
  } else if (attr("data-gfile") !== null) {
    const file = attr("data-gfile") ?? "";
    graphUi = { ...graphUi, file: file || null };
  } else if (attr("data-gfolder") !== null) {
    graphUi = { ...graphUi, folder: attr("data-gfolder") || null, file: null };
  } else if (attr("data-gclose") !== null) {
    graphUi = { ...graphUi, file: null };
  } else if (attr("data-gzoom") !== null) {
    const how = attr("data-gzoom");
    const zoom = how === "+" ? graphUi.zoom * 1.2 : how === "-" ? graphUi.zoom / 1.2 : 1;
    graphUi = { ...graphUi, zoom: Math.min(2.5, Math.max(0.3, zoom)) };
  } else if (attr("data-gfn") !== null) {
    const name = (attr("data-gfn") ?? "").split("#")[1] ?? "";
    document.getElementById(`fn-${name}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    return true;
  } else if (attr("data-walkfn") !== null) {
    const [file = ""] = (attr("data-walkfn") ?? "").split("#");
    stopPlaying();
    tab = "graph";
    graphUi = { ...EMPTY_GRAPH_UI, file };
  } else if (attr("data-walk") !== null) {
    const how = attr("data-walk") ?? "";
    const count = currentSteps()?.length ?? 1;
    if (how === "play") {
      if (walkUi.playing) stopPlaying();
      else {
        walkUi = { ...walkUi, playing: true, step: walkUi.step >= count - 1 ? 0 : walkUi.step };
        player = setInterval(() => {
          const total = currentSteps()?.length ?? 1;
          if (walkUi.step >= total - 1) stopPlaying();
          else walkUi = { ...walkUi, step: walkUi.step + 1 };
          renderTabBody();
        }, 4500);
      }
    } else {
      stopPlaying();
      const next =
        how === "prev" ? walkUi.step - 1 : how === "next" ? walkUi.step + 1 : Number(how);
      walkUi = { ...walkUi, step: Math.min(count - 1, Math.max(0, next)) };
    }
  } else if (attr("data-quiz") !== null) {
    const how = attr("data-quiz") ?? "";
    if (how === "reset") walkUi = { ...walkUi, answers: {} };
    else {
      const [q = 0, o = 0] = how.split(":").map(Number);
      walkUi = { ...walkUi, answers: { ...walkUi.answers, [q]: o } };
    }
  } else return false;
  renderTabBody();
  return true;
}

main.addEventListener("click", (event) => {
  const target = (event.target as Element).closest(
    "[data-op], [data-tab], [data-gnode], [data-gfile], [data-gfolder], [data-gclose], [data-gzoom], [data-gfn], [data-walkfn], [data-walk], [data-quiz]",
  );
  if (!target) return;
  const tabName = target.getAttribute("data-tab") as Tab | null;
  if (tabName && TABS.includes(tabName)) {
    stopPlaying();
    tab = tabName;
    void route();
    return;
  }
  if (graphOrWalkClick(target)) return;
  void runOp(target.getAttribute("data-op") ?? "", target.getAttribute("data-arg") ?? "");
});

// Hovering a box in a graph lights up its arrows and fades the rest.
main.addEventListener("mouseover", (event) => {
  const node = (event.target as Element).closest("[data-gnode], [data-gfn]");
  const svg = node?.closest("svg");
  for (const old of main.querySelectorAll("svg.focusing")) old.classList.remove("focusing");
  for (const old of main.querySelectorAll(".edge.near, .gnode.near")) old.classList.remove("near");
  if (!node || !svg) return;
  const id = node.getAttribute("data-gnode") ?? node.getAttribute("data-gfn") ?? "";
  svg.classList.add("focusing");
  node.classList.add("near");
  for (const edge of svg.querySelectorAll(".edge")) {
    const from = edge.getAttribute("data-from");
    const to = edge.getAttribute("data-to");
    if (from !== id && to !== id) continue;
    edge.classList.add("near");
    const other = from === id ? to : from;
    for (const n of svg.querySelectorAll(".gnode"))
      if (n.getAttribute("data-gnode") === other || n.getAttribute("data-gfn") === other)
        n.classList.add("near");
  }
});

function currentSteps(): readonly WalkStep[] | null {
  const run = shown ? walkRuns.get(shown.path) : undefined;
  return run instanceof Error || run === undefined ? null : run;
}

/** Redraws the body of the Code graph or Walkthrough tab, keeping the page where it is. */
function renderTabBody(): void {
  const host = document.getElementById("tab-body");
  if (!host || !shown) return;
  const guide = shown.path.slice("guides/".length);
  if (tab === "graph") {
    const gg = guideGraph(shown.text, shown.path, codeGraph, graphUi.folder);
    host.innerHTML = renderGraphTab(gg, codeGraph, graphUi);
  } else if (tab === "types") {
    host.innerHTML = renderTypesTab(
      focusFiles(shown.text, shown.path, codeGraph),
      codeGraph,
      examples,
    );
    if (examples === null)
      void samples().then((built) => {
        examples = built;
        renderTabBody();
      });
  } else if (tab === "anim") {
    const walk = WALKTHROUGHS[guide];
    const run = walkRuns.get(shown.path);
    if (!walk) host.innerHTML = '<p class="muted">No animation for this guide yet.</p>';
    else if (run === undefined) host.innerHTML = '<p class="muted">Running the example…</p>';
    else if (run instanceof Error)
      host.innerHTML = `<p class="warn">The example failed to run: ${escapeHtml(run.message)}</p>`;
    else
      host.innerHTML = renderAnimTab(walk.intro, run, walkUi, (w) => buildNames(w, STARTER_NPCS));
  } else if (tab === "walk") {
    const walk = WALKTHROUGHS[guide];
    const run = walkRuns.get(shown.path);
    if (!walk) host.innerHTML = '<p class="muted">No walkthrough for this guide yet.</p>';
    else if (run === undefined) host.innerHTML = '<p class="muted">Running the example…</p>';
    else if (run instanceof Error)
      host.innerHTML = `<p class="warn">The example failed to run: ${escapeHtml(run.message)}</p>`;
    else {
      host.innerHTML = renderWalkTab(walk.intro, run, walk.questions, walkUi, codeGraph);
      // Keep the glowing function in view inside its scrolling box.
      const lit = host.querySelector(".walk-chain .gnode.lit");
      const box = lit?.closest(".graph-scroll");
      if (lit && box) {
        const top =
          lit.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
        box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: "smooth" });
      }
    }
  }
}

async function runWalkthrough(path: string): Promise<void> {
  const walk = WALKTHROUGHS[path.slice("guides/".length)];
  if (!walk || walkRuns.has(path)) return;
  try {
    walkRuns.set(path, await walk.run());
  } catch (error) {
    walkRuns.set(path, error instanceof Error ? error : new Error(String(error)));
  }
  renderTabBody();
}

async function showDoc(path: string, anchor: string): Promise<void> {
  const load = loaders[`/${path}`];
  if (!load) {
    main.innerHTML = `<p class="warn">No such file: <code>${escapeHtml(path)}</code></p>`;
    return;
  }
  const text = await load();
  const found = stepOf.get(path);
  if (shown?.path !== path) {
    // `?file=src/sim/clock.ts` in the address opens that file in the code graph on the first guide shown.
    const file = shown === null ? new URLSearchParams(window.location.search).get("file") : null;
    graphUi = { ...EMPTY_GRAPH_UI, file };
    // `?step=3` opens the walkthrough and the animation on that step (counting from 1).
    const step =
      shown === null ? Number(new URLSearchParams(window.location.search).get("step") ?? 1) : 1;
    walkUi = { ...EMPTY_WALK_UI, step: Number.isInteger(step) && step > 1 ? step - 1 : 0 };
    stopPlaying();
  }
  shown = found ? { path, text } : null;
  // A link to a heading always opens the text.
  const current: Tab = !found || anchor ? "text" : tab;
  const showVisual = found !== undefined && current === "visual";
  visualStep = showVisual ? found.index : null;
  const button = (name: Tab, label: string) =>
    `<button data-tab="${name}" class="${current === name ? "on" : ""}">${label}</button>`;
  const tabs = found
    ? `<div class="tabs">
        ${button("visual", "Visual: the village after this step")}
        ${button("text", "Guide text")}
        ${button("graph", "Code graph")}
        ${button("types", "Types &amp; examples")}
        ${button("anim", "Animated")}
        ${button("walk", "Walkthrough &amp; quiz")}
      </div>`
    : "";
  const body =
    current === "visual" && found
      ? `${sceneHeader(found.index)}<div id="stage"></div>`
      : current === "text"
        ? `<div class="doc">${renderMarkdown(text, linksFrom(path))}</div>`
        : `<div id="tab-body"></div>`;
  main.innerHTML = `
    <div class="crumbs">${escapeHtml(path)}</div>
    ${storyPanel(path)}
    ${tabs}
    ${body}`;
  drawStage();
  renderTabBody();
  if (current === "walk" || current === "anim") void runWalkthrough(path);
  scrollTo(anchor);
}

function scrollTo(anchor: string): void {
  const target = anchor ? document.getElementById(anchor) : null;
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

// Which phases are folded in the left-hand list, kept between visits (this browser only).
const FOLDED_KEY = "guide-map-folded-phases";
const collapsedPhases = new Set<string>(
  (() => {
    try {
      return JSON.parse(localStorage.getItem(FOLDED_KEY) ?? "[]") as string[];
    } catch {
      return [];
    }
  })(),
);
function saveFolded(): void {
  try {
    localStorage.setItem(FOLDED_KEY, JSON.stringify([...collapsedPhases]));
  } catch {
    // Private windows may refuse storage; folding still works for this visit.
  }
}
// A phase opened or closed by hand is remembered. (`toggle` doesn't bubble, so listen while it travels down.)
nav.addEventListener(
  "toggle",
  (event) => {
    const box = event.target as HTMLElement;
    const phase = box.getAttribute("data-phase");
    if (phase === null || !(box instanceof HTMLDetailsElement)) return;
    if (box.open) collapsedPhases.delete(phase);
    else collapsedPhases.add(phase);
    saveFolded();
  },
  true,
);
nav.addEventListener("click", (event) => {
  const how = (event.target as Element).closest("[data-fold]")?.getAttribute("data-fold");
  if (!how) return;
  for (const box of nav.querySelectorAll<HTMLDetailsElement>("details.phase-nav")) {
    const phase = box.getAttribute("data-phase") ?? "";
    // Keep the phase you're reading open when folding everything.
    const reading = box.querySelector("a.here") !== null;
    box.open = how === "none" || reading;
    if (box.open) collapsedPhases.delete(phase);
    else collapsedPhases.add(phase);
  }
  saveFolded();
});

/** The left-hand list: the story's guides by phase, then every other markdown file by folder. */
function renderNav(current: string | null): void {
  const words = filter.value.trim().toLowerCase();
  const shown = (text: string) => words === "" || text.toLowerCase().includes(words);
  const item = (path: string, label: string) =>
    shown(`${label} ${path}`)
      ? `<li><a class="${path === current ? "here" : ""}" href="${docHash(path)}">${escapeHtml(label)}</a></li>`
      : "";

  const phases = story.phases
    .map((phase) => {
      const items = phase.steps.map((s) => item(`guides/${s.path}`, s.title)).join("");
      if (!items) return "";
      // Folded if you folded it, unless you're reading one of its guides or filtering.
      const reading = current !== null && current.startsWith(`guides/${phase.folder}/`);
      const open = words !== "" || reading || !collapsedPhases.has(phase.folder);
      return `<details class="phase-nav" data-phase="${escapeHtml(phase.folder)}"${open ? " open" : ""}>
          <summary>${escapeHtml(phase.folder)} <span class="count">${phase.steps.length}</span></summary>
          <ul>${items}</ul>
        </details>`;
    })
    .join("");

  const others = new Map<string, string[]>();
  for (const doc of DOCS) {
    if (doc.startsWith("guides/") && stepOf.has(doc) && doc !== "guides/README.md") continue;
    const folder = doc.split("/").slice(0, -1).join("/");
    others.set(folder, [...(others.get(folder) ?? []), doc]);
  }
  const folders = [...others.entries()]
    .map(([folder, docs]) => {
      const items = docs.map((d) => item(d, d.split("/").at(-1) ?? d)).join("");
      if (!items) return "";
      const open =
        words !== "" || (current !== null && current.startsWith(`${folder}/`)) ? " open" : "";
      return `<details${open}><summary>${escapeHtml(folder)} (${docs.length})</summary><ul>${items}</ul></details>`;
    })
    .join("");

  nav.innerHTML = `
    <a class="home ${current === null ? "here" : ""}" href="#/">The story</a>
    <div class="fold-all"><button data-fold="all">Collapse all</button><button data-fold="none">Expand all</button></div>
    ${phases}
    <h4 class="others">All markdown files</h4>
    ${folders}`;
}

async function route(): Promise<void> {
  const hash = window.location.hash;
  const home = /^#\/(::(.*))?$/.exec(hash);
  if (hash === "" || home) {
    renderNav(null);
    showStory(home?.[2] ?? "");
    return;
  }
  const { path, anchor } = parseHash(hash);
  renderNav(path);
  if (path) await showDoc(path, anchor);
}

filter.addEventListener("input", () => renderNav(parseHash(window.location.hash).path));
window.addEventListener("hashchange", () => void route());
void route();
