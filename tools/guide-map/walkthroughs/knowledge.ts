// Walkthroughs for the 08-knowledge guides: facts, who knows what, secrets, seeing is knowing, and checking claims
// (valid, hallucinated, lie, mistaken, unverified). The stolen relic's facts; the claim model is the harness's offline
// brain, which matches a line to a fact by its wording.

import type { MockCallInfo } from "@brain/adapters/mock";
import { runClaimChecks } from "@minds/claims/extract";
import { claimCandidates, worthChecking } from "@minds/claims/candidates";
import { knownFactsBlock } from "@minds/prompts/blocks/known-facts";
import {
  LANTERN_AT_MIDNIGHT,
  MARA_TOOK_RELIC,
  RELIC_UNDER_WELL,
  TOM_TOOK_RELIC,
} from "@content/mysteries/stolen-relic";
import { locationId, npcId, objectId } from "@shared/ids";
import { performAction } from "@sim/actions/executor";
import { placeActor, withProperties } from "@sim/actions/test-support";
import { judgeClaim } from "@sim/knowledge/claims";
import { knownFact } from "@sim/knowledge/knowledge";
import { allFacts } from "@sim/knowledge/registry";
import { recordObservations } from "@sim/memory/observe";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { added, cast, lines, namesOf, recordingBrain, relicVillage, show, told } from "./kit";
import type { Walkthroughs } from "./types";
import { mockReply } from "../../sim-cli/mock-brain";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const SQUARE = locationId("loc:square");
const WELL = locationId("loc:well");
const RELIC = objectId("obj:relic");

/** Mara, Tom and Elda in the square, in the mystery village. */
const inTheSquare = (): WorldState =>
  placeActor(placeActor(placeActor(relicVillage(), MARA, SQUARE), TOM, SQUARE), ELDA, SQUARE);

/** A claim checker that reads the world like the harness's offline brain. */
function checker(world: () => WorldState) {
  return recordingBrain((call: MockCallInfo) => mockReply({ seed: 1, cast, world }, call));
}

/** Someone says a line, then the background claim check runs on it. */
async function sayAndCheck(world: WorldState, who: typeof MARA, text: string) {
  const said = performAction(world, who, { type: "say", text }).world;
  const { brain, asked } = checker(() => said);
  const checked = await runClaimChecks(said, brain, { cast });
  return { world: checked, asked, events: added(world, checked) };
}

const knows = (world: WorldState, who: typeof MARA, fact: typeof MARA_TOOK_RELIC) => {
  const k = knownFact(world, who, fact);
  return k ? `yes (from ${k.source}${k.believed ? "" : ", not believed"})` : "no";
};

