// Walkthroughs for the 12-sim-harness guides and the dev tools: a real harness run with the offline villagers, its
// transcript, day summary and report; the scripted player; replays, batches and the gate; then the viewer, the demo
// and the guide map itself.

import storyText from "../../../context/guide-story.md?raw";
import fixtureText from "../../fixtures/player-ask-everyone.json?raw";
import { createMemoryCallLog, type CallLogEntry } from "@brain/call-log";
import { npcId } from "@shared/ids";
import { stableJson } from "@sim/hash";
import { buildNames } from "@sim/perception-text";
import { STARTER_NPCS } from "@content/npcs";
import { brainBuilder } from "../../sim-cli/brains";
import { parseLine } from "../../sim-cli/interactive";
import { formatAt, parsePlayerScript, scheduleScript } from "../../sim-cli/player-script";
import { runSim, startingWorld, type RunConfig } from "../../sim-cli/runner";
import { batchTable, compareLines, gateLines, rowOf } from "../../sim-cli/table";
import { daySummaryLines, type TranscriptLine } from "../../sim-cli/transcript";
import { runDemo } from "../../demo/demo";
import { applyAction, createViewerState } from "../../viewer/state";
import { buildSummaryView } from "../../viewer/view";
import { createLab, thinkAll } from "../lab";
import { SCENES } from "../scenes";
import { allSteps, parseStory, usedBy } from "../story";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

const ENV = { OLLAMA_URL: "http://localhost:11434" };
const fixture = () => {
  const parsed = parsePlayerScript(fixtureText);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.value;
};
const config = (overrides: Partial<RunConfig> = {}): RunConfig => ({
  cast: "starter",
  runId: "walkthrough",
  seed: 1,
  days: 1,
  mystery: "stolen-relic",
  brain: "mock",
  playerScript: null,
  commands: [],
  ...overrides,
});
const mock = (seed: number) =>
  brainBuilder({ provider: "mock", runId: "walkthrough", seed, env: ENV });

/** One harness day with the offline villagers, keeping every line it printed. */
async function oneDay() {
  const printed: TranscriptLine[] = [];
  const result = await runSim(config(), mock(1), { onLines: (l) => printed.push(...l) });
  return { ...result, printed };
}

