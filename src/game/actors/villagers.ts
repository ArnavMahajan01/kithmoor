import type { SpeechBlips } from "../audio/speech-blips";
import type { GamePreferences } from "@bridge/game-preferences";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLines } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { RenderActor, RenderSnapshot } from "@bridge/render-snapshot";
import { starterLocations } from "@content/locations";
import type { LocationId, NpcId } from "@shared/ids";
import type { Logger } from "@shared/logger";
import type { WorldEvent } from "@sim/events";
import type { NpcProfile } from "@sim/npc-profile";
import type { AssetStore } from "../assets/asset-store";
import { createBubbleLayer, type BubbleLayer } from "../bubbles/bubble-layer";
import { createBubbleQueue, type BubbleQueue } from "../bubbles/bubble-queue";
import {
  createVillagerBubbles,
  pointerOver,
  type VillagerBubbles,
} from "../bubbles/villager-bubbles";
import { INTERACT_RADIUS, type PlayerInteraction } from "../interaction/player-interaction";
import { createPathCache, type PathCache } from "../map/path-cache";
import { findPath, type WalkPath } from "../map/paths";
import type { VillagePlaces } from "../map/village-places";
import { activityLook } from "./activity-look";
import { createGameClock, type GameClock } from "./game-clock";
import { createNpcActor, HEAD_HEIGHT, type NpcActor } from "./npc-actor";
import { createNpcMoveSync, type MovingBody, type NpcMoveSync } from "./npc-move-sync";

// The villagers on screen (phase 17). The world state hands this snapshots and event batches from the sim client; it
// keeps one model per villager (238), walks them where the sim sends them (239–241, 243, 250), plays the clip for what
// they do (242), and pins bubbles, activity icons and name labels over them (244–249). The render-side game clock
// follows the snapshots' time, speed and pause, so walks and clips stop when the game pauses (251). Nothing here
// changes the world: it only reads what the sim sends (invariant 7).

/** Speech is shown only for villagers this close to the player, in metres (246). */
export const HEARING_METRES = 15;

export interface Villagers {
  readonly actors: ReadonlyMap<NpcId, NpcActor>;
  readonly moves: NpcMoveSync;
  readonly bubbles: BubbleQueue;
  readonly clock: GameClock;
  readonly paths: PathCache;
  readonly layer: BubbleLayer | null;
  snapshot(snapshot: RenderSnapshot): void;
  reset(snapshot: RenderSnapshot): void;
  events(events: readonly WorldEvent[]): void;
  /** Who waits on a model call (the sim client's thinking set). */
  thinking(ids: readonly NpcId[]): void;
  /** Moves, animates and pins everything for one frame. O(N log C) for N villagers. */
  update(dtSeconds: number): void;
  /** Whether a villager's name label shows now. */
  labelShown(id: NpcId): boolean;
  dispose(): void;
}

/** Dev-only debug lines: `?paths` draws every walk; `?paths=river,chapel` also the path between those places. */
function debugPaths(): { all: boolean; between: [string, string] | null } {
  if (!import.meta.env.DEV) return { all: false, between: null };
  const value = new URLSearchParams(globalThis.location?.search ?? "").get("paths");
  if (value === null) return { all: false, between: null };
  const [a, b] = value.split(",");
  return { all: true, between: a && b ? [a, b] : null };
}