export const KNOWLEDGE: Walkthroughs = {
  "08-knowledge/00-overview.md": {
    intro:
      "Three lines in the square: one true thing Tom saw, one rumour Elda makes up, and Mara's lie. Code judges each.",
    async run() {
      const start = inTheSquare();
      const a = await sayAndCheck(
        start,
        TOM,
        "Someone carried a lantern near the old well at midnight.",
      );
      const b = await sayAndCheck(tick(a.world, 1), ELDA, "Tom took the relic.");
      const c = await sayAndCheck(tick(b.world, 1), MARA, "Mara never touched the relic.");
      const checks = (events: typeof a.events) =>
        told(
          c.world,
          events.filter((e) => e.type === "said" || e.type === "claim_checked"),
        );
      return [
        {
          title: "The truth is facts, in code",
          text: "The mystery seed adds facts (true and false) and says who knows what. No model decides what is true.",
          code: [
            "src/sim/mystery/apply.ts#applyMysterySeed",
            "src/sim/knowledge/registry.ts#addFact",
          ],
          show: `${allFacts(start).length} facts · Tom knows the lantern: ${knows(start, TOM, LANTERN_AT_MIDNIGHT)} · Elda: ${knows(start, ELDA, LANTERN_AT_MIDNIGHT)}`,
        },
        {
          title: "Tom says what he saw: valid",
          world: a.world,
          text: "A claim model matches the line to a fact; Tom holds it, so it's valid and the listeners learn it.",
          code: [
            "src/minds/claims/extract.ts#runClaimChecks",
            "src/sim/knowledge/claims.ts#judgeClaim",
            "src/sim/knowledge/transfer.ts#transferFact",
          ],
          show: lines(
            checks(a.events),
            `Elda knows it now: ${knows(a.world, ELDA, LANTERN_AT_MIDNIGHT)}`,
          ),
        },
        {
          title: "Elda guesses: a rumour, never a clue",
          world: b.world,
          text: "\"Tom took the relic\" is a false fact Elda doesn't hold: it's recorded as a rumour, and nobody learns it as knowledge.",
          code: ["src/sim/knowledge/rumors.ts#spreadRumor"],
          show: lines(
            checks(b.events),
            `rumours: ${b.world.rumors.map((r) => `"${r.statement}" (${r.category})`).join(", ")}`,
            `Mara knows "Tom took it": ${knows(b.world, MARA, TOM_TOOK_RELIC)}`,
          ),
        },
        {
          title: "Mara denies: a lie",
          world: c.world,
          text: "She holds the truth (she took it) and says the opposite: a lie, recorded against each listener until the truth comes out.",
          code: ["src/sim/knowledge/lies.ts#recordLie"],
          show: lines(checks(c.events), `lies recorded: ${c.world.lies.length}`),
        },
      ];
    },
    questions: [
      {
        q: "Elda says something she doesn't know. Can the player use it as a clue?",
        options: ["Yes", "No: it becomes a rumour, never knowledge", "Only if two people say it"],
        answer: 1,
        why: "Invariant 5: unheld claims become rumours, never clues.",
      },
      {
        q: "Who decides whether Mara's line is a lie?",
        options: ["The claim model", "Code: she holds the fact her line contradicts", "The player"],
        answer: 1,
        why: "The model only says which fact a line claims; code judges it against what the speaker holds.",
      },
    ],
  },

  "08-knowledge/01-facts-and-knowledge.md": {
    intro:
      "The stolen relic's facts, who holds them and how, Mara's secrets, and Elda learning by seeing.",
    run() {
      const world = relicVillage();
      const shown = withProperties(placeActor(placeActor(world, MARA, WELL), ELDA, WELL), RELIC, {
        hidden: false,
      });
      const took = performAction(shown, MARA, { type: "pick_up", objectId: RELIC }).world;
      const seen = recordObservations(tick(took, 1), namesOf(took));
      const fact = world.facts[MARA_TOOK_RELIC];
      return [
        {
          title: "A fact",
          text: "A statement, what it's about, whether it's true, how important, whether it's a clue, and which events would show it.",
          code: ["src/sim/knowledge/facts.ts#matchesPattern"],
          show: show(fact),
        },
        {
          title: "Who knows what",
          text: "The knowledge map says, for each actor, which facts they hold, when they learned them, from whom, and whether they believe it.",
          code: [
            "src/sim/knowledge/knowledge.ts#learn",
            "src/sim/knowledge/knowledge.ts#knownFact",
          ],
          show: show(world.knowledge[TOM]),
        },
        {
          title: "Secrets",
          text: "Some facts a villager hides: `guarded` (won't volunteer it), `will_lie` (will deny it), `shame` (embarrassed).",
          code: [
            "src/sim/knowledge/secrets.ts#addSecret",
            "src/sim/knowledge/secrets.ts#secrecyOf",
          ],
          show: show({ mara: world.secrets[MARA], tom: world.secrets[TOM] }),
        },
        {
          title: "Seeing is knowing",
          world: seen,
          text: "Mara picks up the relic at the well with Elda watching: that event is one the facts name, so Elda learns them (source: witnessed).",
          code: [
            "src/sim/knowledge/witness.ts#learnWitnessedFacts",
            "src/sim/memory/observe.ts#recordObservations",
          ],
          show: lines(
            `Elda knows Mara took it: ${knows(seen, ELDA, MARA_TOOK_RELIC)}`,
            `Elda knows it was under the well: ${knows(seen, ELDA, RELIC_UNDER_WELL)}`,
          ),
        },
        {
          title: "In the prompt",
          text: "Mara's prompt lists what she knows, with her secrets marked, and the grounding rule: only state what you know.",
          code: ["src/minds/prompts/blocks/known-facts.ts#knownFactsBlock"],
          show: knownFactsBlock(world, MARA),
        },
      ];
    },
    questions: [
      {
        q: "How does Elda learn that Mara took the relic, without anyone telling her?",
        options: [
          "The model guesses",
          "She sees the event the fact names (Mara picking it up)",
          "The director tells her",
        ],
        answer: 1,
        why: "Facts list `witnessedBy` patterns; anyone who sees a matching event learns the fact.",
      },
      {
        q: "What does `will_lie` mean on a secret?",
        options: ["They'll volunteer it", "They'll deny it if asked", "They've forgotten it"],
        answer: 1,
        why: "The prompt tells them they may deny it; saying the false opposite is then judged a lie.",
      },
    ],
  },

  "08-knowledge/02-checking-claims.md": {
    intro:
      "One line of speech through the claim check: worth checking? which facts to offer? the call, the judging, and what follows.",
    async run() {
      const world = inTheSquare();
      const names = namesOf(world);
      const line = "Someone carried a lantern near the old well at midnight.";
      const candidates = claimCandidates(world, line, SQUARE, names);
      const checked = await sayAndCheck(world, TOM, line);
      const call = checked.asked[0];
      return [
        {
          title: "Worth checking?",
          text: "A cheap keyword check first: does the line name anything a fact is about? Small talk costs no model call.",
          code: [
            "src/minds/claims/candidates.ts#worthChecking",
            "src/minds/claims/candidates.ts#mentionedSubjects",
          ],
          show: lines(
            `"Lovely weather." → ${worthChecking(world, "Lovely weather.", names)}`,
            `"${line}" → ${worthChecking(world, line, names)}`,
          ),
        },
        {
          title: "Which facts to offer",
          text: "Only facts about the things the line names are offered, so the model can only pick from those ids.",
          code: [
            "src/minds/claims/candidates.ts#claimCandidates",
            "src/minds/claims/schema.ts#claimSchemaFor",
          ],
          show: candidates.map((f) => `${f.id}: ${f.statement}`).join("\n"),
        },
        {
          title: "The call",
          text: "The claims prompt (background priority) asks which offered facts the line states.",
          code: [
            "src/minds/claims/extract.ts#extractClaims",
            "src/minds/prompts/claims.ts#buildClaimsPrompt",
          ],
          show: lines((call?.user ?? "").slice(0, 600), "→", call?.result ?? ""),
        },
        {
          title: "Judging, by code",
          text: "The same fact, said by different people: Tom holds it (valid); Elda doesn't (hallucinated, a true thing she can't know); a false fact contradicting what Mara holds is a lie.",
          code: ["src/sim/knowledge/claims.ts#judgeClaim"],
          show: lines(
            `Tom says the lantern:  ${judgeClaim(world, TOM, LANTERN_AT_MIDNIGHT)}`,
            `Elda says the lantern: ${judgeClaim(world, ELDA, LANTERN_AT_MIDNIGHT)}`,
            `Mara says "Tom took it": ${judgeClaim(world, MARA, TOM_TOOK_RELIC)}`,
            `no fact matched:       ${judgeClaim(world, ELDA, null)}`,
          ),
        },
        {
          title: "What follows",
          world: checked.world,
          text: "Valid: listeners learn it. Hallucinated, mistaken, unverified: a rumour. Lie: recorded until the truth comes out, then trust drops.",
          code: [
            "src/sim/knowledge/claims.ts#applyClaims",
            "src/sim/knowledge/transfer.ts#transferFact",
            "src/sim/knowledge/lies.ts#discoverLies",
          ],
          show: told(checked.world, checked.events),
        },
        {
          title: "What the harness found on a real model",
          text: 'On `qwen2.5:1.5b` the claim model matched harmless lines (even questions) to Mara\'s secret. Because she holds it, code judged it valid and the listeners learned it, so the secret "leaked" with no confession. The claim-support checker now rejects questions and incomplete things-only claims, while a separate speech guard deflects early will_lie assertions. The new quality batch awaits the external GPU.',
        },
      ];
    },
    questions: [
      {
        q: "Elda states a true fact she doesn't hold. What is it judged?",
        options: ["Valid", "Hallucinated (it becomes a rumour)", "A lie"],
        answer: 1,
        why: "Hallucinated: true, but the speaker can't know it, so nobody learns it as knowledge.",
      },
      {
        q: 'Why does "Lovely weather." cost no model call?',
        options: [
          "It's too short",
          "It names nothing any fact is about, so the prefilter skips it",
          "Weather is never checked",
        ],
        answer: 1,
        why: "The keyword prefilter only sends lines that mention a fact's subject.",
      },
      {
        q: "What did the first real-model run show about the checker?",
        options: [
          "It was perfect",
          "It matched harmless lines to a secret, and code accepted them because the speaker held the fact",
          "It never ran",
        ],
        answer: 1,
        why: "The guard only catches claims from people who don't hold the fact; that gap is an open question.",
      },
    ],
  },
};