export const HARNESS: Walkthroughs = {
  "12-sim-harness/00-overview.md": {
    intro:
      "One day of the whole village with the offline villagers, as `npm run sim -- --brain mock` runs it.",
    async run() {
      const { report, printed, world } = await oneDay();
      return [
        {
          title: "The village and the mystery",
          text: "`runSim` builds the starter village and applies the stolen relic, then runs to midnight at the end of the last day.",
          code: ["tools/sim-cli/runner.ts#runSim", "src/bridge/starting-world.ts#startingWorld"],
          show: show({
            seed: report.seed,
            days: report.days,
            mystery: report.mystery,
            brain: report.brain,
          }),
        },
        {
          title: "Each stop runs everything",
          text: "Every 10 minutes: the tick, the player's commands, every villager due thinks, conversations take a turn, and the background work (claims, reflections, importance) runs.",
          code: [
            "src/sim/scheduler.ts#tick",
            "src/minds/mind-loop.ts#runMindStep",
            "src/minds/conversation/turns.ts#runConversationStep",
            "src/minds/reflection/reflect.ts#runBackgroundWork",
          ],
          show: printed
            .filter((l) => l.kind !== "summary")
            .slice(0, 14)
            .map((l) => l.text)
            .join("\n"),
        },
        {
          title: "A summary at midnight",
          text: "Calls, latency, fallbacks, facts learned, rumours, lies, mystery progress, director nudges: all counted, never guessed.",
          code: [
            "tools/sim-cli/report.ts#summarizeDay",
            "tools/sim-cli/transcript.ts#daySummaryLines",
          ],
          show: printed
            .filter((l) => l.kind === "summary")
            .map((l) => l.text)
            .join("\n"),
        },
        {
          title: "A report and a fingerprint",
          world: world,
          text: "The report is checked against a schema and ends with `hashWorld` of the final world, which a replay must match.",
          code: ["tools/sim-cli/report.ts#totalsOf", "src/sim/hash.ts#hashWorld"],
          show: show({
            status: report.status,
            finalTime: report.finalTime,
            calls: report.totals.calls,
            fallbacks: report.totals.fallbacks,
            finalHash: report.finalHash,
          }),
        },
      ];
    },
    questions: [
      {
        q: "What is the harness for?",
        options: [
          "Playing the game with graphics",
          "Running the village for days and measuring what happens",
          "Training the model",
        ],
        answer: 1,
        why: "It's how the project decides whether the villagers are good enough to build the game on.",
      },
      {
        q: "What must a replay of a run reproduce?",
        options: ["The same wall-clock time", "The same final world hash", "The same file names"],
        answer: 1,
        why: "Same seed + same replies = same world, checked with `hashWorld`.",
      },
    ],
  },

  "12-sim-harness/01-running-and-reading.md": {
    intro:
      "Reading a run: the transcript by minute, the colours, the day summary's numbers, and the report.",
    async run() {
      const { report, printed } = await oneDay();
      const kinds = new Map<string, number>();
      for (const l of printed) kinds.set(l.kind, (kinds.get(l.kind) ?? 0) + 1);
      const day = report.daySummaries[0];
      return [
        {
          title: "The offline villagers",
          text: "With `--brain mock`, a stand-in answers every call from what each villager really holds, seeded from the run seed: instant and repeatable, but it says nothing about model quality.",
          code: [
            "tools/sim-cli/brains.ts#brainBuilder",
            "tools/sim-cli/mock-brain.ts#createHarnessMockBrain",
            "tools/sim-cli/mock-brain.ts#mockReply",
          ],
          show: `calls by purpose: ${show(report.totals.callsByPurpose)}`,
        },
        {
          title: "The transcript",
          text: "Events as sentences under a heading for each minute; thoughts violet, speech white, the system teal, refusals red.",
          code: [
            "tools/sim-cli/transcript.ts#transcriptLines",
            "tools/sim-cli/transcript.ts#paint",
            "src/sim/event-text.ts#describeEvent",
          ],
          show: lines(...[...kinds.entries()].map(([k, n]) => `${k}: ${n} lines`)),
        },
        {
          title: "The day summary's numbers",
          text: "Each comes from calls or events: fallbacks are failed `think_finished`, claims are `claim_checked`, facts learned are new knowledge not from the seed.",
          code: ["tools/sim-cli/report.ts#summarizeDay"],
          show: day
            ? daySummaryLines(day)
                .map((l) => l.text)
                .join("\n")
            : "",
        },
        {
          title: "The report",
          text: "Leak day, solved day, hallucination rate and caught rate on top of the totals, written as `report.json` in the run folder.",
          code: ["tools/sim-cli/report.ts#firstLeak", "tools/sim-cli/report.ts#hallucinationRates"],
          show: show({
            secretFirstLeakedDay: report.secretFirstLeakedDay,
            secretLeakedBy: report.secretLeakedBy,
            hallucinationRate: report.hallucinationRate,
            hallucinationsCaughtRate: report.hallucinationsCaughtRate,
            stalledDays: report.totals.stalledDays,
          }),
        },
      ];
    },
    questions: [
      {
        q: "Does a run with `--brain mock` tell you how good the villagers are?",
        options: [
          "Yes",
          "No: it checks the loop and the numbers; quality needs a real model",
          "Only for conversations",
        ],
        answer: 1,
        why: "The offline villagers are a stand-in; real behaviour needs the dev model.",
      },
      {
        q: "How is a day's fallback count worked out?",
        options: [
          "Estimated from latency",
          "Counted from `think_finished` events with `ok: false`",
          "Reported by the model",
        ],
        answer: 1,
        why: "Every number is counted from the run's own calls and events.",
      },
    ],
  },

  "12-sim-harness/02-the-player.md": {
    intro:
      "The scripted player that asks everyone about the relic, and what typed commands turn into.",
    async run() {
      const script = fixture();
      const start = startingWorld(1, "stolen-relic", "starter");
      const due = scheduleScript(script, start.time, { day: 2, minute: 0 });
      const {
        report,
        applied,
        world: played,
      } = await runSim(
        config({ days: 6, playerScript: "ask-everyone", commands: script }),
        mock(1),
      );
      const names = buildNames(start, STARTER_NPCS);
      return [
        {
          title: "A script is timed commands",
          text: '`at` is "Day N HH:MM" or "Daily HH:MM"; `cmd` is any player command, or `visit` (walk to wherever a villager is).',
          code: ["tools/sim-cli/player-script.ts#parsePlayerScript"],
          show: show(script.slice(0, 4)),
        },
        {
          title: "Scheduled over the run",
          text: '"Daily" entries repeat each day; the loop stops at each command\'s minute.',
          code: [
            "tools/sim-cli/player-script.ts#scheduleScript",
            "tools/sim-cli/player-script.ts#formatAt",
          ],
          show: `${due.length} commands on day 1, from ${due[0] ? formatAt(due[0].time) : "?"} to ${due.at(-1) ? formatAt(due.at(-1)!.time) : "?"}`,
        },
        {
          title: "Carried out like a person would",
          world: played,
          text: "Through `applyPlayerCommand`; a `say` in a conversation gets a reply at player priority. Refusals are recorded, not skipped.",
          code: [
            "tools/sim-cli/runner.ts#applyCommand",
            "src/sim/player/commands.ts#applyPlayerCommand",
            "src/minds/conversation/player.ts#replyToPlayer",
          ],
          show: `${applied.length} commands carried out · outcome ${report.outcome ?? "open"}${report.solvedByScriptDay ? ` on day ${report.solvedByScriptDay}` : ""}`,
        },
        {
          title: "Typing instead",
          text: "`--interactive` pauses on each hour; `parseLine` turns what you type into the same commands.",
          code: ["tools/sim-cli/interactive.ts#parseLine"],
          show: ["go riv", "talk to tom", "say Did you see anything?", "accuse mara", "wait 90"]
            .map((t) => `${t.padEnd(26)} → ${JSON.stringify(parseLine(t, start, names))}`)
            .join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "Tom has wandered off when the script says `talk tom`. What happens?",
        options: [
          "The script waits for him",
          "The talk is refused, as it would be for a person, and the script carries on",
          "The run stops",
        ],
        answer: 1,
        why: "Scripts have no branching; every command runs at its time.",
      },
      {
        q: "Why does the ask-everyone script accuse Mara every evening?",
        options: [
          "To annoy her",
          "Without branching, that's how it solves as soon as it can: suspected until the facts are held, then solved",
          "It's a bug",
        ],
        answer: 1,
        why: "`suspected` ends nothing, so the first evening the evidence is complete, the verdict is `solved`.",
      },
    ],
  },

  "12-sim-harness/03-replay-batch-compare.md": {
    intro:
      "A run replayed from its own calls to the same hash, two seeds as a batch with the gate, and a comparison.",
    async run() {
      const log = createMemoryCallLog(100_000);
      const first = await runSim(
        config({ days: 2, seed: 2, playerScript: "ask-everyone", commands: fixture() }),
        mock(2),
        {},
        log,
      );
      const entries: CallLogEntry[] = [...log.entries()];
      const replay = await runSim(
        config({
          days: 2,
          seed: 2,
          brain: "replay",
          playerScript: "ask-everyone",
          commands: first.applied,
        }),
        brainBuilder({
          provider: "replay",
          runId: "replay",
          seed: 2,
          env: ENV,
          replayEntries: entries,
        }),
      );
      const other = await runSim(
        config({ days: 2, seed: 3, playerScript: "ask-everyone", commands: fixture() }),
        mock(3),
      );
      const rows = [rowOf(first.report), rowOf(other.report)];
      return [
        {
          title: "A fingerprint of the world",
          text: "`stableJson` writes the world with sorted keys; `hashWorld` hashes it. Equal worlds always hash the same.",
          code: ["src/sim/hash.ts#stableJson", "src/sim/hash.ts#hashWorld"],
          show: lines(stableJson({ b: 2, a: 1 }), `final world: ${first.report.finalHash}`),
        },
        {
          title: "Replayed from its own calls",
          text: "The replay brain answers each call with the logged reply, in order, and the player's commands run at the same minutes.",
          code: [
            "src/brain/adapters/replay.ts#createReplayBrain",
            "tools/sim-cli/runner.ts#runSim",
          ],
          show: `${entries.length} calls replayed → ${replay.report.finalHash} (${replay.report.finalHash === first.report.finalHash ? "matches" : "MISMATCH"})`,
        },
        {
          title: "A batch, and the gate",
          text: "One row per seed, the means, then the phase 0 gate lines. (Two short offline runs here; the real gate is 10 seeds × 30 days on the dev model.)",
          code: [
            "tools/sim-cli/table.ts#rowOf",
            "tools/sim-cli/table.ts#batchTable",
            "tools/sim-cli/table.ts#gateLines",
          ],
          show: lines(...batchTable(rows), "", ...gateLines(rows, 2)),
        },
        {
          title: "Compare",
          text: "Means for A and B, the change, and ▲ better / ▼ worse: how a prompt change is measured.",
          code: ["tools/sim-cli/table.ts#compareLines"],
          show: compareLines([rows[0]!], [rows[1]!]).join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "A replay ends with a different hash. What does that mean?",
        options: [
          "Nothing important",
          "The sim or the minds did something different with the same answers: find out why",
          "The model was slow",
        ],
        answer: 1,
        why: "Determinism broke somewhere; older runs can't be trusted until it's explained.",
      },
      {
        q: "Why compare batches rather than single runs on a real model?",
        options: [
          "Batches are faster",
          "One seed is noise; means over several seeds say more",
          "Single runs can't be compared",
        ],
        answer: 1,
        why: "Model behaviour varies run to run; say how many seeds a result rests on.",
      },
    ],
  },

  "dev-tools/viewer.md": {
    intro:
      "The dev viewer's state, driven the way its buttons drive it: select a villager, look, walk, step time.",
    run() {
      let state = createViewerState(42);
      state = applyAction(state, { type: "select", npc: npcId("npc:tom") });
      state = applyAction(state, { type: "look" });
      const looked = state.lastLook;
      state = applyAction(state, { type: "walk", to: "loc:well" as never, queue: false });
      const walked = state.notice;
      const walkedWorld = state.world;
      state = applyAction(state, { type: "step", minutes: 10 });
      const summary = buildSummaryView(state.world, buildNames(state.world, STARTER_NPCS));
      return [
        {
          title: "One state, one function per button",
          text: "The viewer keeps a world, the selected villager and the last message; each button is an action applied to that state.",
          code: ["tools/viewer/state.ts#createViewerState", "tools/viewer/state.ts#applyAction"],
          show: show({ seed: state.seed, selected: state.selected }),
        },
        {
          title: "Look",
          text: "What the selected villager perceives, rendered as their prompt would show it.",
          code: ["tools/viewer/dev-actions.ts#look", "src/sim/perception-text.ts#renderPerception"],
          show: looked ?? "",
        },
        {
          title: "Walk, through the real action",
          world: walkedWorld,
          text: "Buttons call the same actions villagers use, through `performAction`.",
          code: ["src/sim/actions/executor.ts#performAction"],
          show: walked ?? "",
        },
        {
          title: "Step time and read the summary",
          world: state.world,
          text: "Stepping calls the real `tick`; the summary shows the time, who is due, recent events and any invariant problems.",
          code: ["src/sim/scheduler.ts#tick", "tools/viewer/view.ts#buildSummaryView"],
          show: show({
            time: summary.time,
            due: summary.due.map((d) => d.name),
            events: summary.events.slice(0, 4),
            violations: summary.violations,
          }),
        },
      ];
    },
    questions: [
      {
        q: "Do the viewer's buttons have their own rules?",
        options: [
          "Yes, simplified ones",
          "No: they call the real sim functions",
          "Only for walking",
        ],
        answer: 1,
        why: "It's a thin page over the real code (except the dev-only teleport).",
      },
      {
        q: "Is the viewer part of the game?",
        options: [
          "Yes",
          "No: a temporary dev tool the real game screen replaces",
          "Only in debug builds of the game",
        ],
        answer: 1,
        why: "It lives in tools/ and never ships.",
      },
    ],
  },

  "dev-tools/demo.md": {
    intro:
      "The demo: one scripted walk through the world model's parts, printed as text by `npm run demo`.",
    run() {
      const out = runDemo(42);
      const sections = out.filter((l) => l.startsWith("=== "));
      const at = (title: string) => {
        const i = out.findIndex((l) => l.includes(title));
        return out.slice(i, i + 8).join("\n");
      };
      return [
        {
          title: "Pure: the same seed, the same lines",
          text: "`runDemo(seed)` returns lines of text; nothing is random outside the seed.",
          code: ["tools/demo/demo.ts#runDemo"],
          show: `${out.length} lines, identical on a second run: ${JSON.stringify(runDemo(42)) === JSON.stringify(out)}`,
        },
        {
          title: "Its sections",
          text: "Each section shows one part of the world model with the real functions.",
          show: sections.join("\n"),
        },
        {
          title: "Shortest route",
          text: "One section, as printed.",
          code: ["src/sim/pathing.ts#findRoute"],
          show: at("Shortest route"),
        },
        {
          title: "Replaced for long runs",
          text: "For running the village over days, the harness (`npm run sim`) took over; the demo stays as a short tour.",
          code: ["tools/sim-cli/runner.ts#runSim"],
        },
      ];
    },
    questions: [
      {
        q: "Run `npm run demo` twice with the same seed. Is the output the same?",
        options: ["Yes, line for line", "No, it's random", "Only the first section"],
        answer: 0,
        why: "It's deterministic: the sim never uses unseeded randomness.",
      },
      {
        q: "What runs the village over many days?",
        options: ["The demo", "The harness, `npm run sim`", "The viewer"],
        answer: 1,
        why: "The demo is a short scripted tour; the harness is for long runs.",
      },
    ],
  },

  "dev-tools/guide-map.md": {
    intro:
      "This page itself: the story read from guide-story.md, the code graph built from the code, and the visual village on the real sim.",
    async run() {
      const story = parseStory(storyText);
      const steps = allSteps(story);
      const clock = "02-world-model/02-clock.md";
      const lab = await thinkAll(createLab());
      return [
        {
          title: "The story",
          text: "`parseStory` reads guide-story.md into phases and steps, each with what it adds, builds on, changes and leads to; `usedBy` works out the reverse links.",
          code: [
            "tools/guide-map/story.ts#parseStory",
            "tools/guide-map/story.ts#allSteps",
            "tools/guide-map/story.ts#usedBy",
          ],
          show: lines(
            `${story.phases.length} phases, ${steps.length} guides`,
            `the clock is used by: ${usedBy(story, clock)
              .map((s) => s.title)
              .join(", ")}`,
          ),
        },
        {
          title: "The code graph",
          text: "The dev server parses every source file with the TypeScript parser: imports, functions, lines, who calls whom. Each guide shows its own files in the middle, users left, what they use right.",
          code: [
            "tools/guide-map/code-graph.ts#buildCodeGraph",
            "tools/guide-map/guide-graph.ts#guideGraph",
            "tools/guide-map/graph-view.ts#renderGraphTab",
          ],
        },
        {
          title: "The visual village",
          text: "Each guide switches on the parts of a basic village UI that existed after it, running the real sim and minds with scripted answers.",
          code: [
            "tools/guide-map/lab.ts#createLab",
            "tools/guide-map/lab.ts#thinkAll",
            "tools/guide-map/scenes.ts#featuresUpTo",
          ],
          show: lines(
            `the clock guide switches on: ${SCENES[clock]?.unlocks.join(", ")}`,
            `"Everyone due thinks" made ${lab.calls.length} brain calls`,
          ),
        },
        {
          title: "Walkthroughs and questions",
          text: "Every guide's walkthrough runs on the real code when its tab opens; a test runs all of them and checks every function they name still exists.",
          code: ["tools/guide-map/walk-view.ts#renderWalkTab"],
        },
      ];
    },
    questions: [
      {
        q: "Is the code graph drawn by hand?",
        options: [
          "Yes",
          "No: it's built from the source files each time the page loads",
          "Only for big guides",
        ],
        answer: 1,
        why: "So it can never go out of date.",
      },
      {
        q: "What stops a walkthrough going stale when the code changes?",
        options: [
          "Nothing",
          "A test runs every walkthrough and checks each function it names still exists",
          "The guide author rereads them",
        ],
        answer: 1,
        why: "`walkthroughs.test.ts` fails if a walkthrough breaks or names a function that's gone.",
      },
    ],
  },
};
