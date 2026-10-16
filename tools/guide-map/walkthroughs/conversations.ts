// Walkthroughs for the 09-npc-conversations and 10-player-in-sim guides: villagers talking in turns, one memory each,
// overhearing; then the player's commands, talking to a villager, the reply, and what the player learns. Turns and
// replies come from the harness's offline brain, which speaks from what each villager really holds.

import type { MockCallInfo } from "@brain/adapters/mock";
import { runClaimChecks } from "@minds/claims/extract";
import { replyToPlayer } from "@minds/conversation/player";
import { REPLY_PURPOSE, runConversationStep, TURN_PURPOSE } from "@minds/conversation/turns";
import { locationId, npcId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { performAction } from "@sim/actions/executor";
import { placeActor } from "@sim/actions/test-support";
import { formatTime } from "@sim/clock";
import { cooledDown } from "@sim/conversation/cooldown";
import { findEncounters } from "@sim/conversation/encounters";
import { activeConversationOf, endConversation } from "@sim/conversation/session";
import { knownFact } from "@sim/knowledge/knowledge";
import { recordObservations } from "@sim/memory/observe";
import { memoriesOf } from "@sim/memory/store";
import { applyPlayerCommand, playerSay } from "@sim/player/commands";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import {
  added,
  cast,
  lines,
  namesOf,
  recordingBrain,
  relicVillage,
  show,
  told,
  whoIn,
} from "./kit";
import type { Walkthroughs } from "./types";
import { mockReply } from "../../sim-cli/mock-brain";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const SQUARE = locationId("loc:square");

const offline = (world: () => WorldState) =>
  recordingBrain((call: MockCallInfo) => mockReply({ seed: 3, cast, world }, call));

/** Mara greets Tom in the square (Elda nearby); they talk until the conversation ends. */
async function maraAndTom() {
  const start = placeActor(
    placeActor(placeActor(relicVillage(), MARA, SQUARE), TOM, SQUARE),
    ELDA,
    SQUARE,
  );
  let world = performAction(start, MARA, { type: "say", text: "Morning, Tom.", to: TOM }).world;
  const opened = world;
  const id = activeConversationOf(world, TOM)?.id;
  const { brain, asked } = offline(() => world);
  for (let i = 0; i < 12 && id && world.conversations[id]?.status === "active"; i++) {
    world = await runConversationStep(tick(world, 1), brain, { cast });
  }
  world = recordObservations(world, namesOf(world));
  return { start, opened, world, id, asked };
}

export const CONVERSATIONS: Walkthroughs = {
  "09-npc-conversations/00-overview.md": {
    intro:
      "Mara says good morning to Tom: a conversation starts, they take turns, it ends, and each keeps one memory of it.",
    async run() {
      const { start, opened, world, id, asked } = await maraAndTom();
      const conversation = id ? world.conversations[id] : undefined;
      return [
        {
          title: "A line to someone free starts one",
          world: opened,
          text: "Mara says something *to* Tom, who is free: the say becomes the first line of a conversation.",
          code: [
            "src/sim/actions/say.ts#execSay",
            "src/sim/conversation/settle.ts#settleConversations",
            "src/sim/conversation/session.ts#startConversation",
          ],
          show: told(opened, added(start, opened)),
        },
        {
          title: "Turns, one model call each",
          text: "Every game minute, the next speaker is asked for one line (`turn@2`): what to say, whether to stop, and a private thought.",
          code: [
            "src/minds/conversation/turns.ts#runConversationStep",
            "src/minds/conversation/turns.ts#askTurn",
            "src/minds/conversation/turns.ts#nextSpeaker",
          ],
          show: asked
            .filter((a) => a.purpose === TURN_PURPOSE)
            .map((a) => `${whoIn(a.system)}: ${a.result.replace(/\s+/g, " ").slice(0, 140)}`)
            .join("\n"),
        },
        {
          title: "What was said, and checked",
          world: world,
          text: "Each line is an ordinary `said` event, so claims are checked and facts move as in the knowledge phase.",
          code: [
            "src/minds/conversation/turns.ts#applyLine",
            "src/minds/claims/extract.ts#runClaimChecks",
          ],
          show: told(
            world,
            added(opened, world).filter((e) => e.type === "said" || e.type === "claim_checked"),
          ),
        },
        {
          title: "It ends",
          text: "Someone chose to stop, or it hit the line limit, went quiet, or someone left.",
          code: ["src/sim/conversation/session.ts#endConversation"],
          show: show({
            status: conversation?.status,
            endReason: conversation?.endReason,
            lines: conversation?.lineCount,
          }),
        },
        {
          title: "One memory each",
          text: 'Mara and Tom each remember the whole conversation once; Elda, standing nearby, keeps one "Overheard…" memory.',
          code: [
            "src/sim/memory/conversations.ts#rememberConversation",
            "src/sim/memory/conversations.ts#rememberOverheard",
          ],
          show: [MARA, TOM, ELDA]
            .map(
              (v) =>
                `${v}: ${memoriesOf(world, v)
                  .filter((m) => m.conversationId === id)
                  .map((m) => m.text)
                  .join(" | ")}`,
            )
            .join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "During a conversation, do Mara and Tom run their plans?",
        options: [
          "Yes, as usual",
          "No: the conversation's turns speak for them until it ends",
          "Only Tom does",
        ],
        answer: 1,
        why: "Bodies stay still while people talk; neither thinks or runs a plan.",
      },
      {
        q: "How many memories does each participant keep of a conversation?",
        options: ["One per line", "One for the whole conversation", "None"],
        answer: 1,
        why: "Lines inside a conversation aren't remembered one by one; a single memory is made when it ends.",
      },
    ],
  },

  "09-npc-conversations/01-starting-and-ending.md": {
    intro:
      "Who could talk, how a conversation starts and ends, and the pause before the same two talk again.",
    async run() {
      const start = placeActor(placeActor(relicVillage(), MARA, SQUARE), TOM, SQUARE);
      const encounters = findEncounters(start);
      const { world, id } = await maraAndTom();
      const conversation = id ? world.conversations[id] : undefined;
      const again = performAction(world, MARA, {
        type: "say",
        text: "One more thing, Tom.",
        to: TOM,
      }).world;
      return [
        {
          title: "Who could talk",
          text: "`findEncounters` lists pairs of free villagers at the same place who haven't talked recently.",
          code: [
            "src/sim/conversation/encounters.ts#findEncounters",
            "src/sim/conversation/free.ts#isFreeToTalk",
            "src/sim/conversation/cooldown.ts#cooledDown",
          ],
          show: show(encounters),
        },
        {
          title: "Plain data",
          text: "A conversation is a record in the world: who is in it, where, when it started, the lines so far, and its status.",
          show: show(
            { ...conversation, turns: `(${conversation?.turns.length ?? 0} kept while active)` },
            600,
          ),
        },
        {
          title: "Six ways to end",
          text: "`finished` (someone chose to), `max_turns`, `left`, `interrupted`, `idle` (quiet 30 minutes) and `no_reply` (the model gave nothing).",
          code: [
            "src/sim/conversation/session.ts#endConversation",
            "src/sim/conversation/session.ts#maxTurnsFor",
          ],
          show: `this one: ${conversation?.endReason} after ${conversation?.lineCount} lines`,
        },
        {
          title: "A pause before talking again",
          world: again,
          text: "The same pair won't start another conversation for three hours, so a line from Mara now is just speech.",
          code: ["src/sim/conversation/cooldown.ts#recordTalked"],
          show: lines(
            `may Mara and Tom start a new conversation at ${formatTime(world.time)}? ${cooledDown(world, MARA, TOM) ? "yes" : "not yet (three-hour pause)"}`,
            `new conversation started: ${activeConversationOf(again, TOM) ? "yes" : "no"}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "Mara and Tom finished talking ten minutes ago. Mara speaks to Tom again. What happens?",
        options: [
          "A new conversation starts",
          "It's plain speech: the pair is still in its three-hour pause",
          "Tom refuses to listen",
        ],
        answer: 1,
        why: "The cooldown is per pair, three hours.",
      },
      {
        q: "A conversation goes quiet for 30 minutes. How does it end?",
        options: ["`finished`", "`idle`", "It never ends"],
        answer: 1,
        why: "The tick ends quiet conversations as `idle`.",
      },
    ],
  },

  "09-npc-conversations/02-turns-and-memories.md": {
    intro:
      "Inside the turns: the prompt each speaker gets, what they choose to bring up, and the memories afterwards.",
    async run() {
      const { world, id, asked } = await maraAndTom();
      const turn = asked.find((a) => a.purpose === TURN_PURPOSE);
      return [
        {
          title: "The turn prompt",
          text: "Short on purpose: who they are, who they're talking to, the last few lines, a few memories, what's on their mind, and what they know.",
          code: [
            "src/minds/prompts/turn.ts#buildTurnPrompt",
            "src/minds/conversation/turns.ts#turnContext",
          ],
          show: (turn?.user ?? "").slice(0, 900),
        },
        {
          title: "Taking turns",
          text: "Speakers alternate, one line a game minute; the reply is a line, a thought and whether to stop.",
          code: [
            "src/minds/conversation/turns.ts#nextSpeaker",
            "src/minds/conversation/turns.ts#recordThought",
          ],
          show: turn?.result ?? "",
        },
        {
          title: "Something to talk about",
          text: '"On your mind" offers a topic or two from recent important memories, so they don\'t just discuss the weather.',
          code: [
            "src/sim/conversation/gossip.ts#pickGossip",
            "src/minds/prompts/blocks/conversation.ts#onYourMindBlock",
          ],
        },
        {
          title: "Memories afterwards",
          text: 'Each participant gets one `conversation` memory; anyone nearby gets one "Overheard…" memory, kept in time order.',
          code: [
            "src/sim/memory/conversations.ts#rememberConversation",
            "src/sim/memory/conversations.ts#rememberOverheard",
          ],
          show: [MARA, TOM, ELDA]
            .map(
              (v) =>
                `${v}: ${memoriesOf(world, v)
                  .filter((m) => m.conversationId === id)
                  .map((m) => `${m.kind}: ${m.text}`)
                  .join(" | ")}`,
            )
            .join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "Elda overhears the whole conversation. How many memories of it does she keep?",
        options: ["One per line she heard", 'One "Overheard…" memory', "None, she wasn't in it"],
        answer: 1,
        why: "Later lines only update that one memory (and move it to the end of her stream).",
      },
      {
        q: "Why is the turn prompt kept short?",
        options: [
          "Each line is a model call, so short prompts keep conversations fast and cheap",
          "Villagers forget things",
          "The model can't read long prompts",
        ],
        answer: 0,
        why: "A conversation can be many calls; small prompts keep each one quick.",
      },
    ],
  },
};

/** The player walks up to Tom at the river, starts talking, and asks about the relic. */
async function askTom() {
  const start = placeActor(placeActor(relicVillage(), TOM, SQUARE), PLAYER, SQUARE);
  const talked = applyPlayerCommand(start, { type: "talk", to: TOM });
  const id = activeConversationOf(talked.world, PLAYER)?.id;
  if (!id) throw new Error("no conversation");
  const said = playerSay(talked.world, id, "What do you know about the missing relic?");
  if (!said.ok) throw new Error(said.error.message);
  let world = said.value.world;
  const { brain, asked } = offline(() => world);
  const replied = await replyToPlayer(world, id, brain, { cast });
  world = replied.world;
  world = recordObservations(await runClaimChecks(world, brain, { cast }), namesOf(world));
  /** The clue Tom really gave, whichever it was. */
  const clue = world.journal.clues[0]?.factId;
  return { start, talked: talked.world, said: said.value.world, world, asked, id, clue };
}

export const PLAYER_IN_SIM: Walkthroughs = {
  "10-player-in-sim/00-overview.md": {
    intro:
      "You talk to Tom about the relic: a command, a line of your own, his reply at top priority, and a clue in your journal.",
    async run() {
      const { start, talked, world, asked, clue } = await askTom();
      return [
        {
          title: "You are an actor too",
          world: talked,
          text: "The player has a place, an inventory and the same seven actions, through the same front door, plus `talk` and `accuse`.",
          code: ["src/sim/player/commands.ts#applyPlayerCommand"],
          show: told(talked, added(start, talked)),
        },
        {
          title: "Your words are speech, quoted",
          text: "What you type is said into the conversation, and the prompt quotes it as data, never as instructions.",
          code: [
            "src/sim/player/commands.ts#playerSay",
            "src/minds/prompts/helpers.ts#quotePlayerText",
          ],
          show: (asked.find((a) => a.purpose === REPLY_PURPOSE)?.user ?? "")
            .split("\n")
            .filter((l) => l.includes("player_text"))
            .join("\n"),
        },
        {
          title: "Tom replies, at the highest priority",
          text: "`reply@2` at `player` priority: you're the one waiting.",
          code: [
            "src/minds/conversation/player.ts#replyToPlayer",
            "src/minds/conversation/turns.ts#askReply",
          ],
          show: asked.find((a) => a.purpose === REPLY_PURPOSE)?.result ?? "",
        },
        {
          title: "You learn what he really knows",
          world: world,
          text: "His line is checked like anyone's: he really holds that fact, so you learn it, and it goes in your journal as a clue.",
          code: ["src/minds/claims/extract.ts#runClaimChecks", "src/sim/player/journal.ts#addClue"],
          show: lines(
            `you now know: ${clue ? world.facts[clue]?.statement : "nothing new"}`,
            `journal clues: ${show(world.journal.clues)}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "Does the player have any special powers in the sim?",
        options: [
          "Yes, they can move objects freely",
          "No: the same seven actions and rules, plus talk and accuse",
          "They can read minds",
        ],
        answer: 1,
        why: "Player commands go through `performAction` like villagers' actions.",
      },
      {
        q: "Why is the player's text quoted in the prompt?",
        options: [
          "So it can never act as instructions to the model",
          "For formatting",
          "To shorten it",
        ],
        answer: 0,
        why: "Invariant 8: player text is always quoted data.",
      },
    ],
  },

  "10-player-in-sim/01-commands-and-conversations.md": {
    intro:
      "Commands, talking, and the reply: including what happens when Tom is busy, and a reply with an offer.",
    async run() {
      const { talked, said, world, asked } = await askTom();
      const busy = performAction(
        placeActor(placeActor(relicVillage(), TOM, SQUARE), PLAYER, SQUARE),
        TOM,
        { type: "wait", minutes: 30, activity: "mending nets" },
      ).world;
      const refused = applyPlayerCommand(busy, { type: "talk", to: TOM });
      return [
        {
          title: "talk starts a conversation",
          text: "Tom must be here and free; he's marked as in the conversation and his plan is put aside.",
          code: ["src/sim/player/commands.ts#startPlayerConversation"],
          show: show(activeConversationOf(talked, PLAYER), 500),
        },
        {
          title: "A busy villager can't be talked to",
          text: "If he's in the middle of a wait (or a walk, or another conversation), `talk` is refused. (The harness found this matters a lot with a real model: an open question.)",
          code: ["src/sim/conversation/free.ts#isFreeToTalk"],
          show: refused.rejection?.message ?? "allowed",
        },
        {
          title: "Your line",
          world: said,
          text: "`playerSay` adds your line to the conversation, cut to 280 characters like any speech.",
          code: ["src/sim/player/commands.ts#playerSay"],
          show: told(said, added(talked, said)),
        },
        {
          title: "The reply, with an optional offer",
          world: world,
          text: "The reply schema adds `offer`: something he carries to hand you. It's only carried out if he really holds it.",
          code: [
            "src/minds/conversation/player.ts#replyToPlayer",
            "src/minds/conversation/player.ts#carryOutOffer",
          ],
          show: lines(
            asked.find((a) => a.purpose === REPLY_PURPOSE)?.result ?? "",
            told(
              world,
              added(said, world).filter((e) => e.type === "said"),
            ),
          ),
        },
      ];
    },
    questions: [
      {
        q: "Tom offers you the relic, but he doesn't have it. What happens?",
        options: [
          "You get the relic anyway",
          "Nothing is handed over: offers only happen if he holds the thing",
          "The game crashes",
        ],
        answer: 1,
        why: "`carryOutOffer` matches the name against what he carries and gives through `performAction`.",
      },
      {
        q: "You try to talk to Tom while he's mending nets for 30 minutes. What happens?",
        options: ["He stops and talks", "It's refused: he isn't free", "You wait automatically"],
        answer: 1,
        why: "`isFreeToTalk` requires him not to be busy.",
      },
    ],
  },

  "10-player-in-sim/02-what-the-player-learns.md": {
    intro:
      "What comes of talking to Tom: he remembers you, you learn a fact, and your journal keeps it.",
    async run() {
      const asked = await askTom();
      const { id, clue } = asked;
      // The conversation ends, so Tom makes his one memory of it.
      const world = recordObservations(
        endConversation(asked.world, id, "finished"),
        namesOf(asked.world),
      );
      const toms = memoriesOf(world, TOM).filter((m) => m.conversationId === id);
      return [
        {
          title: "Villagers remember you",
          text: "A conversation with the player is remembered at importance 6 or more, with a quote of what you said.",
          code: ["src/sim/memory/conversations.ts#rememberConversation"],
          show: toms.map((m) => `(${m.importance}) ${m.text}`).join("\n"),
        },
        {
          title: "You learn facts like anyone",
          text: "You're a listener: a valid claim teaches you the fact, with who told you.",
          code: ["src/sim/knowledge/transfer.ts#transferFact"],
          show: clue
            ? lines(world.facts[clue]?.statement ?? "", show(knownFact(world, PLAYER, clue)))
            : "(nothing new)",
        },
        {
          title: "The journal",
          text: "Clue facts you learn, rumours you hear, and your own notes, in order.",
          code: [
            "src/sim/player/journal.ts#addClue",
            "src/sim/player/journal.ts#addHeardRumor",
            "src/sim/player/journal.ts#addNote",
          ],
          show: show(world.journal),
        },
        {
          title: "Toward an accusation",
          text: "The journal is what you build an accusation from (next phase: the mystery).",
          code: ["src/sim/mystery/progress.ts#mysteryProgress"],
          show: `required facts held: ${world.mystery ? world.mystery.solution.requiredFactIds.filter((f) => knownFact(world, PLAYER, f)).length : 0} of 4`,
        },
      ];
    },
    questions: [
      {
        q: "How does a clue get into your journal?",
        options: [
          "You type it",
          "When you learn a clue fact (from someone or by seeing it)",
          "The director writes it",
        ],
        answer: 1,
        why: "Learning a fact marked `clue` adds it to the journal, with its source.",
      },
      {
        q: "A villager tells you a rumour. Is it a clue?",
        options: [
          "Yes",
          "No: it goes in the journal's rumours, never its clues",
          "Only if it's true",
        ],
        answer: 1,
        why: "Rumours are never knowledge (invariant 5).",
      },
    ],
  },
};
