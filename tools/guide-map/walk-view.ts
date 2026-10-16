// Draws the "Walkthrough & quiz" tab: the current step of a guide's walkthrough beside a chain of the functions the
// walkthrough passes through (the current ones glowing, a dot travelling along the arrow from the step before), then
// the questions. Pure: the page keeps which step is showing and what was answered (main.ts).

import type { CodeGraph } from "./code-graph";
import { edgePath, chainLayout } from "./guide-graph";
import { drawLayout, editorHref } from "./graph-view";
import { escapeHtml, renderInline } from "./markdown";
import type { Question, WalkStep } from "./walkthroughs/types";

export interface WalkUi {
  readonly step: number;
  /** The option picked for each question, by question index. */
  readonly answers: Readonly<Record<number, number>>;
  readonly playing: boolean;
}

export const EMPTY_WALK_UI: WalkUi = { step: 0, answers: {}, playing: false };

const plain = (text: string) => renderInline(text, () => null);

/** Every function the walkthrough names, in the order first named. */
export function chainOf(steps: readonly WalkStep[]): string[] {
  const ids: string[] = [];
  for (const step of steps) for (const id of step.code ?? []) ids.push(id);
  return ids;
}

function chainPicture(steps: readonly WalkStep[], current: number, graph: CodeGraph): string {
  const ids = chainOf(steps);
  if (ids.length === 0) return "";
  const layout = chainLayout(ids, (id) => {
    const [path = "", name = ""] = id.split("#");
    return { label: name || path, sub: path.split("/").slice(-2).join("/") };
  });
  const lit = new Set(steps[current]?.code ?? []);
  const svg = drawLayout(layout, { lit, idAttr: "data-walkfn", zoom: 0.9 });
  // The dot: from the last function of the step before to the first of this one.
  const before = steps
    .slice(0, current)
    .flatMap((s) => s.code ?? [])
    .at(-1);
  const now = steps[current]?.code?.[0];
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const a = before ? byId.get(before) : undefined;
  const b = now ? byId.get(now) : undefined;
  const dot =
    a && b && a !== b
      ? `<circle r="7" class="token"><animateMotion dur="0.9s" fill="freeze" path="${edgePath(a, b)}"/></circle>`
      : "";
  const withDot = dot ? svg.replace("</svg>", `${dot}</svg>`) : svg;
  const links = [...lit]
    .map((id) => {
      const [path = "", name = ""] = id.split("#");
      const fn = graph.files[path]?.functions.find((f) => f.name === name);
      return `<a href="${editorHref(graph.root, path, fn?.line ?? 1)}">${escapeHtml(name)} ↗</a>`;
    })
    .join(" · ");
  return `<div class="walk-chain">
      <p class="graph-help">The functions this walkthrough passes through, top to bottom. The glowing one is doing the work now. Click one to see it in the code graph.</p>
      <div class="graph-scroll small">${withDot}</div>
      ${links ? `<p class="small">Open in VS Code: ${links}</p>` : ""}
    </div>`;
}

function questionBlock(questions: readonly Question[], answers: WalkUi["answers"]): string {
  const right = questions.filter((q, i) => answers[i] === q.answer).length;
  const asked = Object.keys(answers).length;
  return `<section class="quiz">
      <h3>Check yourself ${asked ? `<span class="muted small">${right} of ${questions.length} right</span>` : ""}</h3>
      ${questions
        .map((q, i) => {
          const picked = answers[i];
          const options = q.options
            .map((option, o) => {
              const state =
                picked === undefined
                  ? ""
                  : o === q.answer
                    ? " right"
                    : o === picked
                      ? " wrong"
                      : "";
              return `<button class="opt${state}" data-quiz="${i}:${o}"${picked !== undefined ? " disabled" : ""}>${plain(option)}</button>`;
            })
            .join("");
          const why =
            picked === undefined
              ? ""
              : `<p class="why ${picked === q.answer ? "right" : "wrong"}">${picked === q.answer ? "Right." : "Not quite."} ${plain(q.why)}</p>`;
          return `<div class="q"><p><b>${i + 1}.</b> ${plain(q.q)}</p><div class="opts">${options}</div>${why}</div>`;
        })
        .join("")}
      ${asked ? '<button data-quiz="reset">Try again</button>' : ""}
    </section>`;
}

/** The whole tab, once the walkthrough has run. */
export function renderWalkTab(
  intro: string,
  steps: readonly WalkStep[],
  questions: readonly Question[],
  ui: WalkUi,
  graph: CodeGraph,
): string {
  const step = steps[ui.step];
  if (!step) return '<p class="muted">This walkthrough has no steps.</p>';
  const dots = steps
    .map(
      (s, i) =>
        `<button class="sdot${i === ui.step ? " on" : i < ui.step ? " done" : ""}" data-walk="${i}" title="${escapeHtml(s.title)}">${i + 1}</button>`,
    )
    .join("");
  return `
    <p class="walk-intro">${plain(intro)}</p>
    <div class="walk-bar">
      <button data-walk="prev" ${ui.step === 0 ? "disabled" : ""}>← Back</button>
      <button data-walk="play">${ui.playing ? "❚❚ Pause" : "▶ Play"}</button>
      <button data-walk="next" ${ui.step === steps.length - 1 ? "disabled" : ""}>Next →</button>
      <span class="sdots">${dots}</span>
    </div>
    <div class="walk">
      <article class="walk-step" data-step="${ui.step}">
        <div class="snum">Step ${ui.step + 1} of ${steps.length}</div>
        <h3>${plain(step.title)}</h3>
        <p>${plain(step.text)}</p>
        ${step.show ? `<pre class="show"><code>${escapeHtml(step.show)}</code></pre>` : ""}
        <p class="muted small">Real output: this ran on the game's own code when the tab opened.</p>
      </article>
      ${chainPicture(steps, ui.step, graph)}
    </div>
    ${questionBlock(questions, ui.answers)}`;
}
