import { createBrain } from "../src/brain/factory";
import { createMemoryCallLog } from "../src/brain/call-log";
import { STARTER_NPCS } from "../src/content/npcs";
import { createCast } from "../src/minds/cast";
import { replyToPlayerOn } from "../src/minds/conversation/player";
import { generateQuickReplies } from "../src/minds/prompts/quick-replies";
import { worldRef } from "../src/minds/world-ref";
import { startingWorld } from "../src/bridge/starting-world";
import { npcId, objectId } from "../src/shared/ids";
import { activeConversationOf } from "../src/sim/conversation/session";
import { applyPlayerCommand, playerSay } from "../src/sim/player/commands";

// Explicit real-model check, outside the unit suite. Run: node --import tsx tools/dialogue-smoke.ts [model]
const model = process.argv[2] ?? "qwen2.5:1.5b";
const log = createMemoryCallLog();
const brain = createBrain(
  { BRAIN_PROVIDER: "ollama", OLLAMA_URL: "http://127.0.0.1:11434", OLLAMA_MODEL: model },
  { runId: "dialogue-smoke", callLog: log, timeoutsMs: { player: 120_000 } },
);
const tom = npcId("npc:tom"),
  rope = objectId("obj:rope");
let world = startingWorld(42, "stolen-relic");
const npc = world.npcs[tom];
if (!npc) throw new Error("No Tom");
world = {
  ...world,
  npcs: { ...world.npcs, [tom]: { ...npc, location: world.player.location } },
  placements: { ...world.placements, [rope]: { heldBy: "player" } },
};
world = applyPlayerCommand(world, { type: "talk", to: tom }).world;
world = applyPlayerCommand(world, { type: "give", objectId: rope, to: tom }).world;
const session = activeConversationOf(world, "player");
if (!session) throw new Error("No session");
const said = playerSay(world, session.id, "This rope is for you. How is your day going?");
if (!said.ok) throw new Error(said.error.message);
const ref = worldRef(said.value.world);
const partials: { text: string; ms: number }[] = [];
const started = performance.now();
await replyToPlayerOn(ref, session.id, brain, {
  cast: createCast(STARTER_NPCS),
  deferOffers: true,
  justReceived: ["Rope"],
  onSay: (text) => {
    if (text && partials.at(-1)?.text !== text)
      partials.push({ text, ms: Math.round(performance.now() - started) });
  },
});
const ended = ref.get();
const final = ended.events.filter((event) => event.type === "said" && event.actorId === tom).at(-1);
if (final?.type !== "said" || partials.length < 2)
  throw new Error(`No progressive reply: ${JSON.stringify(log.entries())}`);
const current = ended.conversations[session.id];
const options =
  current?.status === "active" ? await generateQuickReplies(ended, current, brain) : [];
console.log(
  JSON.stringify(
    {
      model,
      progressiveUpdates: partials.length,
      first: partials[0],
      last: partials.at(-1),
      final: final.text,
      options,
      calls: log
        .entries()
        .map((entry) => ({ purpose: entry.purpose, error: entry.error, tokens: entry.tokens })),
    },
    null,
    2,
  ),
);
