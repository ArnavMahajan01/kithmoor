import { beginNewGame } from "./new-game";
import { createSpeechBlips } from "../audio/speech-blips";
import { createMusicAudio } from "../audio/music";
import { createAudioLibrary } from "../audio/audio-library";
import { createAmbientAudio } from "../audio/ambient";
import { audioAssetKey } from "../audio/assets";
import { DEFAULT_KEY_BINDINGS } from "@bridge/key-bindings";
import { applyBubbleAccessibility } from "../bubbles/bubble-accessibility";
import { configureEngine } from "../config";
import { createThoughtBubbles } from "../bubbles/thought-bubbles";
import { createNpcSelection } from "../interaction/npc-selection";
import { createObjectHover } from "../objects/object-hover";
import { createHeldItems } from "../objects/held-items";
import type { NpcId, ObjectId } from "@shared/ids";
import { createObjects, type Objects } from "../objects/objects";
import { createPlayerInteraction, type PlayerInteraction } from "../interaction/player-interaction";
import { createInteractHighlight } from "../interaction/interact-highlight";
import { createPlayerZoneSync } from "../actors/player-zone-sync";
import { MAX_MOVE_SECONDS } from "../actors/player-controller";
import { createMovementInput, isTextEntry } from "../input/movement-input";
import { createPlayerController } from "../actors/player-controller";
import { PREFABS } from "../map/prefab-files";
import { createPlayerActor, PLAYER_MODEL_KEY, type PlayerActor } from "../actors/player-actor";
import { createVillagers, type Villagers } from "../actors/villagers";
import { ALL_NPCS } from "@content/npcs";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Ready, SimClient } from "@bridge/sim-client";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import { createLayoutScene } from "../map/layout-scene";
import { decodeGround, type GroundData } from "../map/ground";
import { GROUND_HEIGHTS_KEY, GROUND_PAINT_KEY, readLayoutVillage } from "../map/layout-village";
import { addVillage, type VillageScene } from "../map/load-village";
import { addEnvironment } from "../look/environment";
import { addDayNight } from "../look/day-night";
import { addLighting } from "../look/lighting";
import { addLook } from "../look/post-processing";
import { createFollowCamera } from "../camera/follow-camera";
import { reducedMotion } from "../motion";
import type { Look } from "../look/post-processing";
import { readVillagePlaces, type VillagePlaces } from "../map/village-places";
import type { GameContext, GameState } from "./game-state";

// The world (specs 211, 215 and 219): starts the sim worker through the sim client, waits for `ready`, then builds the
// scene: a layout village (or legacy GLB) with checked places, a follow camera, wind/water and clock lighting, lit by the sun and sky fill with
// shadows and the post-processing look (spec 220, as the graphics settings allow). The village's named markers go on
// the services for the specs that read them. Spec 229 places the player at its spawn; phase 17 draws the villagers from snapshots and events (`createVillagers`). Everything is undone in `exit`: listeners removed,
// the worker stopped, every node this state made disposed and the village taken out of the scene.

/** What the world state holds while it runs. Lives on the state, never in a global (spec 215). */
export interface WorldServices {
  readonly sim: SimClient;
  readonly ready: Ready;
  /** The newest snapshot, or null before the first. Older ones are dropped (the `web-workers` skill). */
  readonly latest: RenderSnapshot | null;
  readonly snapshotCount: number;
  /** The village in the scene, with its markers by kind; null if no village model was loaded. */
  readonly village: VillageScene | null;
  /**
   * What the village's markers mean for the game (specs 221–225): the navmesh, which location a point is in, where
   * actors stand and where objects appear. Null without a village.
   */
  readonly places: VillagePlaces | null;
  readonly player: PlayerActor | null;
  /** The villagers on screen (phase 17); null without a village and its places. */
  readonly villagers: Villagers | null;
  readonly objects: Objects | null;
  readonly interaction: PlayerInteraction | null;
  setInputSuspended(suspended: boolean): void;
}

