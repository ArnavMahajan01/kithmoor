// Walkthroughs for the 04-brain guides: the Brain contract, one call start to finish (with the retry), the mock and
// replay brains, the queue and the call log, start-up (factory, health, token budget), embeddings, and trying it
// out with a toy mind. A scripted model stands in for Ollama, so they run anywhere.

import { z } from "zod";
import { createMockBrain, mockFailure, mockRaw } from "@brain/adapters/mock";
import { createReplayBrain } from "@brain/adapters/replay";
import { createMemoryCallLog, withCallLog } from "@brain/call-log";
import { createBrain } from "@brain/factory";
import { createCachedEmbedder } from "@brain/embeddings/cache";
import { createMockEmbedder } from "@brain/embeddings/mock";
import { cosineSimilarity } from "@brain/embeddings/similarity";
import { brainError, describeBrainError } from "@brain/errors";
import { checkBrainHealth } from "@brain/health";
import { parseModelOutput } from "@brain/parse";
import { createQueuedBrain } from "@brain/queue";
import { toJsonSchema } from "@brain/schema";
import { estimateTokens, fitToBudget } from "@brain/tokens";
import type { Brain, Priority, ThinkRequest, ThinkResult } from "@brain/types";
import { formatTime } from "@sim/clock";
import { added, lines, show, told, village } from "./kit";
import type { Walkthroughs } from "./types";
import { runToyMinds } from "../../brain/toy-mind";

const Answer = z.strictObject({ place: z.string().min(1), reason: z.string().min(1) });
const ask = (brain: Brain, priority: Priority = "far", purpose = "demo") =>
  brain.think({
    purpose,
    system: "You are a villager. Answer in JSON.",
    messages: [{ role: "user", content: "Where do people meet in the morning?" }],
    schema: Answer,
    priority,
  });

const outcome = <T>(result: ThinkResult<T>) =>
  result.ok
    ? show({
        value: result.value.value,
        attempts: result.value.attempts,
        model: result.value.model,
      })
    : describeBrainError(result.error);