export function createVillagers(options: {
  readonly speechAudio?: SpeechBlips | undefined;
  readonly bubblePreferences?:
    (() => Pick<GamePreferences, "textSpeed" | "bubbleDuration">) | undefined;
  readonly scene: Scene;
  readonly assets: AssetStore;
  readonly logger: Logger;
  /** The element over the canvas for bubbles; null in tests without a DOM. */
  readonly overlay: HTMLElement | null;
  readonly camera: () => Camera | null;
  readonly places: VillagePlaces;
  readonly north: Vector3;
  readonly shadows: ShadowGenerator | null;
  readonly people: readonly { readonly id: NpcId; readonly name: string }[];
  readonly profiles: readonly NpcProfile[];
  /** The player's feet, or null with no player. */
  readonly player: () => Vector3 | null;
  readonly interaction: PlayerInteraction | null;
  readonly reducedMotion: () => boolean;
  /** Real time in milliseconds. */
  readonly now: () => number;
}): Villagers {
  const { scene, assets, logger, places, shadows } = options;
  const looks = new Map(options.profiles.map((profile) => [profile.id, profile.look]));
  const names = new Map(options.people.map((person) => [person.id, person.name]));
  const clock = createGameClock();
  const paths = createPathCache(places.navmesh ?? { path: () => [], closestPoint: () => null });
  const indoors = new Set<LocationId>(starterLocations.filter((l) => l.indoors).map((l) => l.id));
  const bubbles = createBubbleQueue(options.bubblePreferences);
  const moves = createNpcMoveSync({
    places: {
      anchors: places.spawns.anchors,
      doors: places.spawns.doors,
      indoors,
      centres: new Map(places.zones.map((zone) => [zone.locationId, zone.centre])),
      north: options.north,
    },
    paths,
    navmesh: places.navmesh,
    keepVisible: (id) => bubbles.speaking(id),
  });
  const canvas = scene.getEngine().getRenderingCanvas();
  const layer =
    options.overlay && typeof document !== "undefined"
      ? createBubbleLayer({ overlay: options.overlay, scene, camera: options.camera })
      : null;
  const actors = new Map<NpcId, NpcActor>();
  const pins = new Map<NpcId, VillagerBubbles>();
  const latest = new Map<NpcId, RenderActor>();
  const unregister: (() => void)[] = [];
  const labels = new Set<NpcId>();
  const debug = debugPaths();
  const lines = new Map<NpcId, { path: WalkPath; mesh: LinesMesh }>();
  let pointer: { x: number; y: number } | null = null;
  const onPointerMove = (event: PointerEvent) => {
    const rect = layer?.element.getBoundingClientRect();
    pointer = rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : null;
  };
  const onPointerLeave = () => {
    pointer = null;
  };
  canvas?.addEventListener("pointermove", onPointerMove);
  canvas?.addEventListener("pointerleave", onPointerLeave);

  function lineFor(path: WalkPath, name: string): LinesMesh {
    const mesh = CreateLines(
      name,
      { points: path.corners.map((p) => p.add(new Vector3(0, 0.12, 0))) },
      scene,
    );
    mesh.color = Color3.FromHexString("#ffbf3c");
    mesh.isPickable = false;
    return mesh;
  }

  if (debug.between && places.navmesh) {
    const [a, b] = debug.between;
    const from = places.spawns.anchors.get(`loc:${a}` as LocationId)?.[0];
    const to = places.spawns.anchors.get(`loc:${b}` as LocationId)?.[0];
    if (from && to) {
      const mesh = lineFor(
        findPath(places.navmesh, from.position, to.position),
        `debug-path:${a}-${b}`,
      );
      unregister.push(() => mesh.dispose());
    } else logger.warn(`?paths=${a},${b}: no anchors for those places`);
  }

  function addVillager(actor: RenderActor) {
    const look = looks.get(actor.id);
    if (!look) return;
    if (!assets.hasModel(look.modelKey)) {
      logger.warn(`${actor.id}: model ${look.modelKey} isn't loaded; not drawn`);
      looks.delete(actor.id);
      return;
    }
    const model = createNpcActor({
      id: actor.id,
      assets,
      look,
      position: Vector3.Zero(),
      yaw: 0,
      shadows,
    });
    actors.set(actor.id, model);
    const body: MovingBody = {
      position: model.position,
      rotation: model.root.rotation,
      get opacity() {
        return model.opacity;
      },
      setOpacity: (alpha) => model.setOpacity(alpha),
    };
    moves.add(actor, body, clock.minutes(options.now()));
    if (layer)
      pins.set(
        actor.id,
        createVillagerBubbles({
          layer,
          name: names.get(actor.id) ?? actor.id,
          feet: () => model.position,
          headHeight: HEAD_HEIGHT,
        }),
      );
    if (options.interaction)
      unregister.push(
        options.interaction.register({
          id: actor.id,
          kind: "npc",
          position: () => model.position,
          markerPosition: () => model.position.add(new Vector3(0, HEAD_HEIGHT + 0.35, 0)),
          enabled: () => model.opacity > 0.5,
        }),
      );
  }

  /** Who is near enough to hear the player see their speech. */
  function inEarshot(id: NpcId): boolean {
    const player = options.player();
    const model = actors.get(id);
    if (!player || !model) return Boolean(model);
    return Vector3.Distance(player, model.position) <= HEARING_METRES;
  }

  function lookAt(id: string): Vector3 | null {
    if (id === "player") return options.player();
    return actors.get(id as NpcId)?.position ?? null;
  }

  function updateDebugLine(id: NpcId) {
    const path = moves.pathOf(id);
    const line = lines.get(id);
    if (line?.path === path) return;
    line?.mesh.dispose();
    lines.delete(id);
    if (path) lines.set(id, { path, mesh: lineFor(path, `debug-walk:${id}`) });
  }

  return {
    actors,
    moves,
    bubbles,
    clock,
    paths,
    layer,
    reset(snapshot) {
      clock.reset(snapshot, options.now());
      paths.clear();
      bubbles.clear();
      options.speechAudio?.reset();
      latest.clear();
      const minute = clock.minutes(options.now());
      for (const actor of snapshot.actors) {
        latest.set(actor.id, actor);
        if (!actors.has(actor.id) && looks.has(actor.id)) addVillager(actor);
      }
      moves.reset(snapshot.actors, minute);
      bubbles.setThinking(
        snapshot.actors.filter((actor) => actor.thinking).map((actor) => actor.id),
      );
    },
    snapshot(snapshot) {
      clock.observe(snapshot, options.now());
      const minute = clock.minutes(options.now());
      for (const actor of snapshot.actors) {
        latest.set(actor.id, actor);
        if (!actors.has(actor.id) && looks.has(actor.id)) addVillager(actor);
      }
      moves.snapshot(snapshot.actors, minute);
      bubbles.setThinking(
        snapshot.actors.filter((actor) => actor.thinking).map((actor) => actor.id),
      );
    },
    events(events) {
      moves.events(events, clock.minutes(options.now()));
      for (const event of events) {
        if (event.type !== "said" || !actors.has(event.actorId as NpcId)) continue;
        const speaker = event.actorId as NpcId;
        if (!inEarshot(speaker)) continue;
        bubbles.say({ speaker, text: event.text, conversationId: event.conversationId ?? null });
      }
    },
    thinking(ids) {
      bubbles.setThinking(ids);
    },
    update(dtSeconds) {
      const dt = Math.max(0, dtSeconds);
      const minute = clock.minutes(options.now());
      const running = clock.rate > 0;
      moves.update(dt, minute, clock.rate, lookAt);
      bubbles.update(dt);
      const player = options.player();
      const selected = options.interaction?.selected?.id ?? null;
      layer?.setStill(options.reducedMotion());
      for (const [id, model] of actors) {
        const actor = latest.get(id);
        const look = activityLook(actor?.activity ?? "");
        const walking = moves.isWalking(id);
        if (model.animator) {
          model.animator.setTimeScale(running ? 1 : 0);
          model.animator.setPose(bubbles.speaking(id) ? "talk" : (look.pose ?? "idle"));
          model.animator.update(dt, moves.speedOf(id));
        }
        if (debug.all) updateDebugLine(id);
        const pin = pins.get(id);
        if (!pin) continue;
        const near = player !== null && Vector3.Distance(player, model.position) <= INTERACT_RADIUS;
        const label = near || selected === id || pointerOver(pin.screen, pointer);
        if (label) labels.add(id);
        else labels.delete(id);
        const bubble = bubbles.view(id);
        pin.show({
          bubble,
          // The icon makes way for speech: beside a wide bubble it would sit nearer a neighbour's head than this one's.
          icon: walking || bubble?.kind === "speech" ? null : (look.icon ?? null),
          label,
          visible: model.opacity > 0.05,
        });
      }
      layer?.update();
      if (options.speechAudio)
        for (const [id, model] of actors) {
          options.speechAudio.update(
            id,
            bubbles.view(id),
            model.opacity > 0.05 && inEarshot(id) && pins.get(id)?.screen != null,
          );
        }
      // Animated villagers must refresh the otherwise cached sun shadow map (as the player does).
      if (actors.size > 0) shadows?.getShadowMap()?.resetRefreshCounter();
    },
    labelShown(id) {
      return labels.has(id);
    },
    dispose() {
      canvas?.removeEventListener("pointermove", onPointerMove);
      canvas?.removeEventListener("pointerleave", onPointerLeave);
      for (const undo of unregister) undo();
      for (const line of lines.values()) line.mesh.dispose();
      lines.clear();
      for (const pin of pins.values()) pin.dispose();
      pins.clear();
      layer?.dispose();
      for (const model of actors.values()) model.dispose();
      actors.clear();
      paths.clear();
    },
  };
}