export interface WorldGameState extends GameState {
  /** Null until the sim is ready, and after exit. */
  readonly services: WorldServices | null;
}

/** The overview camera's frame when there is no village: 20 m around the origin, north = -Z. */
const NO_VILLAGE = {
  min: new Vector3(-10, 0, -10),
  max: new Vector3(10, 0, 10),
  north: new Vector3(0, 0, -1),
};

export function createWorldState(context: GameContext): WorldGameState {
  const systemMotion = reducedMotion();
  const motion = () => systemMotion() || (context.ui?.accessibility?.().reducedMotion ?? false);
  let services: WorldServices | null = null;
  let disposers: (() => void)[] = [];
  let session = 0;

  /** The village from its layout (spec 220d), or from a single `.glb` (spec 219), or null if neither was loaded. */
  function addVillageScene(): VillageScene | null {
    const { assets, scene } = context;
    const fromLayout = readLayoutVillage(assets, PREFABS);
    if (fromLayout?.ok) {
      const { layout, catalog } = fromLayout.value;
      let ground: GroundData | undefined;
      if (
        layout.ground &&
        assets.hasBinary(GROUND_HEIGHTS_KEY) &&
        assets.hasBinary(GROUND_PAINT_KEY)
      ) {
        const decoded = decodeGround(
          layout.ground,
          assets.binary(GROUND_HEIGHTS_KEY),
          assets.binary(GROUND_PAINT_KEY),
        );
        if (decoded.ok) ground = decoded.value;
        else context.logger.warn(`ground: ${decoded.error}`);
      }
      return createLayoutScene(scene, layout, {
        catalog,
        // Object hover must hit roofs/walls before the objects they conceal.
        pickable: true,
        models: (key) => (assets.hasModel(key) ? assets.model(key) : undefined),
        scatterDensity: context.settings.grassDensity,
        ...(ground ? { ground } : {}),
      }).village;
    }
    if (fromLayout) for (const problem of fromLayout.error) context.logger.warn(problem);
    return assets.hasModel("village") ? addVillage(assets.model("village")) : null;
  }

  /** The scene and its village; the village is null when no village was loaded (tests). */
  function buildScene() {
    const { scene } = context;
    const village = addVillageScene();
    if (village) {
      disposers.push(() => village.remove());
      for (const problem of village.problems) context.logger.warn(`village: ${problem}`);
    }
    // Spec 220: the sun, the sky fill and shadows, then the post-processing, each as the graphics settings say.
    const ground = village
      ? village.markers.nav.flatMap(({ node }) => (node instanceof AbstractMesh ? [node] : []))
      : [];
    const lighting = addLighting(scene, {
      north: village?.north ?? NO_VILLAGE.north,
      shadows: context.settings.shadows,
      casters: village?.casters ?? [],
      receivers: [...(village?.scenery ?? []), ...ground],
    });
    disposers.push(() => lighting.dispose());
    village?.freezeMaterials();
    return { village, lighting, ground };
  }

  return {
    name: "world",
    get services() {
      return services;
    },
    async enter() {
      configureEngine(context.engine, context.settings);
      const mine = ++session;
      const sim = context.createSimClient();
      disposers.push(() => sim.stop());
      let latest: RenderSnapshot | null = null;
      let snapshotCount = 0;
      disposers.push(
        sim.onSnapshot((snapshot) => {
          latest = snapshot;
          snapshotCount += 1;
          if (snapshotCount === 1) context.logger.info(`first snapshot: day ${snapshot.time.day}`);
        }),
        sim.onError((error) => context.logger.warn(`sim: ${error.message}`)),
      );

      const soundLibrary = context.audio
        ? createAudioLibrary(
            context.audio,
            (id) => context.assets.audio(audioAssetKey(id)),
            context.logger,
          )
        : null;
      if (soundLibrary) disposers.push(() => soundLibrary.dispose());
      const ambience =
        context.audio && soundLibrary ? createAmbientAudio(context.audio, soundLibrary.load) : null;
      if (ambience)
        disposers.push(
          () => ambience.dispose(),
          sim.onSnapshot((snapshot) => ambience.snapshot(snapshot)),
        );
      const music =
        context.audio && soundLibrary ? createMusicAudio(context.audio, soundLibrary.load) : null;
      if (music)
        disposers.push(
          () => music.dispose(),
          sim.onSnapshot((snapshot) => music.snapshot(snapshot)),
        );
      const speechAudio =
        context.audio && soundLibrary
          ? createSpeechBlips(context.audio, soundLibrary.load, ALL_NPCS, () => performance.now())
          : undefined;
      if (speechAudio) disposers.push(() => speechAudio.dispose());
      const ready = await sim.start(context.start);
      if (mine !== session) return; // exited while the worker was starting
      const loadSlot = context.pendingLoad;
      context.pendingLoad = undefined;
      const introPremise =
        context.startAtTitle && !loadSlot && context.ui?.setArrivalIntro ? ready.premise : null;
      if (loadSlot || introPremise) sim.pause();
      context.ui?.setSimClient(sim, ready);
      context.ui?.setGameActions?.({
        newGame: (seed) => beginNewGame(context, seed ?? context.start.seed),
        finishIntro: () => {
          if (mine !== session) return;
          context.ui?.setArrivalIntro?.(null);
          sim.resume();
        },
        title: () => {
          void context.go("title");
        },
      });
      disposers.push(() => context.ui?.setGameActions?.(null));
      disposers.push(() => context.ui?.setArrivalIntro?.(null));
      disposers.push(() => context.ui?.setSimClient(null));
      context.logger.info(
        `sim ready: seed ${ready.seed}, ${ready.people.length} villagers, model ${ready.model}`,
      );
      const { village, lighting, ground } = buildScene();
      const places = village ? await readVillagePlaces(context, village) : null;
      if (mine !== session) {
        places?.dispose();
        return;
      }
      if (places) disposers.push(() => places.dispose());
      const player =
        places?.navmesh && village && context.assets.hasModel(PLAYER_MODEL_KEY)
          ? createPlayerActor({
              assets: context.assets,
              spawn: places.spawns.playerStart,
              north: village.north,
              navmesh: places.navmesh,
              shadows: lighting.shadows,
            })
          : null;
      if (player) disposers.push(() => player.dispose());
      let look: Look | undefined = undefined;
      const follow = createFollowCamera(context.scene, {
        bounds: village ? { ...village.bounds, north: village.north } : NO_VILLAGE,
        target: () => player?.position ?? places?.spawns.playerStart.position ?? Vector3.Zero(),
        reducedMotion: motion,
        onDistance: (metres) => look?.setFocus(metres),
      });
      const interaction = player
        ? createPlayerInteraction({ position: player.position, yaw: () => player.root.rotation.y })
        : null;
      if (interaction) disposers.push(() => interaction.dispose());
      if (interaction) {
        const target = () => {
          interaction.update();
          const selected = interaction.selected;
          if (!selected) return null;
          return selected.kind === "npc"
            ? { kind: "npc" as const, targetId: selected.id as NpcId }
            : { kind: "object" as const, targetId: selected.id as ObjectId };
        };
        context.ui?.setWorldInteraction?.({
          selected: target,
          request: () => interaction.request(),
          onInteract: (listener) =>
            interaction.onInteract(() => {
              const selected = target();
              if (selected) listener(selected);
            }),
        });
        disposers.push(() => context.ui?.setWorldInteraction?.(null));
      }

      const objects = places
        ? createObjects({
            scene: context.scene,
            assets: context.assets,
            points: places.objects,
            settings: context.settings,
            reducedMotion: motion,
            interaction,
            shadows: lighting.shadows,
          })
        : null;
      if (objects) {
        disposers.push(
          () => objects.dispose(),
          sim.onSnapshot((snapshot) => objects.snapshot(snapshot)),
        );
        if (latest) objects.snapshot(latest);
        const observer = context.scene.onBeforeRenderObservable.add(() => objects.update());
        disposers.push(() => context.scene.onBeforeRenderObservable.remove(observer));
      }
      // Phase 17: villagers drawn from snapshots and events, walking where the sim sends them, with bubbles over them.
      const villagers =
        places && village
          ? createVillagers({
              speechAudio,
              bubblePreferences: context.ui?.gamePreferences
                ? () => context.ui!.gamePreferences!()
                : undefined,
              scene: context.scene,
              assets: context.assets,
              logger: context.logger,
              overlay: context.overlay ?? null,
              camera: () => context.scene.activeCamera,
              places,
              north: village.north,
              shadows: lighting.shadows,
              people: ready.people,
              profiles: ALL_NPCS,
              player: () => player?.position ?? null,
              interaction,
              reducedMotion: motion,
              now: () => performance.now(),
            })
          : null;
      if (villagers) {
        disposers.push(() => villagers.dispose());
        const selection = createNpcSelection(context.scene, villagers.actors, (id) =>
          context.ui?.selectNpc?.(id),
        );
        disposers.push(selection);
        if (latest) villagers.snapshot(latest);
        const observer = context.scene.onBeforeRenderObservable.add(() =>
          villagers.update(Math.min(0.25, Math.max(0, context.engine.getDeltaTime() / 1000))),
        );
        disposers.push(
          sim.onSnapshot((snapshot) => villagers.snapshot(snapshot)),
          sim.onLoaded((snapshot) => villagers.reset(snapshot)),
          sim.onEvents((events) => villagers.events(events)),
          sim.onThinking((ids) => villagers.thinking(ids)),
          () => context.scene.onBeforeRenderObservable.remove(observer),
        );
      }
      if (villagers?.layer) {
        const thoughts = createThoughtBubbles({
          layer: villagers.layer,
          actors: villagers.actors,
          enabled: () => context.ui?.inspectorOpen?.() ?? false,
          now: () => performance.now(),
        });
        const observer = context.scene.onBeforeRenderObservable.add(() => thoughts.update());
        disposers.push(
          () => thoughts.dispose(),
          sim.onEvents((events) => thoughts.events(events)),
          () => context.scene.onBeforeRenderObservable.remove(observer),
        );
      }
      const actorModels = new Map(
        ALL_NPCS.map((profile) => [profile.id, profile.look?.modelKey ?? ""]),
      );
      const held = createHeldItems({
        scene: context.scene,
        assets: context.assets,
        settings: context.settings,
        layer: villagers?.layer ?? null,
        reducedMotion: motion,
        actor: (id) => {
          if (id === "player")
            return player ? { ...player, modelKey: PLAYER_MODEL_KEY, opacity: 1 } : undefined;
          const actor = villagers?.actors.get(id as NpcId);
          return actor ? { ...actor, modelKey: actorModels.get(id as NpcId) ?? "" } : undefined;
        },
      });
      if (latest) held.snapshot(latest);
      const heldObserver = context.scene.onBeforeRenderObservable.add(() => {
        held.update();
        const preferences = context.ui?.accessibility?.();
        if (preferences && villagers?.layer)
          applyBubbleAccessibility(villagers.layer.element, {
            ...preferences,
            reducedMotion: motion(),
          });
      });
      disposers.push(
        () => held.dispose(),
        sim.onSnapshot((snapshot) => held.snapshot(snapshot)),
        () => context.scene.onBeforeRenderObservable.remove(heldObserver),
      );
      if (objects) {
        const hover = createObjectHover(context.scene, objects.models, villagers?.layer ?? null);
        const observer = context.scene.onBeforeRenderObservable.add(() => {
          hover.update();
          villagers?.layer?.update();
        });
        disposers.push(
          () => hover.dispose(),
          () => context.scene.onBeforeRenderObservable.remove(observer),
        );
      }
      const highlight = interaction ? createInteractHighlight(context.scene, motion) : null;
      if (highlight) disposers.push(() => highlight.dispose());
      // The overlay (a text field with focus, an open modal) keeps the movement keys; so does any other text field.
      const input = player
        ? createMovementInput({
            keyBindings: () => context.ui?.keyBindings?.() ?? DEFAULT_KEY_BINDINGS,
            textFocused: () =>
              (context.ui?.inputBlocked() ?? false) ||
              isTextEntry(globalThis.document?.activeElement),
          })
        : null;
      if (input) disposers.push(() => input.dispose());
      if (player && input && places?.navmesh) {
        const controller = createPlayerController({
          player,
          camera: follow.camera,
          navmesh: places.navmesh,
        });
        const zoneSync = createPlayerZoneSync(places.zones, (locationId) =>
          sim.send({ type: "setPlayerLocation", locationId }),
        );
        zoneSync.update(player.position, 0);
        disposers.push(
          sim.onLoaded((snapshot) => {
            const location = snapshot.player.location;
            const point =
              places.spawns.anchors.get(location)?.[0]?.position ??
              places.zones.find((zone) => zone.locationId === location)?.centre;
            if (point) player.position.copyFrom(places.navmesh?.closestPoint(point, 4) ?? point);
            player.update(0, 0);
            zoneSync.reset(location);
          }),
        );
        const observer = context.scene.onBeforeRenderObservable.add(() => {
          const dt = Math.min(MAX_MOVE_SECONDS, Math.max(0, context.engine.getDeltaTime() / 1000));
          const state = input.read();
          controller.update(dt, state);
          zoneSync.update(player.position, dt);
          interaction?.update();
          if (state.interact) interaction?.request();
          highlight?.update(dt, interaction?.selected ?? null);
        });
        disposers.push(() => context.scene.onBeforeRenderObservable.remove(observer));
      }
      context.scene.activeCamera = follow.camera;
      disposers.push(() => follow.dispose());
      look = addLook(
        context.scene,
        follow.camera,
        context.settings,
        Vector3.Distance(follow.camera.position, follow.camera.getTarget()),
      );
      disposers.push(() => look?.dispose());
      if (village) {
        const layout = readLayoutVillage(context.assets, PREFABS);
        const descriptor = layout?.ok ? layout.value.layout.ground : undefined;
        const decoded =
          descriptor && context.assets.hasBinary(GROUND_HEIGHTS_KEY)
            ? decodeGround(
                descriptor,
                context.assets.binary(GROUND_HEIGHTS_KEY),
                context.assets.binary(GROUND_PAINT_KEY),
              )
            : undefined;
        const environment = addEnvironment(context.scene, village, {
          settings: context.settings,
          navmesh: places?.navmesh ?? null,
          ...(descriptor && decoded?.ok ? { ground: { descriptor, data: decoded.value } } : {}),
          paths: layout?.ok ? layout.value.layout.paths : [],
          water: layout?.ok ? layout.value.layout.water : [],
          reducedMotion: motion,
        });
        disposers.push(() => environment.dispose());
        const daylight = addDayNight(context.scene, lighting, {
          minute: () => latest?.time.minute ?? 480,
          north: village.north,
          meshes: [...village.scenery, ...ground],
          reducedMotion: motion,
          linearSky: context.settings.postProcessing,
          onNight: (amount) => look?.setNight(amount),
        });
        disposers.push(() => daylight.dispose());
      }
      services = {
        sim,
        ready,
        village,
        places,
        player,
        villagers,
        objects,
        interaction,
        setInputSuspended: (suspended) => input?.setSuspended(suspended),
        get latest() {
          return latest;
        },
        get snapshotCount() {
          return snapshotCount;
        },
      };
      if (introPremise) context.ui?.setArrivalIntro?.(introPremise);
      if (loadSlot) {
        try {
          await sim.load(loadSlot);
          if (mine === session) sim.resume();
        } catch (error) {
          context.logger.error("Continue failed", error);
          context.ui?.setTitleError?.(
            "That saved game could not be opened. Please choose another game.",
          );
          void context.go("title");
        }
      }
    },
    exit() {
      session += 1;
      services = null;
      const undo = disposers;
      disposers = [];
      for (const dispose of undo.reverse()) dispose();
    },
  };
}