export const BRAIN: Walkthroughs = {
  "04-brain/00-overview.md": {
    intro:
      "One question to the brain, with a model that first answers badly: checked, retried, logged, queued.",
    async run() {
      let tries = 0;
      const model = createMockBrain(() =>
        tries++ === 0
          ? mockRaw("Sure! People meet at the square.")
          : { place: "the square", reason: "the market" },
      );
      const log = createMemoryCallLog();
      const brain = createQueuedBrain(withCallLog(model, log, { runId: "walkthrough" }));
      const result = await ask(brain, "player");
      const entry = log.entries()[0];
      return [
        {
          title: "The game asks one thing: think",
          text: "Everything that needs a model calls `brain.think(request)`: a purpose, the prompt, the answer's schema and a priority.",
          show: show({ purpose: "demo", priority: "player", schema: toJsonSchema(Answer) }, 700),
        },
        {
          title: "The queue decides when",
          text: "Calls wait in a priority queue (player first, background last), so the player is never stuck behind villagers.",
          code: ["src/brain/queue.ts#createQueuedBrain", "src/brain/queue.ts#createBrainQueue"],
        },
        {
          title: "The model answers in plain words",
          text: "The first reply isn't JSON, so the brain rejects it and asks once more, showing the model its mistake.",
          code: [
            "src/brain/adapter-base.ts#createAdapterBrain",
            "src/brain/parse.ts#parseModelOutput",
            "src/brain/adapter-base.ts#retryInstruction",
          ],
          show: 'reply 1: "Sure! People meet at the square."  → rejected',
        },
        {
          title: "The second reply passes",
          text: "It is parsed and checked against the schema; only a checked value comes back.",
          show: outcome(result),
        },
        {
          title: "Every call is written down",
          text: "The call log records what was asked, the reply, the time and the token counts: for debugging and for replays.",
          code: ["src/brain/call-log.ts#withCallLog"],
          show: show({
            callId: entry?.callId,
            purpose: entry?.purpose,
            raw: entry?.raw,
            attempts: entry?.attempts,
            error: entry?.error,
          }),
        },
      ];
    },
    questions: [
      {
        q: "The model's first reply isn't valid JSON. What does the brain do?",
        options: [
          "Crash the game",
          "Ask once more, showing the model its mistake",
          "Use the reply anyway",
        ],
        answer: 1,
        why: "One retry with a correction; if that fails too, the caller gets an error and uses its fallback.",
      },
      {
        q: "Why is every call logged?",
        options: [
          "For billing",
          "To debug ('why did Tom do that?') and to replay runs exactly",
          "The model requires it",
        ],
        answer: 1,
        why: "The call log is the record of every question and answer; the replay brain feeds it back.",
      },
    ],
  },

  "04-brain/01-the-brain-contract.md": {
    intro:
      "The whole contract: a request in, a checked value or an error out. Never a throw for a model problem.",
    async run() {
      const good = createMockBrain(() => ({ place: "the tavern", reason: "ale" }));
      const down = createMockBrain(() => mockFailure(brainError("network", "connection refused")));
      const ok = await ask(good);
      const failed = await ask(down);
      return [
        {
          title: "The request",
          text: "A purpose (for logs and mocks), the prompt as system text and messages, a Zod schema for the answer, and a priority.",
          show: lines(
            "purpose: 'demo'",
            "system: 'You are a villager. Answer in JSON.'",
            "messages: [{ role: 'user', content: 'Where do people meet…?' }]",
            "schema: { place, reason }",
            "priority: 'far'",
          ),
        },
        {
          title: "The schema goes to the model as JSON Schema",
          text: "`toJsonSchema` turns the Zod schema into the JSON Schema the model server uses to shape its output.",
          code: ["src/brain/schema.ts#toJsonSchema"],
          show: show(toJsonSchema(Answer)),
        },
        {
          title: "Success: a checked value",
          text: "The result is `{ ok: true, value }`, with the value, the raw text, the model, tokens and attempts.",
          show: outcome(ok),
        },
        {
          title: "Failure: an error value, never a throw",
          text: "The model server is down: the call comes back as `{ ok: false, error }` with kind `network`, as a timeout or bad JSON twice would. The caller decides the fallback.",
          code: ["src/brain/errors.ts#describeBrainError"],
          show: outcome(failed),
        },
      ];
    },
    questions: [
      {
        q: "What does `think` return when the model server is down?",
        options: ["It throws", "`{ ok: false, error }` with kind `network`", "An empty value"],
        answer: 1,
        why: "Model failures are values, so the game never crashes because of a model.",
      },
      {
        q: "Why does each request carry a Zod schema?",
        options: [
          "To shape the model's output and check it on the way back",
          "For documentation only",
          "So the model can change it",
        ],
        answer: 0,
        why: "It is sent as JSON Schema and checked again on return (invariant 3).",
      },
    ],
  },

  "04-brain/02-asking-a-model.md": {
    intro: "One call, start to finish: the reply is cleaned, parsed, checked, and given one retry.",
    async run() {
      const fenced = '```json\n{ "place": "the well", "reason": "water" }\n```';
      const wrong = '{ "place": "the well" }';
      let n = 0;
      const brain = createMockBrain(() =>
        n++ === 0 ? mockRaw(wrong) : { place: "the well", reason: "water" },
      );
      const result = await ask(brain);
      const twiceBad = await ask(createMockBrain(() => mockRaw("I'd rather not say.")));
      return [
        {
          title: "Clean and parse",
          text: "`parseModelOutput` strips code fences and chatter around the JSON, then checks it with the schema.",
          code: ["src/brain/parse.ts#parseModelOutput"],
          show: lines(
            `raw: ${fenced.replace(/\n/g, " ")}`,
            `parsed: ${show(parseModelOutput(fenced, Answer))}`,
          ),
        },
        {
          title: "A reply missing a field",
          text: "Valid JSON, but `reason` is missing: the schema says no, and the problem is written in words.",
          show: show(parseModelOutput(wrong, Answer)),
        },
        {
          title: "One retry, with the mistake shown",
          text: "The adapter adds the model's reply and an instruction naming the problem, and asks once more (`MAX_ATTEMPTS` is 2).",
          code: [
            "src/brain/adapter-base.ts#createAdapterBrain",
            "src/brain/adapter-base.ts#retryInstruction",
          ],
          show: outcome(result),
        },
        {
          title: "Bad twice: an error the caller handles",
          text: "If the second reply fails too, the result is an `invalid_output` error; villagers then use their fallback.",
          show: outcome(twiceBad),
        },
      ];
    },
    questions: [
      {
        q: "The model wraps its JSON in ```json fences. What happens?",
        options: ["The call fails", "The fences are stripped and the JSON parsed", "It is retried"],
        answer: 1,
        why: "`parseModelOutput` tolerates fences and chatter around the JSON.",
      },
      {
        q: "How many times is the model asked at most for one call?",
        options: ["Once", "Twice (one retry)", "Until it gets it right"],
        answer: 1,
        why: "`MAX_ATTEMPTS` is 2: a bounded cost, then the caller's fallback.",
      },
    ],
  },

  "04-brain/03-mock-and-replay.md": {
    intro:
      "Two brains that aren't a model: a scripted mock for tests, and a replay that feeds back a logged run.",
    async run() {
      const mock = createMockBrain({
        demo: [
          { place: "the square", reason: "first" },
          { place: "the river", reason: "second" },
        ],
      });
      const one = await ask(mock);
      const two = await ask(mock);
      const three = await ask(mock);
      const log = createMemoryCallLog();
      const logged = withCallLog(
        createMockBrain(() => ({ place: "the chapel", reason: "bells" })),
        log,
        { runId: "r" },
      );
      await ask(logged);
      const replay = createReplayBrain(log.entries());
      const replayed = await ask(replay);
      const mismatch = await ask(createReplayBrain(log.entries()), "far", "decision");
      return [
        {
          title: "A scripted mock",
          text: "`createMockBrain` answers each purpose from a queue of replies, through the same checking as a real model.",
          code: ["src/brain/adapters/mock.ts#createMockBrain"],
          show: lines(outcome(one), outcome(two)),
        },
        {
          title: "Out of replies",
          text: "When the script runs out, the call fails with a clear error, so a test can't silently pass.",
          show: outcome(three),
        },
        {
          title: "Replay a logged run",
          text: "`createReplayBrain` answers each call with the next logged reply, in order. Same seed + same replies = same world.",
          code: ["src/brain/adapters/replay.ts#createReplayBrain"],
          show: outcome(replayed),
        },
        {
          title: "A different question stops the replay",
          text: "If the game asks for something other than the next logged call, replay refuses with `replay_mismatch` rather than guessing.",
          show: outcome(mismatch),
        },
      ];
    },
    questions: [
      {
        q: "What does the replay brain do if the game asks a different purpose than the log's next call?",
        options: [
          "Guesses an answer",
          "Stops with `replay_mismatch`",
          "Skips ahead to a matching call",
        ],
        answer: 1,
        why: "A diverged run is meaningless to continue, so it stops clearly.",
      },
      {
        q: "Do mock replies go through the same checking as a real model's?",
        options: ["Yes", "No, they are trusted", "Only in production"],
        answer: 0,
        why: "The mock uses the same adapter base, so retries and schema checks behave identically in tests.",
      },
    ],
  },

  "04-brain/04-queue-and-logs.md": {
    intro:
      "Four calls arrive at once: three villagers far away and the player. Watch the queue serve them, and the log record them.",
    async run() {
      const order: string[] = [];
      const slow: Brain = {
        think<T>(request: ThinkRequest<T>) {
          return new Promise<ThinkResult<T>>((resolve) =>
            setTimeout(() => {
              order.push(`${request.purpose} (${request.priority})`);
              const done = {
                ok: true,
                value: {
                  value: { place: "x", reason: "y" },
                  raw: "{}",
                  tokens: { prompt: 10, completion: 5 },
                  model: "demo",
                  attempts: 1,
                  latencyMs: 5,
                },
              };
              resolve(done as unknown as ThinkResult<T>);
            }, 5),
          );
        },
      };
      const log = createMemoryCallLog();
      const queued = createQueuedBrain(withCallLog(slow, log, { runId: "q" }), {
        maxConcurrent: 1,
      });
      await Promise.all([
        ask(queued, "far", "mara"),
        ask(queued, "far", "tom"),
        ask(queued, "far", "elda"),
        ask(queued, "player", "you"),
      ]);
      return [
        {
          title: "Four calls at once",
          text: "Three villagers (priority `far`) and the player (priority `player`) all ask in the same moment.",
          show: "mara (far), tom (far), elda (far), you (player)",
        },
        {
          title: "Served by priority",
          text: "With one call at a time, the queue starts the first that arrived, then the player, then the rest in arrival order.",
          code: ["src/brain/queue.ts#createQueuedBrain", "src/brain/queue.ts#createBrainQueue"],
          show: order.join("\n"),
        },
        {
          title: "Stats",
          text: "The queue reports what is waiting, what is running and the average latency, for the debug overlay.",
          show: show(queued.stats()),
        },
        {
          title: "The log, in the order the model saw them",
          text: "The log sits inside the queue, so call numbers follow the order calls really ran.",
          code: ["src/brain/call-log.ts#withCallLog", "src/brain/call-log.ts#createMemoryCallLog"],
          show: log
            .entries()
            .map((e) => `${e.callId}  ${e.purpose}  ${e.priority}`)
            .join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "Three villagers' calls are waiting and the player asks something. Who goes next?",
        options: ["The villager who asked first", "The player", "Whoever is shortest"],
        answer: 1,
        why: "`player` is the highest priority; the player is the one waiting.",
      },
      {
        q: "Why does the call log sit inside the queue rather than outside it?",
        options: [
          "So call numbers match the order the model really saw calls",
          "For speed",
          "To hide the queue",
        ],
        answer: 0,
        why: "Replays serve calls in that order, so it must be the real order.",
      },
    ],
  },

  "04-brain/05-starting-up.md": {
    intro:
      "Starting the brain: the factory builds the configured one, a health check proves it answers, and prompts are cut to a token budget.",
    async run() {
      const brain = createBrain(
        { BRAIN_PROVIDER: "mock", OLLAMA_URL: "http://localhost:11434", OLLAMA_MODEL: undefined },
        { runId: "start" },
      );
      const health = await checkBrainHealth(brain);
      let missing = "";
      try {
        createBrain(
          {
            BRAIN_PROVIDER: "ollama",
            OLLAMA_URL: "http://localhost:11434",
            OLLAMA_MODEL: undefined,
          },
          { runId: "x" },
        );
      } catch (error) {
        missing = error instanceof Error ? error.message : String(error);
      }
      const blocks = [
        { name: "persona", text: "You are Mara, the chapel keeper. ".repeat(4), priority: 10 },
        {
          name: "memories",
          text: "You remember the bell ringing at dawn. ".repeat(30),
          priority: 3,
        },
        {
          name: "perception",
          text: "Place: The Chapel. People here: Tom. ".repeat(3),
          priority: 9,
        },
      ];
      const fitted = fitToBudget(blocks, 120);
      return [
        {
          title: "The factory builds the configured brain",
          text: "`createBrain` reads `BRAIN_PROVIDER` and builds mock, replay or Ollama, always as queue → call log → adapter.",
          code: ["src/brain/factory.ts#createBrain"],
          show: show({ provider: brain.provider, model: brain.model }),
        },
        {
          title: "Bad configuration fails at start-up",
          text: "Asking for Ollama without a model name is a setup bug, so it throws straight away with what to fix.",
          show: missing,
        },
        {
          title: "A health check",
          text: "`checkBrainHealth` asks for a tiny JSON reply and reports whether it worked and how long it took.",
          code: ["src/brain/health.ts#checkBrainHealth"],
          show: show(health),
        },
        {
          title: "Fit the prompt to a budget",
          text: "`estimateTokens` guesses token counts; `fitToBudget` drops the lowest-priority blocks until the prompt fits.",
          code: ["src/brain/tokens.ts#estimateTokens", "src/brain/tokens.ts#fitToBudget"],
          show: lines(
            blocks
              .map((b) => `${b.name}: ~${estimateTokens(b.text)} tokens, priority ${b.priority}`)
              .join("\n"),
            `budget 120 → kept ${fitted.kept.map((b) => b.name).join(", ")}; dropped ${fitted.dropped.join(", ") || "nothing"} (${fitted.tokens} tokens)`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "`BRAIN_PROVIDER=ollama` but `OLLAMA_MODEL` is missing. When does that fail?",
        options: [
          "At the first villager's decision",
          "At start-up, with a clear message",
          "Never: it picks a default model",
        ],
        answer: 1,
        why: "Bad configuration is a startup bug; everything after start-up returns errors instead of throwing.",
      },
      {
        q: "A prompt is over budget. Which block goes first?",
        options: ["The longest", "The lowest priority", "The last one"],
        answer: 1,
        why: "`fitToBudget` drops the lowest-priority block first, keeping what matters most.",
      },
    ],
  },

  "04-brain/06-embeddings.md": {
    intro:
      "Embeddings turn text into numbers, so memories can be found by meaning. Compare a few sentences with the mock embedder.",
    async run() {
      const embedder = createCachedEmbedder(createMockEmbedder());
      const texts = [
        "Mara baked fresh bread in the square this morning.",
        "Who made the loaves people are buying?",
        "The river is high after the rain.",
      ];
      const result = await embedder.embed(texts);
      if (!result.ok) throw new Error("embedding failed");
      const [a = [], b = [], c = []] = result.value;
      await embedder.embed([texts[0] ?? ""]);
      return [
        {
          title: "Text to a vector",
          text: "An embedder turns each text into a list of numbers. Similar meaning, similar numbers (with a real model).",
          code: [
            "src/brain/embeddings/mock.ts#createMockEmbedder",
            "src/brain/embeddings/mock.ts#mockEmbedding",
          ],
          show: `${texts[0]}\n→ [${a
            .slice(0, 6)
            .map((x) => x.toFixed(2))
            .join(", ")}, …] (${a.length} numbers)`,
        },
        {
          title: "How alike are two texts?",
          text: "`cosineSimilarity` compares two vectors: 1 means the same direction, 0 unrelated.",
          code: ["src/brain/embeddings/similarity.ts#cosineSimilarity"],
          show: lines(
            `bread ↔ loaves: ${cosineSimilarity(a, b).toFixed(2)}`,
            `bread ↔ river:  ${cosineSimilarity(a, c).toFixed(2)}`,
          ),
        },
        {
          title: "Cached",
          text: "Embedding the same text again comes from the cache, not the model; the cache can be saved with the game.",
          code: ["src/brain/embeddings/cache.ts#createCachedEmbedder"],
          show: `cached vectors: ${embedder.size()}`,
        },
        {
          title: "The mock is only a stand-in",
          text: "The mock spreads words over slots by hash, so it catches shared words, not meaning. A real embedding model (`EMBED_MODEL`) is needed for real recall.",
        },
      ];
    },
    questions: [
      {
        q: "What does a cosine similarity of 1 mean?",
        options: [
          "The texts are unrelated",
          "The vectors point the same way: very similar",
          "The texts are the same length",
        ],
        answer: 1,
        why: "1 is the same direction; 0 is unrelated.",
      },
      {
        q: "Why cache embeddings?",
        options: [
          "Embedding the same text twice would cost another model call",
          "The model forgets",
          "To make them more accurate",
        ],
        answer: 0,
        why: "A memory's text never changes, so its vector is computed once and kept.",
      },
    ],
  },

  "04-brain/07-trying-it-out.md": {
    intro:
      "The toy mind from before the real minds: each villager picks walk, say or wait from a scripted model, and it really happens.",
    async run() {
      const start = village();
      let n = 0;
      const brain = createMockBrain(() => {
        n += 1;
        return n % 3 === 1
          ? { kind: "walk", place: "loc:square", text: "" }
          : n % 3 === 2
            ? { kind: "say", place: "loc:square", text: "Morning!" }
            : { kind: "wait", place: "loc:square", text: "" };
      });
      const after = await runToyMinds(start, brain, 2);
      return [
        {
          title: "A tiny schema",
          text: "The toy decision is just walk / say / wait, with the place picked from the real place ids.",
          code: ["tools/brain/toy-mind.ts#toyDecisionSchema"],
          show: show(toJsonSchema(z.strictObject({ kind: z.enum(["walk", "say", "wait"]) })), 300),
        },
        {
          title: "Each due villager asks the brain",
          text: "`runToyMinds` perceives, asks the brain, and turns the answer into an action through `performAction`.",
          code: [
            "tools/brain/toy-mind.ts#runToyMinds",
            "src/sim/perception.ts#perceive",
            "src/sim/actions/executor.ts#performAction",
          ],
          show: `${n} calls answered`,
        },
        {
          title: "What happened",
          world: after,
          text: "Real actions, real events: the model only chose.",
          show: told(after, added(start, after)),
        },
        {
          title: "With a real model",
          text: "`npm run brain:ping` asks the configured Ollama model for one structured reply; the real minds (phase 05) replace this toy.",
          code: ["tools/brain/ping.ts#runBrainPing"],
          show: `${formatTime(after.time)} · npm run brain:ping`,
        },
      ];
    },
    questions: [
      {
        q: "In the toy mind, who carries out the walk the model picked?",
        options: ["The model", "The sim, through `performAction`", "The queue"],
        answer: 1,
        why: "The model only proposes; code checks and does it.",
      },
      {
        q: "What does `npm run brain:ping` check?",
        options: [
          "That the configured model returns a valid structured reply",
          "That the internet is up",
          "That the tests pass",
        ],
        answer: 0,
        why: "It asks the real model for one JSON reply that fits a schema.",
      },
    ],
  },
};
