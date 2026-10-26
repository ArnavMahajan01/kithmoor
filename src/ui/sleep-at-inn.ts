import type { ObjectId } from "@shared/ids";
import { isSleepTime } from "@bridge/sleep-time";
import type { SimFeed } from "./sim-feed";
import { ui } from "./state";
let session = 0;
export function cancelSleepPresentation(): void {
  session++;
  ui.sleeping.value = false;
  ui.dayCard.value = null;
}
/** Bed interaction owns presentation only; the worker owns eligibility, time and every NPC stage. */
export async function sleepAtInn(feed: SimFeed, bed: ObjectId): Promise<void> {
  if (ui.sleeping.peek()) return;
  const snapshot = feed.snapshot.peek();
  if (!snapshot || !isSleepTime(snapshot.time)) {
    ui.toast("You can use the inn bed at night.");
    return;
  }
  if (!feed.sleep) {
    ui.toast("Resting is unavailable right now.", "warning");
    return;
  }
  const mine = ++session;
  ui.sleeping.value = true;
  try {
    if (!ui.reducedMotion.peek()) await new Promise((resolve) => setTimeout(resolve, 300));
    if (mine !== session) return;
    const time = await feed.sleep(bed);
    if (mine === session) ui.dayCard.value = time.day;
  } catch (error) {
    if (mine === session)
      ui.toast(
        error instanceof Error ? error.message : "The overnight rest could not finish.",
        "warning",
      );
  } finally {
    if (mine === session) ui.sleeping.value = false;
  }
}
