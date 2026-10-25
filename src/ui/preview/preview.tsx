import { ReportDialog, ReportLineButton, reportTarget } from "../report-line";
import { eventId, npcId } from "@shared/ids";
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "../components/button";
import { Chip } from "../components/chip";
import { Icon } from "../components/icon";
import { Modal } from "../components/modal";
import { Panel } from "../components/panel";
import { Slot } from "../components/slot";
import { Tabs } from "../components/tabs";
import { TextInput } from "../components/text-input";
import { Toast, ToastHost } from "../components/toast";
import { Tooltip } from "../components/tooltip";
import { signal } from "@preact/signals";
import type { ModelState, ModelStatus } from "@bridge/model-status";
import { ModelDot } from "../hud";
import { ICON_NAMES } from "../icon-names";
import { iconFor } from "../item-icons";
import { SimProvider } from "../sim-context";
import type { SimFeed } from "../sim-feed";
import { ui } from "../state";
import { enableFrameArt } from "../styles/frame-art";
import { applyUiScale } from "../styles/scale";
import backdrop from "../../../tools/ui-art/village-backdrop.jpg";

// Every component with sample data (spec 272). Nothing here is the game's: the data is made up, the sim is not
// running, and this page is never in the production build.

const ITEMS = [
  { id: "obj:bread", name: "Bread", count: 2 },
  { id: "obj:ale-mug", name: "Mug of ale", count: 1 },
  { id: "obj:chapel-key", name: "Chapel key", count: 1 },
  { id: "obj:candle", name: "Candle", count: 3 },
  { id: "obj:basket", name: "Basket", count: 1 },
  { id: "obj:bucket", name: "Bucket", count: 1 },
] as const;

const JOURNAL_TABS = [
  { id: "clues", label: "Clues", icon: "clue" },
  { id: "rumors", label: "Rumors", icon: "rumor" },
  { id: "people", label: "People", icon: "people" },
  { id: "places", label: "Places", icon: "places" },
  { id: "notes", label: "Notes", icon: "notes" },
  { id: "accuse", label: "Accuse", icon: "accuse" },
] as const;

const SETTINGS_TABS = [
  { id: "display", label: "Display" },
  { id: "sound", label: "Sound" },
  { id: "access", label: "Access" },
] as const;

/** A scope the overlay is drawn in: its own `--ui-scale`, and the frame art switch. */
function Scope(props: {
  scale: number;
  art: boolean;
  class?: string;
  style?: Record<string, string>;
  children: ComponentChildren;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return undefined;
    applyUiScale(root.current, props.scale);
    if (!props.art) {
      root.current.classList.remove("ui-art");
      return undefined;
    }
    return enableFrameArt(root.current);
  }, [props.scale, props.art]);
  return (
    <div ref={root} class={`ui-root ui-root--static ${props.class ?? ""}`} style={props.style}>
      {props.children}
    </div>
  );
}

