import type { ObjectId } from "@shared/ids";
import type { Brain } from "@brain/types";
import type { MindStepOptions } from "@minds/mind-loop";
import { runMindStepOn } from "@minds/mind-loop";
import { runConversationStepOn } from "@minds/conversation/turns";
import { runBackgroundWorkOn } from "@minds/reflection/reflect";
import type { ReflectionOptions } from "@minds/reflection/reflect";
import { beginPlayerSleep } from "@sim/player/sleep";
import { toTotalMinutes, type GameTime } from "@sim/clock";
import { queuedReflections } from "@sim/memory/reflection-jobs";
import { tick } from "@sim/scheduler";
import type { WorldRef } from "@minds/world-ref";
interface SleepOptions extends MindStepOptions, ReflectionOptions {
  readonly onAdvance?: (() => void) | undefined;
}
/** The same sim and model stages at10-minute stops, not an invented morning snapshot. */
export async function runSleepTransition(
  ref: WorldRef,
  brain: Brain,
  bed: ObjectId,
  options: SleepOptions,
): Promise<GameTime> {
  const check = () => {
    if (options.signal?.aborted) throw new Error("Sleep was interrupted.");
  };
  check();
  const started = beginPlayerSleep(ref.get(), bed);
  if (!started.ok) throw new Error(started.error);
  ref.set(started.value.world);
  options.onAdvance?.();
  const target = toTotalMinutes(started.value.until);
  while (toTotalMinutes(ref.get().time) < target) {
    check();
    const minutes = Math.min(10, target - toTotalMinutes(ref.get().time));
    ref.set(tick(ref.get(), minutes));
    await runMindStepOn(ref, brain, options);
    check();
    await runConversationStepOn(ref, brain, options);
    check();
    await runBackgroundWorkOn(ref, brain, { ...options, sleepTransition: true });
    check();
    options.onAdvance?.();
  }
  // Complete any remaining staged reflection after the final tick, even outside the normal night window.
  for (let pass = 0; queuedReflections(ref.get()).length > 0; pass++) {
    if (pass >= 3)
      throw new Error("Some villagers could not finish reflecting. The village is paused.");
    const before = queuedReflections(ref.get()).length;
    await runBackgroundWorkOn(ref, brain, { ...options, sleepTransition: true });
    check();
    if (queuedReflections(ref.get()).length >= before)
      throw new Error("Some villagers could not finish reflecting. The village is paused.");
  }
  options.onAdvance?.();
  return ref.get().time;
}
