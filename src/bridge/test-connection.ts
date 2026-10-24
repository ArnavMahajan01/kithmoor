import { createBrain } from "@brain/factory";
import { checkBrainHealth, describeHealth } from "@brain/health";
import { BrainConfigurationSchema, type BrainConfiguration } from "./brain-configuration";
export type ConnectionResult =
  { ok: true; model: string; latencyMs: number } | { ok: false; error: string; latencyMs: number };
/** A separate health request tests drafts without replacing the running village's provider. */
export async function testConnection(
  configuration: BrainConfiguration,
  options: { signal?: AbortSignal | undefined; fetch?: typeof fetch | undefined } = {},
): Promise<ConnectionResult> {
  const checked = BrainConfigurationSchema.safeParse(configuration);
  if (!checked.success || checked.data.provider !== "ollama")
    return { ok: false, error: "Enter a valid local Ollama URL and model.", latencyMs: 0 };
  try {
    const brain = createBrain(
      {
        BRAIN_PROVIDER: "ollama",
        OLLAMA_URL: checked.data.ollamaUrl,
        OLLAMA_MODEL: checked.data.ollamaModel,
      },
      { runId: "settings-connection", fetch: options.fetch },
    );
    const result = await checkBrainHealth(brain, { signal: options.signal });
    return result.ok
      ? result
      : { ok: false, error: describeHealth(result), latencyMs: result.latencyMs };
  } catch {
    return { ok: false, error: "The connection test could not start.", latencyMs: 0 };
  }
}