function ComponentSheet() {
  const [tab, setTab] = useState("clues");
  const [setting, setSetting] = useState("display");
  const [text, setText] = useState("");
  const [note, setNote] = useState("The key was gone before noon.");
  const [modal, setModal] = useState<null | "ink" | "parchment">(null);
  const [toggle, setToggle] = useState(false);
  const [chip, setChip] = useState("where");
  const [filled, setFilled] = useState(false);
  const focus = ui.focusInText.value;
  return (
    <div class="pv-grid">
      <div class="pv-col">
        <div class="pv-row">
          <Panel gem="player" style={{ width: "calc(200 * var(--u))" }}>
            Ink panel, gold gem
          </Panel>
          <Panel gem="mind" floating style={{ width: "calc(200 * var(--u))" }}>
            Floating, mind gem
          </Panel>
          <Panel gem="sim" style={{ width: "calc(120 * var(--u))" }}>
            Sim gem
          </Panel>
        </div>
        <div class="pv-row">
          <Panel variant="parchment" style={{ width: "calc(300 * var(--u))" }}>
            Parchment panel. The reading font in warm ink, on butter paper with a leather edge.
          </Panel>
          <Panel variant="parchment" floating style={{ width: "calc(120 * var(--u))" }}>
            Floating
          </Panel>
        </div>
        <div class="pv-row">
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" icon="give">
            With icon
          </Button>
          <Button icon="settings" aria-label="Settings" />
          <Button disabled>Disabled</Button>
          <Button disabled variant="primary">
            Disabled
          </Button>
          <Button pressed={toggle} onClick={() => setToggle(!toggle)}>
            {toggle ? "Pressed in" : "Toggle me"}
          </Button>
        </div>
        <div class="pv-row">
          <Button onClick={() => setModal("ink")}>Open ink modal</Button>
          <Button onClick={() => setModal("parchment")}>Open parchment modal</Button>
          <Button onClick={() => ui.toast("Mara left the well.", "info")}>Info toast</Button>
          <Button onClick={() => ui.toast("A new clue: the chapel key.", "clue")}>
            Clue toast
          </Button>
          <Button onClick={() => ui.toast("Tom says Elda saw it.", "rumor")}>Rumor toast</Button>
          <Button onClick={() => ui.toast("Mara is upset with you.", "warning")}>Warning</Button>
        </div>
        <div class="pv-row">
          {[
            ["where", "Where were you?"],
            ["key", "Seen the chapel key?"],
            ["thanks", "Thank you"],
          ].map(([id, label]) => (
            <Chip key={id} selected={chip === id} onClick={() => setChip(id!)}>
              {label}
            </Chip>
          ))}
          <Chip icon="clue">tag</Chip>
          <Chip icon="verified">verified</Chip>
          <Chip variant="parchment" onClick={() => {}}>
            Quick reply
          </Chip>
          <Chip variant="parchment">tag on paper</Chip>
        </div>
        <div class="pv-row">
          {ITEMS.slice(0, 4).map((item) => (
            <Tooltip key={item.id} text={item.name}>
              <Slot
                icon={iconFor(item.id)}
                count={item.count}
                label={item.name}
                onClick={() => {}}
              />
            </Tooltip>
          ))}
          <Slot label="Empty slot" />
          <Slot
            label={filled ? "Basket" : "Empty slot"}
            icon={filled ? iconFor("obj:basket") : undefined}
            onClick={() => {}}
          />
          <Button onClick={() => setFilled(!filled)}>
            {filled ? "Remove" : "Add an item (pop in)"}
          </Button>
          <Slot icon={{ name: "journal" }} label="Journal" selected onClick={() => {}} />
        </div>
        <div class="pv-row">
          <Panel style={{ width: "calc(420 * var(--u))" }}>
            <div class="pv-col" style={{ width: "100%" }}>
              <TextInput
                label="Say something"
                placeholder="Say something to Mara…"
                value={text}
                onInput={setText}
              />
              <TextInput label="Notes" multiline value={note} onInput={setNote} />
              <span class="pv-label">
                focusInText: {String(focus)} (click a field, then press W: the player would not
                move)
              </span>
            </div>
          </Panel>
          <Panel variant="parchment" style={{ width: "calc(300 * var(--u))" }}>
            <TextInput label="A note on paper" value="Mara's key" onInput={() => {}} />
          </Panel>
        </div>
      </div>
      <div class="pv-col" style={{ minWidth: "calc(440 * var(--u))" }}>
        <Tabs
          tabs={JOURNAL_TABS}
          value={tab}
          onChange={setTab}
          variant="parchment"
          label="Journal sections"
        >
          <p class="ui-selectable">
            {JOURNAL_TABS.find((t) => t.id === tab)?.label}: nothing here yet. Use the arrow keys to
            move between tabs; Home and End jump to the ends.
          </p>
        </Tabs>
        <Tabs tabs={SETTINGS_TABS} value={setting} onChange={setSetting} label="Settings sections">
          <p>Settings: {setting}. The active tab joins the panel under it.</p>
        </Tabs>
      </div>
      <Modal
        open={modal !== null}
        variant={modal ?? "ink"}
        title="A modal"
        onClose={() => setModal(null)}
      >
        <p class="ui-selectable">
          Tab cycles inside the dialog, Esc closes it, and focus goes back to the button that opened
          it.
        </p>
        <div class="pv-row" style={{ marginTop: "calc(12 * var(--u))" }}>
          <TextInput label="Try typing" value={text} onInput={setText} />
          <Button variant="primary" onClick={() => setModal(null)}>
            Okay
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/** One composed screen: HUD, action bar, the inventory panel with six slots, a tooltip and a toast, over the village. */
function SampleScreen(props: { scale: number; art: boolean }) {
  return (
    <Scope
      scale={props.scale}
      art={props.art}
      class="pv-stage pv-stage--village"
      style={{ backgroundImage: `url(${backdrop})` }}
    >
      <Panel floating class="pv-hud-clock" aria-label="Clock">
        <span class="pv-hud-number">Day 1, 08:20</span>
      </Panel>
      <Panel floating class="pv-hud-place" aria-label="Place">
        <span class="pv-label">Village Square</span>
      </Panel>
      <div class="pv-sample-toasts">
        <Toast toast={{ id: -1, kind: "clue", message: "New clue: the chapel key is missing." }} />
      </div>
      <Panel gem="player" floating class="pv-inventory">
        <h3 class="pv-title">Satchel</h3>
        <div class="pv-slots">
          {ITEMS.map((item, index) => (
            <Tooltip key={item.id} text={item.name} open={index === 2} placement="top">
              <Slot
                icon={iconFor(item.id)}
                count={item.count}
                label={item.name}
                onClick={() => {}}
              />
            </Tooltip>
          ))}
        </div>
        <div
          class="pv-row"
          style={{ justifyContent: "space-between", marginTop: "calc(14 * var(--u))" }}
        >
          <span class="pv-label">6 of 6</span>
          <Button variant="primary">Close</Button>
        </div>
      </Panel>
      <Panel floating class="pv-action-bar" aria-label="Actions">
        <Button icon="interact" aria-label="Interact" />
        <Button icon="talk" aria-label="Talk" />
        <Button icon="give" aria-label="Give" />
        <Button icon="inventory" aria-label="Inventory" pressed />
        <Button icon="journal" aria-label="Journal" />
      </Panel>
    </Scope>
  );
}

function FontSpecimen() {
  return (
    <div class="pv-fonts">
      <Scope scale={1} art>
        <Panel>
          <h3 class="pv-title">Fredoka</h3>
          <p class="pv-label" style={{ marginBottom: "8px" }}>
            Display: titles, labels and HUD numbers
          </p>
          <p
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "calc(22 * var(--u))",
              fontWeight: 600,
            }}
          >
            Day 12, 07:40 · Village Square
          </p>
          <p style={{ fontFamily: "var(--font-display)", fontSize: "calc(14 * var(--u))" }}>
            Interact · Talk · Give · Inventory · Journal · 0123456789
          </p>
        </Panel>
      </Scope>
      <Scope scale={1} art>
        <Panel variant="parchment">
          <h3 class="pv-title" style={{ color: "var(--text-ink)", textShadow: "none" }}>
            Atkinson Hyperlegible
          </h3>
          <p class="ui-selectable">
            Reading: dialogue, journal and inspector. "I saw Tom near the chapel before noon, but I
            could be wrong."
          </p>
          <p class="ui-selectable">
            <i>Italic for thoughts.</i> <b>Bold for names.</b>
          </p>
        </Panel>
      </Scope>
      <Scope scale={1} art>
        <Panel gem="mind">
          <h3 class="pv-title">JetBrains Mono</h3>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "calc(14 * var(--u))" }}>
            think npc:mara 412ms ok
            <br />
            referee verdict: allowed
          </p>
        </Panel>
      </Scope>
    </div>
  );
}

