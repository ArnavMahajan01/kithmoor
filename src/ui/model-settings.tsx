import { useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  BrainConfigurationSchema,
  CLOUD_AVAILABLE,
  type BrainConfiguration,
} from "@bridge/brain-configuration";
import { testConnection } from "@bridge/test-connection";
import { Button } from "./components/button";
import { TextInput } from "./components/text-input";
import { useSimFeed } from "./sim-context";
import { settings } from "./settings";
export function ModelSettings() {
  const feed = useSimFeed();
  const current = settings.value.value;
  const [url, setUrl] = useState(current.ollamaUrl),
    [model, setModel] = useState(current.ollamaModel);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
  function draft(provider: "ollama" | "cloud"): BrainConfiguration | null {
    const result = BrainConfigurationSchema.safeParse({
      provider,
      ollamaUrl: url.trim(),
      ollamaModel: model.trim(),
    });
    if (!result.success) {
      setMessage("Enter an HTTP or HTTPS Ollama URL and a model name.");
      return null;
    }
    return result.data;
  }
  async function choose(provider: "ollama" | "cloud") {
    const configuration = draft(provider);
    if (!configuration) return;
    setBusy(true);
    setMessage(null);
    try {
      if (feed?.configureBrain) await feed.configureBrain(configuration);
      const persisted = settings.update(configuration);
      if (mounted.current)
        setMessage(
          persisted
            ? "Model preference saved."
            : "Applied for this session. Browser settings could not be saved.",
        );
    } catch {
      if (mounted.current)
        setMessage("The model could not be changed. The previous configuration is still active.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  async function test() {
    const configuration = draft("ollama");
    if (!configuration) return;
    setBusy(true);
    setMessage(null);
    const next = new AbortController();
    controller.current = next;
    const result = await testConnection(configuration, { signal: next.signal });
    if (mounted.current && !next.signal.aborted) {
      setMessage(
        result.ok
          ? `${result.model} answered in ${Math.round(result.latencyMs)} ms.`
          : `${result.error} (${Math.round(result.latencyMs)} ms)`,
      );
      setBusy(false);
    }
  }
  return (
    <>
      <label class="settings-field">
        NPC minds
        <select
          aria-label="Model provider"
          value={current.provider}
          disabled={busy}
          onChange={(event) => {
            const provider = event.currentTarget.value;
            if (provider === "ollama" || provider === "cloud") void choose(provider);
          }}
        >
          <option value="ollama">Local Ollama</option>
          <option value="cloud" disabled={!CLOUD_AVAILABLE}>
            Cloud {CLOUD_AVAILABLE ? "" : "(not available yet)"}
          </option>
          <option disabled>Built-in (later)</option>
        </select>
      </label>
      <label class="settings-field">
        Ollama URL
        <TextInput
          label="Ollama URL"
          value={url}
          onInput={setUrl}
          maxLength={2000}
          disabled={busy}
        />
      </label>
      <label class="settings-field">
        Model name
        <TextInput
          label="Ollama model name"
          value={model}
          onInput={setModel}
          maxLength={200}
          disabled={busy}
        />
      </label>
      <div class="settings-buttons">
        <Button
          disabled={busy}
          onClick={() => {
            void test();
          }}
        >
          Test connection
        </Button>
        <Button
          disabled={busy}
          onClick={() => {
            void choose("ollama");
          }}
        >
          Apply local model
        </Button>
      </div>
      <p>
        For browser access, start Ollama with OLLAMA_ORIGINS allowing this game's origin. The model
        must already be installed. This screen does not download it.
      </p>
      <p>
        Cloud play will be available when the game proxy is configured. Provider keys are never
        entered here.
      </p>
      {busy && <p role="status">Waiting for the model…</p>}
      {message && <p role="status">{message}</p>}
    </>
  );
}
