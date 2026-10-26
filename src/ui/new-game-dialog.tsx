import { useLayoutEffect, useState } from "preact/hooks";
import { parseGameSeed, randomGameSeed } from "@bridge/new-game";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { TextInput } from "./components/text-input";
import { ui } from "./state";
import "./styles/new-game.css";
export function NewGameDialog() {
  const open = ui.newGameOpen.value;
  const [seed, setSeed] = useState(""),
    [error, setError] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (open) {
      setSeed(String(randomGameSeed()));
      setError(null);
    }
  }, [open]);
  if (!open) return null;
  function begin() {
    const parsed = parseGameSeed(seed);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    ui.newGameOpen.value = false;
    ui.gameActions.peek()?.newGame(parsed.value);
  }
  return (
    <Modal
      open
      title="New investigation"
      onClose={() => {
        ui.newGameOpen.value = false;
      }}
      class="new-game-dialog"
    >
      <form
        class="new-game-fields"
        onSubmit={(event) => {
          event.preventDefault();
          begin();
        }}
      >
        <p>The Stolen Relic</p>
        <p>Choose a starting seed. Reuse it to begin from the same village.</p>
        <label class="new-game-seed">
          World seed
          <TextInput
            label="World seed"
            value={seed}
            onInput={(value) => {
              setSeed(value);
              setError(null);
            }}
            maxLength={10}
          />
        </label>
        <Button
          onClick={() => {
            setSeed(String(randomGameSeed()));
            setError(null);
          }}
        >
          Randomize
        </Button>
        {error && <p role="alert">{error}</p>}
        <div class="new-game-actions">
          <Button
            onClick={() => {
              ui.newGameOpen.value = false;
            }}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!ui.gameActions.value}>
            Begin investigation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
