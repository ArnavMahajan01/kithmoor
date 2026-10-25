import { expect, it, vi } from "vitest";
import { createAudioManager } from "./audio-manager";

function backend() {
  let state: AudioContextState = "suspended";
  const gains: {
    gain: {
      value: number;
      cancelAndHoldAtTime: ReturnType<typeof vi.fn>;
      cancelScheduledValues: ReturnType<typeof vi.fn>;
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }[] = [];
  const sources: {
    buffer: AudioBuffer | null;
    loop: boolean;
    playbackRate: { value: number };
    onended: (() => void) | null;
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }[] = [];
  const context = {
    currentTime: 4,
    destination: {},
    get state() {
      return state;
    },
    createGain: () => {
      const gain = {
        value: 1,
        cancelAndHoldAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
        setValueAtTime: vi.fn((value: number) => {
          gain.value = value;
        }),
        linearRampToValueAtTime: vi.fn((value: number) => {
          gain.value = value;
        }),
      };
      const node = { gain, connect: vi.fn(), disconnect: vi.fn() };
      gains.push(node);
      return node;
    },
    createBufferSource: () => {
      const source = {
        buffer: null,
        loop: false,
        playbackRate: { value: 1 },
        onended: null,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      sources.push(source);
      return source;
    },
    resume: vi.fn(() => {
      state = "running";
      return Promise.resolve();
    }),
    decodeAudioData: vi.fn(() => Promise.resolve({ duration: 1 } as AudioBuffer)),
    close: vi.fn(() => {
      state = "closed";
      return Promise.resolve();
    }),
  };
  const createContext = vi.fn(() => context as unknown as AudioContext);
  return { context, gains, sources, createContext };
}

it("applies stored/live bus volumes, routes voices and disposes every owned resource", async () => {
  const b = backend(),
    manager = createAudioManager({ createContext: b.createContext });
  expect(manager.setVolumes({ musicVolume: 0.2, sfxVolume: 0.3, ambientVolume: 0.4 })).toBe(true);
  expect(b.createContext).not.toHaveBeenCalled();
  expect(await manager.resume()).toBe(true);
  expect(b.gains.map((node) => node.gain.value)).toEqual([1, 0.2, 0.3, 0.4]);
  manager.setVolumes({ musicVolume: 0.6, sfxVolume: 0.3, ambientVolume: 0 });
  expect(b.gains[1]!.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.6, 4.04);
  expect(b.gains[2]!.gain.linearRampToValueAtTime).not.toHaveBeenCalled();
  const buffer = await manager.decode(new ArrayBuffer(4));
  if (!buffer) throw new Error("No decoded buffer");
  const voice = manager.play(buffer, "music", { loop: true, rate: 1.25 });
  expect(b.sources[0]?.loop).toBe(true);
  expect(b.sources[0]?.playbackRate.value).toBe(1.25);
  expect(b.gains[4]?.connect).toHaveBeenCalledWith(b.gains[1]);
  voice?.setGain(0.5, 1);
  expect(b.gains[4]?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.5, 5);
  voice?.stop(2);
  manager.dispose();
  manager.dispose();
  expect(b.sources[0]?.stop).toHaveBeenLastCalledWith(4);
  expect(b.sources[0]?.disconnect).toHaveBeenCalledOnce();
  expect(b.gains.every((node) => node.disconnect.mock.calls.length === 1)).toBe(true);
  expect(b.context.close).toHaveBeenCalledOnce();
});

it("does not queue pre-gesture one-shots, permits suspended loops and rejects invalid volumes", () => {
  const b = backend(),
    manager = createAudioManager({ createContext: b.createContext });
  expect(manager.play({} as AudioBuffer, "sfx")).toBeNull();
  expect(b.sources).toHaveLength(0);
  const loop = manager.play({} as AudioBuffer, "ambient", { loop: true });
  expect(loop).not.toBeNull();
  expect(manager.setVolumes({ musicVolume: 2, sfxVolume: 0, ambientVolume: 0 })).toBe(false);
  manager.stopAll();
  expect(b.sources[0]?.disconnect).toHaveBeenCalledOnce();
  manager.dispose();
});

it("keeps the game usable when audio is unavailable", async () => {
  const manager = createAudioManager({
    createContext: () => {
      throw Error("No audio device");
    },
  });
  expect(await manager.resume()).toBe(false);
  expect(await manager.decode(new ArrayBuffer(0))).toBeNull();
  expect(manager.play({} as AudioBuffer, "sfx")).toBeNull();
  manager.dispose();
});