const DOT_STATES: readonly ModelStatus[] = [
  { state: "ready", model: "qwen2.5:1.5b", queued: 0, inFlight: 1, averageLatencyMs: 2400 },
  { state: "busy", model: "qwen2.5:1.5b", queued: 4, inFlight: 1, averageLatencyMs: 12400 },
  { state: "down", model: "qwen2.5:1.5b", queued: 0, inFlight: 0, averageLatencyMs: 0 },
  { state: "checking", model: "qwen2.5:1.5b", queued: 0, inFlight: 0, averageLatencyMs: 0 },
  { state: "offline", model: "mock", queued: 0, inFlight: 0, averageLatencyMs: 0 },
];

/** The HUD's model status dot in each of its five states (spec 279), made-up numbers; hover one for its words. */
function DotStates() {
  return (
    <div class="pv-grid">
      {DOT_STATES.map((status) => {
        const feed = { modelStatus: signal<ModelStatus>(status) } as unknown as SimFeed;
        const state: ModelState = status.state;
        return (
          <Panel key={state} floating style={{ width: "calc(210 * var(--u))" }}>
            <div class="pv-row">
              <SimProvider feed={feed}>
                <ModelDot />
              </SimProvider>
              <span class="pv-label">{state}</span>
            </div>
          </Panel>
        );
      })}
    </div>
  );
}

function IconSheet() {
  return (
    <div class="pv-icons">
      {(["gold", "ink"] as const).flatMap((tone) =>
        ICON_NAMES.map((name) => (
          <div key={`${tone}-${name}`} class={`pv-icon pv-icon--${tone}`}>
            <Icon name={name} tone={tone} size="slot" />
            <div>{name}</div>
          </div>
        )),
      )}
    </div>
  );
}

function PlainFrames() {
  const sizes = [
    [64, 48],
    [180, 100],
    [360, 160],
  ] as const;
  return (
    <div class="pv-grid">
      {sizes.map(([w, h]) => (
        <div
          key={w}
          class="frame-ink frame-gem"
          style={{ width: `calc(${w} * var(--u))`, height: `calc(${h} * var(--u))` }}
        />
      ))}
      {sizes.map(([w, h]) => (
        <div
          key={`p${w}`}
          class="frame-parchment"
          style={{ width: `calc(${w} * var(--u))`, height: `calc(${h} * var(--u))` }}
        />
      ))}
    </div>
  );
}

