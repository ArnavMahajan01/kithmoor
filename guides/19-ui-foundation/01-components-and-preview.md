Covers: 265–272
Last updated: 2026-10-24

# Components and the preview page

Every screen in the game is put together from a handful of small Preact components in [src/ui/components/](../../src/ui/components/panel.tsx), skinned with the frame art from [the foundation](00-overview.md). A component renders state and emits intents. It has no game logic, and it reaches the village only through the hooks. This guide goes through them, and the page where you look at them.

## The primitives

| Component | What it is | How it behaves |
|---|---|---|
| [Panel](../../src/ui/components/panel.tsx#Panel) | The base container: `ink` (night-blue enamel) or `parchment` | `frame-ink` / `frame-parchment`, an optional gem on ink (gold for the player, violet for the model, teal for the sim), a drop shadow when `floating`; no layout of its own |
| [Button](../../src/ui/components/button.tsx#Button) | Primary (lantern gold), secondary (enamel) or ghost (no frame until hovered), with an optional icon | `frame-button`; hover brightens it and sweeps a glint across; pressed uses `frame-button-pressed` and a 1-unit offset over 80 ms; disabled desaturates; a gold focus ring on keyboard focus |
| [Modal](../../src/ui/components/modal.tsx#Modal) | A dialog over a dim backdrop | Focus moves in, `Tab` cycles inside, `Esc` or a backdrop click closes, focus goes back to what had it; opens with a stepped fade and a 4-unit rise over about 150 ms; the game's keys are blocked while it is open |
| [Tabs](../../src/ui/components/tabs.tsx#Tabs) | The journal's and settings' tab strip over a panel | ARIA tab roles; the arrow keys move and wrap, `Home`/`End` jump; the active tab slides over the panel's top trim so the two read as one piece; no routing, the host keeps the value |
| [Toast](../../src/ui/components/toast.tsx#Toast) | A short notification | Top right, at most three, gone after 4 s; an icon and a coloured edge say the kind (clue, rumour, warning, info), never colour alone |
| [TextInput](../../src/ui/components/text-input.tsx#TextInput) | A field for the player's words | Sets `focusInText` on focus and clears it on blur (and if it disappears while focused), so typing `w` does not walk the player; `Esc` gives focus back to the game; `Enter` submits a single-line field |
| [Tooltip](../../src/ui/components/tooltip.tsx#Tooltip) | A small label near what it wraps | Shows on hover and keyboard focus, closes on `Esc`, describes the wrapped element for screen readers |
| [Chip](../../src/ui/components/chip.tsx#Chip) | A pill for quick replies and tags | A button when it has a click handler, a plain label without one |
| [Slot](../../src/ui/components/slot.tsx#Slot) | An inventory cell with an icon and a count | `frame-slot`; lights up on hover and focus; a filled slot pops in when an item arrives |
| [Icon](../../src/ui/components/icon.tsx#Icon) | One vector icon at 16, 24 or 40 design pixels | Gold on ink, dark brown on parchment; sharp at any scale |

## The decisions worth knowing

- **Keyboard rules are plain functions.** [trapTarget](../../src/ui/components/keyboard.ts#trapTarget) decides where `Tab` goes inside a modal (wrap at the ends, pull stray focus back) and [tabTarget](../../src/ui/components/keyboard.ts#tabTarget) maps a key to a tab. The components only find the focusable elements and move focus, so the rules are tested without a DOM.
- **Layout effects for cleanup.** Preact 11 runs a passive effect's cleanup after the next paint, also on unmount. The modal and the text input must give the keys back as they disappear, so they use `useLayoutEffect`.
- **Motion is a token.** Every animation length is a `--motion-*` custom property that is 0 under reduced motion, whether the player turned it on (a class on the root, from the store) or the operating system asks for it. Components never check a flag.
- **No second copy of the look.** A component adds layout and colour on top of a frame class. If the art is replaced, nothing in a component changes.

## The preview page

`npm run ui:preview` opens `ui-preview.html`, a development page that is not in the production build (Vite builds `index.html` alone). It shows every component with made-up data at `--ui-scale` 1 and 1.5, the three font families, all 47 icons in both tones, plain frames at three sizes, and one composed screen over a screenshot of the village: a clock and place name at the top, an action bar of icon buttons, the inventory panel with six item slots, a tooltip held open and a toast. Switches turn the frame art off (to see the plain fallback) and reduced motion on. The composed screen is the one to judge the whole look by: the question is whether it looks like a game and not a web page.

`npm run ui:options` opens the comparison of the three frame styles that was used to choose.

## Trying it in the real game

`npm run dev` and add `?uibench` to the address (development only, not in the production build): a small test bench appears over the live village with a text field, a toast button and a modal button. Typing `w`, `a`, `s`, `d` in the field leaves the player where they are, the modal keeps the keys as well, and `Esc` hands the keys back to the game. [DevBench](../../src/ui/dev-bench.tsx) is the component.

## Testing

Component tests run in happy-dom (`// @vitest-environment happy-dom` on the first line) with helpers in [test-utils.tsx](../../src/ui/test-utils.tsx). They check roles, keys, focus and the store, not pixels: a modal traps and returns focus, tabs follow the arrow keys, toasts expire after four seconds with fake timers, a text field sets and clears `focusInText`, and (with the real movement input) typing `w` in a field does not move the player. Style tests check that the tokens match `ui-context.md`, that the CSS only names files that exist, and that every icon name has both files.


## Dialogue integration (phase 22)

The real dialogue fixture is available at `/ui-preview.html?dialogue`, with `&scale=1.5` and `&noart` variants. It uses scripted replies through the real worker and sim. Scale-derived tokens are now resolved on each `.ui-root`, so overriding its scale recomputes inherited sizes. See [dialogue](../22-dialogue/00-overview.md).

The Modal primitive also supports `closable={false}` for the final ending screen. It keeps focus trapping and movement blocking, hides the close control and ignores Escape/backdrop dismissal. The ordinary default remains closable.

Save-slot browser checks (322) exposed that a percentage modal max-height can grow with the grid's intrinsic row at larger text scales. Modals now use an explicit dynamic-viewport height minus their outer spacing, keeping the header in view and the body scrollable.
