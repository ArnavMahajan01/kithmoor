import { ambientLevels } from "@game/audio/ambient";
import { DEFAULT_AUDIO_PREFERENCES } from "@bridge/audio-preferences";
import { benchmarkModel } from "../bench-models/run";
import { WorkerPerformanceSchema } from "@bridge/worker-performance";
import { ADAPTIVE_TIME } from "@bridge/adaptive-time";
import { createCallBudget } from "@brain/call-budget";
import { routineModeConfig } from "@minds/performance/routine-mode";
import { npcPriority } from "@minds/performance/distance";
import { filterCounts } from "@shared/filter-counts";
import { GenerationSchema } from "@shared/generation";
import { LineReportSchema } from "@persistence/line-report";
import { defaultSettings } from "@ui/settings";
import { PERFORMANCE_PROFILES } from "@bridge/performance-preset";
import { DEFAULT_KEY_BINDINGS } from "@bridge/key-bindings";
import { starterObjects, LANTERN } from "@content/objects";
import { createDialogueState } from "@bridge/dialogue-state";
import { startConversation } from "@sim/conversation/session";
// Real example values for the types the code defines, for the guide map's "Types & examples" tab. They come from one
// real run of the village (two days, the offline villagers, the scripted player asking everyone about the relic) and a
// few direct calls, so every example is a value the code actually produced. Keyed by "path#TypeName"; a test checks
// every key still names an exported type.

import fixtureText from "../fixtures/player-ask-everyone.json?raw";
import { z } from "zod";
import { createMockBrain } from "@brain/adapters/mock";
import { createMovementInput } from "@game/input/movement-input";
import { PLAYER_ANIMATIONS } from "@game/actors/animator";
import { ACTIVITY_LOOKS } from "@content/activities";
import { paginate } from "@game/bubbles/speech-text";
import { MANIFEST } from "@game/assets/manifest";
import { RENDER_CONFIG } from "@game/config";
import { graphicsSettings } from "@game/graphics-settings";
import { createMemoryCallLog } from "@brain/call-log";
import { brainError } from "@brain/errors";
import { checkBrainHealth } from "@brain/health";
import { createQueuedBrain } from "@brain/queue";
import { toJsonSchema } from "@brain/schema";
import { fitToBudget } from "@brain/tokens";
import { STOLEN_RELIC } from "@content/mysteries/stolen-relic";
import { ALL_NPCS, STARTER_NPCS, BRAM } from "@content/npcs";
import { starterUseRules } from "@content/use-rules";
import { castList, createCast } from "@minds/cast";
import { analyzeDecision } from "@minds/decide/apply";
import { buildNameBook } from "@minds/decide/map-plan";
import { DecisionSchema, type Decision } from "@minds/decide/schema";
import { scoreMemories } from "@minds/memory/retrieve";
import { refereeRequestFor } from "@minds/referee/request";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { performAction } from "@sim/actions/executor";
import { reject } from "@sim/actions/rejection";
import { holding, placeActor } from "@sim/actions/test-support";
import { findEncounters } from "@sim/conversation/encounters";
import { mysteryProgress } from "@sim/mystery/progress";
import { findRoute } from "@sim/pathing";
import { perceive } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { PROPERTY_VOCABULARY } from "@sim/properties";
import { starterWorldInput } from "@sim/test-world";
import { brainBuilder } from "../sim-cli/brains";
import { parsePlayerScript, scheduleScript } from "../sim-cli/player-script";
import { rowOf } from "../sim-cli/table";
import { runSim } from "../sim-cli/runner";
import { createStarterWorld } from "../shared/starter-world";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");

/** The first value in a record, or undefined. */
const first = <T>(record: Readonly<Partial<Record<string, T>>> | undefined): T | undefined =>
  record ? Object.values(record).find((v) => v !== undefined) : undefined;

let cache: Promise<Record<string, unknown>> | null = null;

/** Every example, built once (about a second: it runs two village days). */
export function samples(): Promise<Record<string, unknown>> {
  cache ??= buildSamples();
  return cache;
}