function ReportExample() {
  const line = {
    generation: null,
    text: "The river is quiet today. How can I help?",
    npcId: npcId("npc:tom"),
    eventId: eventId("evt:1"),
    time: { day: 1, minute: 360 },
  };
  useEffect(() => {
    reportTarget.value = line;
    return () => {
      reportTarget.value = null;
    };
  }, []);
  return (
    <>
      <ReportLineButton line={line} />
      <ReportDialog />
    </>
  );
}

/** `?view=sample|components|icons` shows one part full screen with no page chrome (for screenshots and recordings). */
function FullView(props: { view: string }) {
  if (props.view === "report") {
    const params = new URLSearchParams(location.search);
    return (
      <div class="pv-full" style={{ backgroundImage: `url(${backdrop})` }}>
        <Scope scale={params.get("scale") === "1.5" ? 1.5 : 1} art={params.get("art") !== "0"}>
          <ReportExample />
        </Scope>
      </div>
    );
  }
  if (props.view === "sample") {
    return (
      <div class="pv-full">
        <SampleScreen scale={1.25} art />
      </div>
    );
  }
  if (props.view === "icons") {
    return (
      <div class="pv-full pv-full--night">
        <Scope scale={1} art class="pv-full__scroll">
          <IconSheet />
        </Scope>
      </div>
    );
  }
  return (
    <div class="pv-full" style={{ backgroundImage: `url(${backdrop})` }}>
      <Scope scale={1.2} art class="pv-full__scroll">
        <ComponentSheet />
        <ToastHost />
      </Scope>
    </div>
  );
}

export function Preview() {
  const view = new URLSearchParams(location.search).get("view");
  if (view) return <FullView view={view} />;
  return <PreviewPage />;
}

function PreviewPage() {
  const [art, setArt] = useState(true);
  const [motion, setMotion] = useState(false);
  useEffect(() => {
    ui.reducedMotion.value = motion;
  }, [motion]);
  return (
    <div class="pv-page">
      <h1>Kithmoor UI preview</h1>
      <p class="pv-note">
        Dev only. Every component with sample data at scale 1 and 1.5, the three font families, the
        icon set, and one composed screen over a render of the village. The village picture is a
        screenshot of the game's own map.
      </p>
      <div class="pv-bar">
        <label>
          <input type="checkbox" checked={art} onChange={(e) => setArt(e.currentTarget.checked)} />{" "}
          Frame art (off shows the plain fallback)
        </label>
        <label>
          <input
            type="checkbox"
            checked={motion}
            onChange={(e) => setMotion(e.currentTarget.checked)}
          />{" "}
          Reduced motion
        </label>
      </div>

      <h2>The composed screen (scale 1)</h2>
      <p class="pv-note">
        HUD clock and place, an action bar with icon buttons, the inventory panel from spec 280 with
        six slots, one tooltip held open, and a toast. This is the screen to judge the whole look
        by.
      </p>
      <SampleScreen scale={1} art={art} />

      <h2>The composed screen (scale 1.5)</h2>
      <div id="sample-15">
        <SampleScreen scale={1.5} art={art} />
      </div>

      <h2>The three font families</h2>
      <p class="pv-note">
        Fredoka (chosen from Fredoka, Baloo 2 and Nunito) for titles, labels and HUD numbers,
        Atkinson Hyperlegible for reading, JetBrains Mono for debug text.
      </p>
      <div id="fonts">
        <FontSpecimen />
      </div>

      <h2>Components at scale 1</h2>
      <div id="components-1">
        <Scope scale={1} art={art} class="pv-stage">
          <ComponentSheet />
          <ToastHost />
        </Scope>
      </div>

      <h2>Components at scale 1.5</h2>
      <div id="components-2">
        <Scope scale={1.5} art={art} class="pv-stage">
          <ComponentSheet />
        </Scope>
      </div>

      <h2>Frames at three sizes</h2>
      <p class="pv-note">
        Plain divs with the frame classes: the corners and trim stay clean at every size.
      </p>
      <div id="frames">
        <Scope scale={1} art={art} class="pv-stage">
          <PlainFrames />
        </Scope>
      </div>
      <Scope scale={1.5} art={art} class="pv-stage" style={{ marginTop: "16px" }}>
        <PlainFrames />
      </Scope>

      <h2>The model status dot</h2>
      <p class="pv-note">
        The HUD's dot in its five states, with made-up numbers. Hover or tab to one for its words.
      </p>
      <div id="dot-states">
        <Scope scale={1.5} art class="pv-stage">
          <DotStates />
        </Scope>
      </div>

      <h2>Icons</h2>
      <p class="pv-note">
        Gold on night blue for ink panels, dark brown on butter paper for parchment. game-icons.net,
        CC BY 3.0.
      </p>
      <div id="icons">
        <IconSheet />
      </div>
    </div>
  );
}
