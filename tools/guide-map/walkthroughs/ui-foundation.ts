// Walkthroughs for the 19-ui-foundation guides: the real overlay store, scale and sim feed (the feed fed by the real
// worker host through the real sim client, in this thread), and the real component functions called directly.

import { createMockBrain } from "@brain/adapters/mock";
import { locationId } from "@shared/ids";
import { createLogger } from "@shared/logger";
import { createWorkerHost, STEP_MS } from "@bridge/worker-host";
import { createSimClient, type WorkerLike } from "@bridge/sim-client";
import { Button } from "@ui/components/button";
import { Panel } from "@ui/components/panel";
import { tabTarget, trapTarget } from "@ui/components/keyboard";
import { createSimFeed } from "@ui/sim-feed";
import { createUiStore } from "@ui/state";
import { uiScaleFor } from "@ui/styles/scale";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

const quiet = createLogger("walkthrough", { sink: () => {} });
const STEPS_PER_MINUTE = 1000 / STEP_MS;

/** The class list a component put on its root element. */
const classOf = (vnode: unknown): string =>
  String((vnode as { props?: { class?: string } }).props?.class ?? "");

export const UI_FOUNDATION: Walkthroughs = {
  "19-ui-foundation/00-overview.md": {
    intro:
      "A window, a store and a running village: how big the overlay is, what it remembers, and how it learns that the player moved.",
    async run() {
      // The real worker host in this thread, the real sim client in front of it, and the overlay's feed on the client.
      const inProcess: WorkerLike = {
        onmessage: null,
        onerror: null,
        onmessageerror: null,
        postMessage: (message) => host.receive(structuredClone(message)),
        terminate: () => {},
      };
      const host = createWorkerHost({
        post: (message) =>
          inProcess.onmessage?.({ data: structuredClone(message) } as MessageEvent),
        createBrain: () => ({ brain: createMockBrain(() => undefined), model: "mock" }),
        logger: quiet,
      });
      const sim = createSimClient({ createWorker: () => inProcess, logger: quiet });
      await sim.start({ seed: 42, mystery: "stolen-relic" });
      const feed = createSimFeed(sim);
      const first = feed.snapshot.value;

      const store = createUiStore();
      store.open("inventory");
      store.toggle("inventory");
      const opened = store.openPanel.value;
      const messages = ["Mara waves", "A clue", "A rumour", "The bell", "Tom is back"];
      const ids = messages.map((m) => store.toast(m));
      const shown = store.toasts.value.map((t) => t.message);
      store.dismissToast(ids[0] ?? 0);
      const afterDismiss = store.toasts.value.map((t) => t.message);
      store.setFocusInText(true);
      const blocked = store.inputBlocked();

      feed.send({ type: "setPlayerLocation", locationId: locationId("loc:well") });
      for (let i = 0; i < STEPS_PER_MINUTE; i += 1) host.step();
      const after = feed.snapshot.value;
      feed.dispose();
      sim.stop();

      return [
        {
          title: "One scale for the whole overlay",
          text: "Every size is `calc(N * var(--u))`, and `--u` is one pixel times `--ui-scale`. The scale follows the smaller side of the window (1 at 1280 × 720) times the player's text size, kept between 0.85 and 1.5.",
          code: ["src/ui/styles/scale.ts#uiScaleFor"],
          show: lines(
            `1280 x 720             -> ${uiScaleFor(1280, 720)}`,
            `1920 x 1080            -> ${uiScaleFor(1920, 1080)}`,
            `1280 x 720, text 140%  -> ${uiScaleFor(1280, 720, 1.4)}`,
            `a tiny window          -> ${uiScaleFor(400, 300)}`,
          ),
        },
        {
          title: "The overlay's own memory",
          text: "The store holds the open panel, the selected villager, the text-focus flag, the modal count and the toasts, as signals. Opening and then toggling the inventory leaves nothing open.",
          code: ["src/ui/state.ts#createUiStore"],
          show: `open panel after open + toggle: ${String(opened)}`,
        },
        {
          title: "At most three toasts",
          text: "Five toasts arrive; three show and two wait. Dismissing the first lets the next one in.",
          code: ["src/ui/state.ts#createUiStore"],
          show: lines(
            `shown:   ${shown.join(" | ")}`,
            `after dismissing the first: ${afterDismiss.join(" | ")}`,
          ),
        },
        {
          title: "A text field keeps the player still",
          text: "A focused text field (or an open modal) makes `inputBlocked()` true. The world state hands that function to the movement input, which then ignores W, A, S, D and E.",
          code: ["src/ui/state.ts#createUiStore"],
          show: `inputBlocked() with a field focused: ${String(blocked)}`,
        },
        {
          title: "The feed asks for a picture at once",
          text: "The feed subscribes to the sim client and asks for a snapshot straight away, so a panel that mounts late is not blank. Components read it only through the hooks.",
          code: ["src/ui/sim-feed.ts#createSimFeed", "src/bridge/sim-client.ts#createSimClient"],
          show: lines(
            `time ${first ? `Day ${first.time.day}, minute ${first.time.minute}` : "(none yet)"}`,
            `player at ${first?.player.location}`,
          ),
        },
        {
          title: "A command goes out, a new snapshot comes back",
          text: "`send` forwards a player command (here: the player stepped into the well's zone). One second later the next snapshot, read through the same feed, shows it.",
          code: [
            "src/ui/sim-feed.ts#createSimFeed",
            "src/bridge/render-snapshot.ts#buildRenderSnapshot",
          ],
          show: lines(
            `player was at ${first?.player.location}`,
            `player is at  ${after?.player.location}`,
            show({ speed: after?.speed, villagers: after?.actors.length }, 200),
          ),
        },
      ];
    },
    questions: [
      {
        q: "How does a component find out where the villagers are?",
        options: [
          "It reads the worker's world directly",
          "Through a hook that reads the newest snapshot the feed received",
          "It asks the sim client on every render",
        ],
        answer: 1,
        why: "Components never touch the worker or the client. The feed keeps the newest snapshot and `useSnapshot()` reads it.",
      },
      {
        q: "What makes the whole overlay grow at the same time and stay sharp?",
        options: [
          "Every size is written with --u, which is 1px times --ui-scale, and the frames are vector",
          "The browser zoom",
          "Each component has its own scale",
        ],
        answer: 0,
        why: "One number, `--ui-scale`, set from the window and the text size; nothing is drawn as a bitmap.",
      },
      {
        q: "Why does the game not import anything from the overlay?",
        options: [
          "It would be slower",
          "The overlay hands itself over through a small link, so the game runs without one and the boundaries stay clean",
          "Preact cannot be imported twice",
        ],
        answer: 1,
        why: "`GameUiLink` is defined by the game; `src/main.ts` connects the two.",
      },
    ],
  },

  "19-ui-foundation/01-components-and-preview.md": {
    intro:
      "The pieces screens are made of, called as plain functions to see what they hand back, and the keyboard rules behind the modal and the tabs.",
    run() {
      const ink = Panel({ gem: "mind", floating: true, children: "Mind" });
      const paper = Panel({ variant: "parchment", children: "Journal" });
      const primary = Button({ variant: "primary", children: "Give" });
      const ghost = Button({ variant: "ghost", children: "Skip" });
      const pressed = Button({ pressed: true, children: "Mute" });
      const items = ["close", "first", "second"];
      return [
        {
          title: "A panel is a frame class and nothing else",
          text: "`Panel` adds the frame for its material, a gem on ink, and a shadow when it floats. The frame art and the colours come from CSS, so replacing the art changes nothing here.",
          code: ["src/ui/components/panel.tsx#Panel"],
          show: lines(`ink:       ${classOf(ink)}`, `parchment: ${classOf(paper)}`),
        },
        {
          title: "Three kinds of button",
          text: "Primary is lantern gold, secondary is enamel, and ghost has no frame until it is hovered. A toggle that is on takes the pressed frame.",
          code: ["src/ui/components/button.tsx#Button"],
          show: lines(
            `primary: ${classOf(primary)}`,
            `ghost:   ${classOf(ghost)}`,
            `pressed: ${classOf(pressed)}`,
          ),
        },
        {
          title: "Tab keys, as a function",
          text: "Arrow keys move to the next tab and wrap round the ends; Home and End jump; any other key is not the tab list's business.",
          code: ["src/ui/components/keyboard.ts#tabTarget"],
          show: lines(
            `ArrowRight on tab 2 of 3 -> ${String(tabTarget("ArrowRight", 2, 3))}`,
            `ArrowLeft on tab 0 of 3  -> ${String(tabTarget("ArrowLeft", 0, 3))}`,
            `End on tab 0 of 3        -> ${String(tabTarget("End", 0, 3))}`,
            `the letter a             -> ${String(tabTarget("a", 0, 3))}`,
          ),
        },
        {
          title: "Where Tab goes in a modal",
          text: "Tab on the last element wraps to the first, Shift+Tab on the first wraps to the last, and focus that left the dialog is pulled back in. The modal only finds the elements and moves focus.",
          code: ["src/ui/components/keyboard.ts#trapTarget"],
          show: lines(
            `Tab on "second"       -> ${String(trapTarget({ items, active: "second", root: "dialog", inside: true, shift: false }))}`,
            `Shift+Tab on "close"  -> ${String(trapTarget({ items, active: "close", root: "dialog", inside: true, shift: true }))}`,
            `Tab in the middle     -> ${String(trapTarget({ items, active: "first", root: "dialog", inside: true, shift: false }))} (the browser moves it)`,
            `focus outside         -> ${String(trapTarget({ items, active: null, root: "dialog", inside: false, shift: false }))}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "Why are the modal's focus rules a plain function and not written inside the component?",
        options: [
          "So they can be tested and read without a DOM",
          "Because Preact forbids logic in components",
          "To make the modal faster",
        ],
        answer: 0,
        why: "`trapTarget` takes the list and the active element and returns where to go; the component only does the DOM work.",
      },
      {
        q: "A player types W in the dialogue box. What keeps the character from walking?",
        options: [
          "The text field sets the text-focus flag, and the movement input asks the overlay before reading keys",
          "The canvas loses the keyboard for good",
          "Nothing: the character walks",
        ],
        answer: 0,
        why: "TextInput sets `focusInText` on focus; `inputBlocked()` is what the world state gives the movement input.",
      },
    ],
  },
};
