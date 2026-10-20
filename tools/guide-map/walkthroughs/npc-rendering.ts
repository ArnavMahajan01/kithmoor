import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { STARTER_NPCS } from "@content/npcs";
import { locationId, type LocationId, type NpcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import { activityLook } from "@game/actors/activity-look";
import { assignAnchors } from "@game/actors/anchor-assignment";
import { createGameClock } from "@game/actors/game-clock";
import { createNpcMoveSync, type MovingBody } from "@game/actors/npc-move-sync";
import { createPathCache } from "@game/map/path-cache";
import type { Spot } from "@game/map/spawn-points";
import { createBubbleQueue } from "@game/bubbles/bubble-queue";
import type { Walkthroughs } from "./types";

// Phase 17 on a schematic village: two places 20 m apart with a corner between them, Tom walking from one to the
// other on the real timing, anchor, path-cache and bubble code. No GPU, no models, no DOM.

const SQUARE = locationId("loc:square");
const WELL = locationId("loc:well");
const TOM = "npc:tom" as NpcId;

function body(): MovingBody {
  const state = {
    position: new Vector3(),
    rotation: new Vector3(),
    alpha: 1,
    get opacity() {
      return state.alpha;
    },
    setOpacity(alpha: number) {
      state.alpha = alpha;
    },
  };
  return state;
}

const spot = (name: string, x: number, z: number): Spot => ({
  name,
  position: new Vector3(x, 0, z),
  facing: null,
});
const round = (v: Vector3) => v.asArray().map((n) => Math.round(n * 100) / 100);

export const NPC_RENDERING: Walkthroughs = {
  "17-npc-rendering/00-overview.md": {
    intro:
      "Tom walks from the square to the well on a schematic village: the real path cache, timing, pause, arrival, anchor and bubble code, without a GPU or a model call.",
    run() {
      const looks = STARTER_NPCS.map((npc) => `${npc.name}: ${npc.look?.modelKey ?? "none"}`);
      const sleeping = activityLook("sleeping");
      // A navmesh with a building in the way: every path turns at (10, 0) and has a doubled corner to drop.
      let asked = 0;
      const navmesh = {
        path: (a: Vector3, b: Vector3) => {
          asked += 1;
          return [a.clone(), new Vector3(10, 0, 0), new Vector3(10.05, 0, 0), b.clone()];
        },
        closestPoint: (p: Vector3) => p.clone(),
      };
      const paths = createPathCache(navmesh);
      const anchors = new Map<LocationId, Spot[]>([
        [SQUARE, [spot("anchor:square:1", 0, 0), spot("anchor:square:2", 2, 0)]],
        [WELL, [spot("anchor:well:1", 10, 10), spot("anchor:well:2", 12, 10)]],
      ]);
      const first = paths.between(anchors.get(SQUARE)![0]!, anchors.get(WELL)![0]!);
      const again = paths.between(anchors.get(SQUARE)![0]!, anchors.get(WELL)![0]!);
      const clock = createGameClock();
      clock.observe({ time: { day: 1, minute: 600 }, speed: 1, paused: false }, 0);
      const sync = createNpcMoveSync({
        places: {
          anchors,
          doors: new Map(),
          indoors: new Set(),
          centres: new Map(),
          north: new Vector3(0, 0, 1),
        },
        paths,
        navmesh,
      });
      const tom = body();
      const actor = {
        id: TOM,
        location: SQUARE,
        activity: "idle",
        walking: null,
        thinking: false,
        talking: false,
      };
      sync.add(actor, tom, clock.minutes(0));
      sync.update(0.1, clock.minutes(0), clock.rate, () => null);
      const moved: WorldEvent = {
        type: "moved",
        id: "evt:1" as WorldEvent["id"],
        time: { day: 1, minute: 600 },
        actorId: TOM,
        locationId: SQUARE,
        to: WELL,
        minutes: 10,
      };
      sync.events([moved], 600);
      sync.update(0.1, 605, 1, () => null);
      const halfway = round(tom.position);
      sync.update(0.1, 605, 0, () => null);
      const paused = round(tom.position);
      sync.update(0.1, 608, 1, () => null);
      sync.events(
        [
          {
            type: "arrived",
            id: "evt:2" as WorldEvent["id"],
            time: { day: 1, minute: 609 },
            actorId: TOM,
            locationId: WELL,
            from: SQUARE,
          },
        ],
        609,
      );
      const arrived = round(tom.position);
      const assigned = assignAnchors(
        [
          { id: "npc:tom" as NpcId, location: WELL },
          { id: "npc:elda" as NpcId, location: WELL },
          { id: "npc:mara" as NpcId, location: SQUARE },
        ],
        () => 2,
      );
      const bubbles = createBubbleQueue();
      bubbles.setThinking([TOM]);
      const thinking = bubbles.view(TOM);
      bubbles.say({
        speaker: TOM,
        conversationId: null,
        text: "I was down at the river all morning, and I never saw a soul go near the chapel door.",
      });
      const speech = bubbles.view(TOM);
      return [
        {
          title: "One model per villager",
          text: "Each profile names a model in the manifest; an activity's words give a pose and an icon.",
          code: [
            "src/game/actors/activity-look.ts#activityLook",
            "src/game/actors/npc-actor.ts#createNpcActor",
          ],
          show: JSON.stringify({ looks, sleeping }),
        },
        {
          title: "A path, asked once",
          text: "The navmesh's corners are kept short (the doubled corner merges); the same walk between anchors comes from the cache.",
          code: [
            "src/game/map/path-cache.ts#createPathCache",
            "src/game/map/paths.ts#simplifyCorners",
          ],
          show: JSON.stringify({
            corners: first.corners.map(round),
            length: first.length,
            sameObject: first === again,
            asked,
          }),
        },
        {
          title: "Walk on the sim's clock",
          text: "Tom set off at 10:00 for a 10-minute walk. At 10:05 the render clock is halfway through it, so he is 10 m along the 20 m path, at the corner.",
          code: [
            "src/game/actors/npc-move-sync.ts#createNpcMoveSync",
            "src/game/actors/game-clock.ts#createGameClock",
          ],
          show: JSON.stringify({ halfway }),
        },
        {
          title: "Pause holds",
          text: "With the game paused the clock stands still (rate 0): the same minute puts him in the same place, mid-step.",
          code: ["src/game/actors/game-clock.ts#createGameClock"],
          show: JSON.stringify({ paused }),
        },
        {
          title: "Arrive when the sim says",
          text: "The sim's `arrived` comes at 10:09 while he is still a little short: he is put on his anchor. The sim is always right.",
          code: ["src/game/actors/npc-move-sync.ts#createNpcMoveSync"],
          show: JSON.stringify({ arrived, walking: sync.isWalking(TOM) }),
        },
        {
          title: "Anchors in id order",
          text: "Villagers at one place take its anchors in id order, whatever order they came in. Indexes count from 0: at the well Elda takes anchor 1 (0) and Tom anchor 2 (1); Mara, alone at the square, anchor 1 there.",
          code: ["src/game/actors/anchor-assignment.ts#assignAnchors"],
          show: JSON.stringify(Object.fromEntries(assigned)),
        },
        {
          title: "Thinking, then speech",
          text: "While his model call waits Tom shows the thinking pill; his line replaces it, wrapped at 28 characters, 3 lines a page.",
          code: [
            "src/game/bubbles/bubble-queue.ts#createBubbleQueue",
            "src/game/bubbles/speech-text.ts#paginate",
          ],
          show: JSON.stringify({ thinking, speech }),
        },
      ];
    },
    questions: [
      {
        q: "What decides when a walking villager reaches the well?",
        options: [
          "The navmesh's walking speed",
          "The sim's `moved` time and minutes, read through the render clock",
          "How fast the walk animation plays",
        ],
        answer: 1,
        why: "The model stands at the fraction of its path that the clock is of the walk's time, so it arrives when the sim says, at any game speed.",
      },
      {
        q: "Three villagers arrive at a place with four anchors. Which gets anchor 1?",
        options: ["Whoever arrived first", "The lowest villager id", "A random one"],
        answer: 1,
        why: "assignAnchors sorts by id, so the same villagers always stand at the same anchors.",
      },
      {
        q: "What happens to a villager at the tavern?",
        options: [
          "They stand on its doorstep anchors",
          "They walk to its door and fade out",
          "They walk inside a tavern interior",
        ],
        answer: 1,
        why: "The tavern is indoors: villagers there go to its `door:` point and fade out (250); there are no interiors yet.",
      },
    ],
  },
};
