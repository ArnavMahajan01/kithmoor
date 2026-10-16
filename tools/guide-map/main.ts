// Dev-only guide map (npm run guides). Served by the Vite dev server; never part of the production build.
// Shows context/guide-story.md as a timeline and any guide or context file beside its place in the story, and for
// each guide a visual village (stage.ts) running the real simulation with scripted answers (lab.ts). The parsing and
// rendering are pure (story.ts, markdown.ts, links.ts, stage.ts); this file only connects them to the page.
import storyText from "../../context/guide-story.md?raw";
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
        return null;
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
let tab: "visual" | "text" = "visual";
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

main.addEventListener("click", (event) => {
  const target = (event.target as Element).closest("[data-op], [data-tab]");
  if (!target) return;
  const tabName = target.getAttribute("data-tab");
  if (tabName === "visual" || tabName === "text") {
    tab = tabName;
    void route();
    return;
  }
  void runOp(target.getAttribute("data-op") ?? "", target.getAttribute("data-arg") ?? "");
});

async function showDoc(path: string, anchor: string): Promise<void> {
  const load = loaders[`/${path}`];
  if (!load) {
    main.innerHTML = `<p class="warn">No such file: <code>${escapeHtml(path)}</code></p>`;
    return;
  }
  const text = await load();
  const found = stepOf.get(path);
  const showVisual = found !== undefined && tab === "visual" && !anchor;
  visualStep = showVisual ? found.index : null;
  const tabs = found
    ? `<div class="tabs">
        <button data-tab="visual" class="${showVisual ? "on" : ""}">Visual: the village after this step</button>
        <button data-tab="text" class="${showVisual ? "" : "on"}">Guide text</button>
      </div>`
    : "";
  main.innerHTML = `
    <div class="crumbs">${escapeHtml(path)}</div>
    ${storyPanel(path)}
    ${tabs}
    ${showVisual ? `${sceneHeader(found.index)}<div id="stage"></div>` : `<div class="doc">${renderMarkdown(text, linksFrom(path))}</div>`}`;
  drawStage();
  scrollTo(anchor);
}

function scrollTo(anchor: string): void {
  const target = anchor ? document.getElementById(anchor) : null;
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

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
      return items
        ? `<h4><a href="#/::${slug(phase.folder)}">${escapeHtml(phase.folder)}</a></h4><ul>${items}</ul>`
        : "";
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