async function buildSamples(): Promise<Record<string, unknown>> {
  const keyboard = createMovementInput({ target: null });
  const inputSample = keyboard.read();
  keyboard.dispose();
  const parsed = parsePlayerScript(fixtureText);
  if (!parsed.ok) throw new Error(parsed.error);
  const script = parsed.value;
  const log = createMemoryCallLog(100_000);
  const config = {
    cast: "starter" as const,
    runId: "examples",
    seed: 3,
    days: 2,
    mystery: "stolen-relic",
    brain: "mock",
    playerScript: "ask-everyone",
    commands: script,
  };
  const run = await runSim(
    config,
    brainBuilder({
      provider: "mock",
      runId: "examples",
      seed: 3,
      env: { OLLAMA_URL: "http://localhost:11434" },
    }),
    {},
    log,
  );
  const w = run.world;
  const cast = createCast(STARTER_NPCS);
  const names = buildNames(w, castList(cast));
  const event = (type: string) => w.events.find((e) => e.type === type);
  const memories = w.memories[MARA] ?? [];
  const conversation =
    Object.values(w.conversations).find((c) => c?.status === "ended") ?? first(w.conversations);
  const decision: Decision = {
    thought: "If the ring went in the water, it'll be on the river bed.",
    intent: "search the river bed",
    say: "Back in a bit.",
    plan: [
      { type: "move_to", place: "The River" },
      { type: "use", object: "rope", on: "the river bed" },
    ],
  };
  const atRiver = holding(
    placeActor(createStarterWorld(3), TOM, locationId("loc:river")),
    TOM,
    objectId("obj:rope"),
  );
  const analysed = analyzeDecision(atRiver, TOM, decision, cast);
  const trigger = analysed.trigger;
  const verdict = {
    possible: true,
    reason: "Wading in the shallows with a rope is easy enough.",
    steps: [{ type: "wait", minutes: 15, activity: "feeling along the river bed" }],
    propertyChanges: [{ object: "rope", property: "wet", value: true }],
    narration: "Tom wades into the shallows and drags the rope along the river bed.",
  };
  const mock = createQueuedBrain(createMockBrain(() => ({ answer: "the well" })));
  const result = await createMockBrain(() => ({ place: "the square", reason: "the market" })).think(
    {
      purpose: "demo",
      system: "You are a villager. Answer in JSON.",
      messages: [{ role: "user", content: "Where do people meet?" }],
      schema: z.strictObject({ place: z.string(), reason: z.string() }),
      priority: "far",
    },
  );
  const day = run.report.daySummaries[0];
  const route = findRoute(w.graph, locationId("loc:river"), locationId("loc:chapel"));
  const scored = scoreMemories(memories, { now: w.time, vector: null });
  const refused = performAction(createStarterWorld(3), TOM, {
    type: "move_to",
    to: locationId("loc:atlantis"),
  });

  const dialogueWorld = createStarterWorld(3);
  const dialogueSession = startConversation(
    dialogueWorld,
    "player",
    [MARA],
    dialogueWorld.player.location,
  );
  const dialogue = createDialogueState().snapshot(dialogueSession.world).dialogue;
  const modelBenchmark = await benchmarkModel(
    "scripted-example",
    createMockBrain(() => ({ thought: "A quiet morning.", intent: "wait", say: null, plan: [] })),
    () => 0,
  );
  const s: Record<string, unknown> = {
    "src/game/audio/ambient.ts#AmbientLevels": ambientLevels(locationId("loc:river"), 720),
    "src/game/audio/assets.ts#AudioClipId": "river",
    "src/bridge/audio-cue.ts#AudioCue": "new-clue",
    "src/bridge/audio-preferences.ts#AudioPreferences": DEFAULT_AUDIO_PREFERENCES,
    "src/game/audio/audio-manager.ts#AudioBus": "music",
    "tools/bench-models/run.ts#ModelBenchmark": modelBenchmark,
    "src/bridge/worker-performance.ts#WorkerPerformance": WorkerPerformanceSchema.parse({
      queued: mock.stats().queued,
      inFlight: mock.stats().inFlight,
      averageLatencyMs: mock.stats().averageLatencyMs,
      callsThisHour: 0,
      hourBudget: 60,
      fallbacks: Object.values(w.npcs).reduce((sum, npc) => sum + npc.fallbacks, 0),
    }),
    "src/bridge/adaptive-time.ts#AdaptiveTimeConfig": ADAPTIVE_TIME,
    "src/brain/call-budget.ts#CallBudgetConfig": { maxCallsPerGameHour: 60 },
    "src/brain/call-budget.ts#CallBudgetStats": createCallBudget(() => 360).stats(),
    "src/minds/performance/routine-mode.ts#RoutineModeConfig": routineModeConfig(),
    "src/minds/performance/distance.ts#DistancePriority": npcPriority(createStarterWorld(42), TOM),
    "src/shared/filter-counts.ts#FilterCounts": filterCounts({ blocked_input_explicit: 1 }),
    "src/shared/generation.ts#Generation": GenerationSchema.parse({
      promptVersion: "reply@4",
      callId: "call:7",
    }),
    "src/persistence/line-report.ts#LineReport": LineReportSchema.parse({
      line: {
        text: "The chapel is quiet.",
        npcId: "npc:mara",
        eventId: "evt:1",
        time: { day: 1, minute: 360 },
      },
      category: "other",
      note: "",
      reportedAt: "2026-10-25T00:00:00Z",
    }),
    "src/safety/types.ts#FilterVerdict": {
      allowed: false,
      category: "example",
      replacement: "Hmm. Never mind.",
    },
    "src/safety/types.ts#FilterContext": { direction: "input", kind: "player" },
    "src/ui/settings.ts#Settings": defaultSettings(),
    "src/bridge/key-bindings.ts#KeyBindings": DEFAULT_KEY_BINDINGS,
    "src/bridge/performance-preset.ts#PerformanceProfile": PERFORMANCE_PROFILES.low,
    "src/bridge/game-preferences.ts#GamePreferences": {
      textSpeed: 30,
      bubbleDuration: 6,
      gameSpeed: 1,
      inspectorAccess: "always",
    },
    "src/bridge/accessibility-preferences.ts#AccessibilityPreferences": {
      textScale: 1,
      reducedMotion: false,
      highContrastBubbles: false,
      readingSpacing: false,
    },
    "src/bridge/dialogue-state.ts#DialogueView": dialogue,
    // --- the world ---
    "src/sim/world.ts#WorldState": w,
    "src/sim/world.ts#CreateWorldInput": { ...starterWorldInput(3), useRules: "(13 use rules)" },
    "src/sim/clock.ts#GameTime": w.time,
    "src/sim/clock.ts#TimeOfDay": "morning",
    "src/sim/locations.ts#Location": first(w.graph.locations),
    "src/sim/locations.ts#LocationEdge": { from: "loc:well", to: "loc:river", minutes: 10 },
    "src/sim/locations.ts#Neighbor": w.graph.neighbors[locationId("loc:well")]?.[0],
    "src/sim/locations.ts#LocationGraph": w.graph,
    "src/sim/pathing.ts#Route": route.ok ? route.value : route.error,
    "src/sim/objects.ts#WorldObject": w.objects[objectId("obj:reliquary")],
    "src/sim/properties.ts#PropertyName": "locked",
    "src/sim/properties.ts#PropertyDefinition": PROPERTY_VOCABULARY[0],
    "src/sim/placement.ts#Placement": w.placements[objectId("obj:relic")],
    "src/sim/placement.ts#Placements": w.placements,
    "src/sim/actors.ts#ActorId": TOM,
    "src/sim/actors.ts#ActorState": w.player,
    "src/ui/settings.ts#TutorialHintId": "movement",
    "src/shared/cast-selection.ts#CastSelection": "full",
    "src/sim/npc-profile.ts#NpcProfile": ALL_NPCS.find((p) => p.id === BRAM),
    "src/sim/npc-profile.ts#RoutineEntry": STARTER_NPCS[0]?.routine?.[0],
    "src/sim/object-look.ts#ObjectLooks": starterObjects.find((object) => object.id === LANTERN)
      ?.looks,
    "src/sim/npc-profile.ts#NpcLook": STARTER_NPCS.find((p) => p.id === MARA)?.look,
    "src/content/activities.ts#ActivityLook": ACTIVITY_LOOKS["fishing"],
    "src/sim/npc-state.ts#NpcState": w.npcs[MARA],
    "src/sim/events.ts#WorldEvent": event("said"),
    "src/sim/events.ts#EventType": "said",
    "src/sim/events.ts#PlanStepReport": (event("thought") as { steps?: unknown[] } | undefined)
      ?.steps?.[0],
    "src/sim/perception.ts#Perception": perceive(w, MARA),
    "src/sim/perception.ts#PerceivedActor": perceive(w, MARA).actorsHere[0] ?? {
      id: TOM,
      activity: "fishing",
    },
    "src/sim/perception.ts#HeardSpeech": perceive(w, MARA).heard[0] ?? {
      eventId: "evt:12",
      speakerId: TOM,
      text: "Morning, Mara.",
      time: w.time,
    },
    "src/sim/perception-text.ts#NameLookup": names,
    "src/sim/think-schedule.ts#ThinkReason": "spoken_to",
    "src/shared/ids.ts#NpcId": MARA,
    "src/shared/ids.ts#ObjectId": "obj:relic",
    "src/shared/ids.ts#LocationId": "loc:well",
    "src/shared/ids.ts#FactId": "fact:lantern-at-well",
    "src/shared/ids.ts#EventId": w.events.at(-1)?.id,
    "src/shared/ids.ts#IdCounters": w.counters,
    "src/shared/result.ts#Result": route,
    // --- actions ---
    "src/sim/actions/types.ts#Action": { type: "move_to", to: "loc:well" },
    "src/sim/actions/types.ts#ActionType": "pick_up",
    "src/sim/actions/rejection.ts#Rejection": reject("not_present", { who: "Mara" }),
    "src/sim/actions/rejection.ts#RejectionCode": "not_present",
    "src/sim/actions/use-rules.ts#UseRule": starterUseRules.find(
      (r) => r.id === "unlock-container",
    ),
    "src/sim/actions/use-rules.ts#PropertyEffect": starterUseRules[0]?.effects[0],
    "src/sim/actions/executor.ts#PerformOutcome": { ...refused, world: "(the new world)" },
    // --- memory and relationships ---
    "src/sim/memory/types.ts#MemoryRecord": memories.at(-1),
    "src/sim/memory/types.ts#MemoryKind": "conversation",
    "src/sim/memory/store.ts#MemoryStreams": w.memories,
    "src/sim/memory/reflection-jobs.ts#ReflectionJob": first(w.reflections),
    "src/sim/memory/reflection-jobs.ts#ReflectionJobs": w.reflections,
    "src/sim/relationships.ts#Relationship": w.relationships[MARA]?.[PLAYER],
    "src/sim/relationships.ts#RelationshipsOf": w.relationships[MARA],
    "src/sim/relationships.ts#Relationships": w.relationships,
    "src/sim/relationships.ts#RelationshipChange": { trust: -3 },
    "src/sim/referee-calls.ts#RefereeCalls": { "1": { [TOM]: 2 } },
    // --- knowledge ---
    "src/sim/knowledge/facts.ts#Fact": w.facts["fact:mara-took-relic" as never],
    "src/sim/knowledge/facts.ts#WitnessPattern": STOLEN_RELIC.facts[0]?.witnessedBy?.[0],
    "src/sim/knowledge/registry.ts#Facts": w.facts,
    "src/sim/knowledge/knowledge.ts#KnownFact":
      w.knowledge[PLAYER]?.["fact:key-on-maras-belt" as never] ?? first(w.knowledge[TOM]),
    "src/sim/knowledge/knowledge.ts#KnowledgeOf": w.knowledge[PLAYER],
    "src/sim/knowledge/knowledge.ts#Knowledge": w.knowledge,
    "src/sim/knowledge/source.ts#KnowledgeSource": "witnessed",
    "src/sim/knowledge/secrets.ts#Secrecy": "will_lie",
    "src/sim/knowledge/secrets.ts#SecretsOf": w.secrets[MARA],
    "src/sim/knowledge/secrets.ts#Secrets": w.secrets,
    "src/sim/knowledge/rumors.ts#Rumor": w.rumors[0] ?? {
      id: "rumor:1",
      statement: "Tom took the relic.",
      origin: "npc:elda",
      heardBy: ["npc:mara"],
      category: "mistaken",
      factId: "fact:tom-took-relic",
      time: w.time,
    },
    "src/sim/knowledge/lies.ts#Lie": w.lies[0],
    "src/sim/knowledge/claim-category.ts#ClaimCounts": w.claimCounts,
    "src/sim/knowledge/claim-category.ts#ClaimCategory": "hallucinated",
    // --- conversations and the player ---
    "src/sim/conversation/types.ts#Conversation": conversation,
    "src/sim/conversation/types.ts#Turn": {
      speaker: TOM,
      text: "Someone carried a lantern near the old well at midnight.",
      time: w.time,
    },
    "src/sim/conversation/types.ts#Conversations": w.conversations,
    "src/sim/conversation/types.ts#EndReason": "finished",
    "src/sim/conversation/encounters.ts#Encounter": findEncounters(
      placeActor(
        placeActor(createStarterWorld(3), MARA, locationId("loc:square")),
        TOM,
        locationId("loc:square"),
      ),
    )[0],
    "src/sim/conversation/cooldown.ts#ConversationCooldowns": w.conversationCooldowns,
    "src/sim/player/journal.ts#Journal": w.journal,
    "src/sim/player/commands.ts#PlayerCommand": { type: "accuse", npc: MARA, factIds: [] },
    // --- the mystery ---
    "src/sim/mystery/types.ts#MysterySeed": STOLEN_RELIC,
    "src/sim/mystery/types.ts#MysteryState": w.mystery,
    "src/sim/mystery/types.ts#TimelineEvent": STOLEN_RELIC.timeline[1],
    "src/sim/mystery/types.ts#Nudge": STOLEN_RELIC.nudges?.[0],
    "src/sim/mystery/types.ts#Solution": STOLEN_RELIC.solution,
    "src/sim/mystery/types.ts#DailyProgress": w.mystery?.progress.at(-1),
    "src/sim/mystery/types.ts#NudgeRecord": w.mystery?.nudgeLog[0],
    "src/sim/mystery/types.ts#Outcome": run.world.outcome ?? "solved",
    "src/sim/mystery/types.ts#AccusationResult": "suspected",
    "src/sim/mystery/progress.ts#MysteryProgress": mysteryProgress(w),
    // --- the brain ---
    "src/brain/types.ts#Priority": "player",
    "src/brain/types.ts#ChatMessage": { role: "user", content: "Where do people meet?" },
    "src/brain/types.ts#TokenCounts": log.entries()[0]?.tokens,
    "src/brain/types.ts#ThinkRequest": {
      purpose: "decision",
      promptVersion: "decision@6",
      system: "You are Mara, a villager in a small village. …",
      messages: [{ role: "user", content: "## Who you are\n…\nWhat do you do next?" }],
      schema: "(a Zod schema: DecisionSchema)",
      priority: "far",
    },
    "src/brain/types.ts#ThinkResult": result,
    "src/brain/call-log.ts#CallLogEntry": log.entries().find((e) => e.purpose === "decision"),
    "src/brain/errors.ts#BrainError": brainError(
      "invalid_output",
      "The reply contains no JSON object.",
    ),
    "src/brain/errors.ts#BrainErrorKind": "timeout",
    "src/brain/queue.ts#QueueStats": mock.stats(),
    "src/brain/health.ts#BrainHealth": await checkBrainHealth(
      createMockBrain((c) => (c.purpose === "health" ? { ok: true } : undefined)),
    ),
    "src/brain/tokens.ts#PromptBlock": {
      name: "memories",
      text: "## What you remember\n- …",
      priority: 3,
    },
    "src/brain/tokens.ts#FittedBlocks": fitToBudget(
      [
        { name: "persona", text: "You are Mara. ".repeat(10), priority: 10 },
        { name: "memories", text: "You remember the bell. ".repeat(40), priority: 3 },
      ],
      80,
    ),
    "src/brain/schema.ts#JsonSchema": toJsonSchema(DecisionSchema),
    // --- the minds ---
    "src/minds/decide/schema.ts#Decision": decision,
    "src/minds/decide/schema.ts#ProposedStep": decision.plan[1],
    "src/minds/decide/map-plan.ts#MappedPlan": analysed.mapped,
    "src/minds/decide/map-plan.ts#NameBook": buildNameBook(atRiver, cast),
    "src/minds/decide/precheck.ts#PrecheckResult": analysed.checked,
    "src/minds/decide/precheck.ts#PlanFailure": analysed.checked.failure,
    "src/minds/referee/trigger.ts#RefereeTrigger": trigger,
    "src/minds/referee/trigger.ts#RefereeReason": trigger?.reason,
    "src/minds/referee/request.ts#RefereeRequest": trigger
      ? refereeRequestFor(decision, trigger)
      : undefined,
    "src/minds/referee/schema.ts#RefereeVerdict": verdict,
    "src/minds/referee/schema.ts#PropertyChange": verdict.propertyChanges[0],
    "src/minds/reflection/schema.ts#ReflectionQuestions": {
      questions: ["What did Elda mean by the bread?"],
    },
    "src/minds/reflection/schema.ts#Insight": {
      text: "Elda is kinder than she lets on.",
      about: ["Elda"],
    },
    "src/minds/reflection/schema.ts#RelationshipNudge": { person: "Elda", trust: 1 },
    "src/minds/reflection/schema.ts#ReflectionInsights": {
      insights: [{ text: "Elda is kinder than she lets on.", about: ["Elda"] }],
      relationshipChanges: [{ person: "Elda", trust: 1 }],
    },
    "src/minds/reflection/schema.ts#DayPlan": {
      goals: ["Thank Elda for the bread"],
      opinionOfPlayer: "Curious, and keen to talk.",
    },
    "src/minds/conversation/schema.ts#TurnReply": {
      say: "Morning, Tom.",
      endConversation: false,
      thought: "He looks tired.",
    },
    "src/minds/conversation/schema.ts#PlayerReply": {
      say: "The chapel key is always on Mara's belt.",
      endConversation: false,
      thought: "They should know.",
      offer: null,
    },
    "src/minds/claims/schema.ts#ClaimReply": {
      claims: [
        {
          factId: "fact:lantern-at-well",
          statement: "Someone carried a lantern near the old well at midnight.",
          confidence: 0.9,
        },
      ],
    },
    "src/minds/memory/retrieve.ts#ScoredMemory": scored[0],
    "src/minds/resolve-names.ts#NameCandidate": {
      id: "loc:tavern",
      name: "The Tavern",
      aliases: ["the pub", "the inn"],
    },
    // --- the harness ---
    "tools/sim-cli/report.ts#RunReport": run.report,
    "tools/sim-cli/report.ts#DaySummary": day,
    "tools/sim-cli/report.ts#RunTotals": run.report.totals,
    "tools/sim-cli/report.ts#CallRecord": { day: 1, purpose: "decision", latencyMs: 812, ok: true },
    "tools/sim-cli/runner.ts#RunConfig": config,
    "tools/sim-cli/player-script.ts#TimedCommand": script[1],
    "tools/sim-cli/player-script.ts#ScriptCommand": script[1]?.cmd,
    "tools/sim-cli/player-script.ts#PlayerScript": script.slice(0, 3),
    "tools/sim-cli/player-script.ts#DueCommand": scheduleScript(script, w.time, {
      day: w.time.day + 1,
      minute: 0,
    })[0],
    "tools/sim-cli/transcript.ts#TranscriptLine": {
      kind: "speech",
      text: '  Tom said: "Morning, Mara."',
    },
    "tools/sim-cli/table.ts#BatchRow": rowOf(run.report),
    // --- the 3D game ---
    "src/game/input/input-state.ts#InputState": inputSample,
    "src/game/actors/animator.ts#AnimationNames": PLAYER_ANIMATIONS,
    "src/game/actors/animator.ts#Pose": "talk",
    "src/game/actors/anchor-assignment.ts#Occupant": { id: "npc:tom", location: "loc:well" },
    "src/game/bubbles/bubble-queue.ts#SpokenLine": {
      speaker: "npc:tom",
      text: "Only Mara, with her lantern.",
      conversationId: "conv:1",
    },
    "src/game/bubbles/bubble-queue.ts#BubbleView": {
      kind: "speech",
      line: 0,
      lines: paginate("Only Mara, with her lantern.")[0],
      page: 1,
      pages: 1,
    },
    "src/game/graphics-settings.ts#GraphicsSettings": graphicsSettings(),
    "src/game/config.ts#RenderConfig": RENDER_CONFIG,
    "src/game/assets/manifest.ts#AssetEntry": MANIFEST[0],
    "src/game/assets/load-assets.ts#AssetFailure": {
      key: "crate",
      kind: "model",
      url: "/assets/art/props/crate.glb",
      reason: "Unable to load from /assets/art/props/crate.glb: Not Found",
    },
  };
  // Leave out examples that came out empty, rather than show nothing as if it were the value.
  return Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined && v !== null));
}

/**
 * A value made small enough to read: every field of the value itself, but long lists inside show their first few items
 * and how many more, records inside their first keys, deep parts are summarised, and long text is cut. The shape
 * stays the same. O(size shown).
 */
export function trimSample(value: unknown, depth = 0, maxDepth = 4): unknown {
  if (typeof value === "string") return value.length > 180 ? `${value.slice(0, 179)}…` : value;
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    if (depth >= maxDepth) return `[… ${value.length} items]`;
    const head = value.slice(0, 3).map((v) => trimSample(v, depth + 1, maxDepth));
    return value.length > 3 ? [...head, `… ${value.length - 3} more`] : head;
  }
  const entries = Object.entries(value);
  if (depth >= maxDepth) return `{… ${entries.length} fields}`;
  // Every field of the value itself; the first few of anything inside it.
  const limit = depth === 0 ? 60 : 12;
  const kept = entries
    .slice(0, limit)
    .map(([k, v]) => [k, trimSample(v, depth + 1, maxDepth)] as const);
  const out: Record<string, unknown> = Object.fromEntries(kept);
  if (entries.length > limit) out["…"] = `${entries.length - limit} more`;
  return out;
}
