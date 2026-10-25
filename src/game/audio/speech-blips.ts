import type { NpcId } from "@shared/ids";
import type { NpcProfile } from "@sim/npc-profile";
import type { BubbleView } from "../bubbles/bubble-queue";
import type { AudioManager } from "./audio-manager";
import type { AudioClipId } from "./assets";

export interface SpeechBlips {
  update(id: NpcId, view: BubbleView | null, visible: boolean): void;
  reset(): void;
  dispose(): void;
}

/** At most one short pitched cue per120ms per NPC, only when new nonspace bubble text appears. No TTS. */
export function createSpeechBlips(
  audio: AudioManager,
  load: (id: AudioClipId) => Promise<AudioBuffer | null>,
  profiles: readonly NpcProfile[],
  now: () => number,
): SpeechBlips {
  const pitches = new Map(profiles.map((profile) => [profile.id, profile.voicePitch ?? 1]));
  const cursors = new Map<NpcId, { line: number; page: number; text: string }>();
  const lastPlayed = new Map<NpcId, number>();
  let buffer: AudioBuffer | null = null,
    disposed = false;
  void load("speech-blip")
    .then((value) => {
      if (!disposed) buffer = value;
    })
    .catch(() => {});
  return {
    update(id, view, visible) {
      if (disposed) return;
      if (view?.kind !== "speech") {
        cursors.delete(id);
        return;
      }
      const text = view.lines.join("\n"),
        previous = cursors.get(id);
      const samePage = previous?.line === view.line && previous.page === view.page;
      const added =
        samePage && text.startsWith(previous.text) ? text.slice(previous.text.length) : text;
      const time = now(),
        last = lastPlayed.get(id) ?? -Infinity;
      const play = visible && buffer !== null && /\S/u.test(added) && time - last >= 120;
      cursors.set(id, { line: view.line, page: view.page, text });
      if (play && buffer) {
        lastPlayed.set(id, time);
        audio.play(buffer, "sfx", { gain: 0.15, rate: pitches.get(id) ?? 1 });
      }
    },
    reset() {
      cursors.clear();
      lastPlayed.clear();
    },
    dispose() {
      disposed = true;
      buffer = null;
      cursors.clear();
      lastPlayed.clear();
    },
  };
}
