import { z } from "zod";

// The only place environment variables are read. Node tools read plain names from `process.env`;
// the browser build reads the same names with a `VITE_` prefix from `import.meta.env`.

const BROWSER_PREFIX = "VITE_";

export const envSchema = z.object({
  BRAIN_PROVIDER: z.enum(["mock", "replay", "ollama", "cloud"]).default("mock"),
  OLLAMA_URL: z.url().default("http://localhost:11434"),
  OLLAMA_MODEL: z.string().min(1).optional(),
  // Provider-specific queue limits; absent keeps the conservative one-call default.
  OLLAMA_MAX_CONCURRENT: z.coerce.number().int().min(1).max(16).optional(),
  MOCK_MAX_CONCURRENT: z.coerce.number().int().min(1).max(16).optional(),
  REPLAY_MAX_CONCURRENT: z.coerce.number().int().min(1).max(16).optional(),
  CLOUD_MAX_CONCURRENT: z.coerce.number().int().min(1).max(16).optional(),
  MAX_CALLS_PER_GAME_HOUR: z.coerce.number().int().min(1).max(10000).optional(),
  // Only applied to a server the local wrapper starts; never reconfigures an existing server.
  OLLAMA_NUM_PARALLEL: z.coerce.number().int().min(1).max(16).optional(),
  EMBED_MODEL: z.string().min(1).optional(),
  CLOUD_PROXY_URL: z.url().optional(),
  MODERATION_ENABLED: z.enum(["true", "false"]).optional(),
  MODERATION_MODEL: z.string().min(1).optional(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;
export type LogLevel = Env["LOG_LEVEL"];
export type RawEnv = Readonly<Record<string, string | undefined>>;

const ENV_KEYS = Object.keys(envSchema.shape) as (keyof Env)[];

/** Validates raw values. Blank values count as missing so defaults apply. Throws listing every bad key. */
export function parseEnv(raw: RawEnv): Env {
  const picked: Record<string, string> = {};
  for (const key of ENV_KEYS) {
    const value = raw[key];
    if (value !== undefined && value !== "") picked[key] = value;
  }

  const result = envSchema.safeParse(picked);
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}`);
  }
  return result.data;
}

function readRawEnv(): RawEnv {
  if (typeof process !== "undefined") return process.env;

  const raw: Record<string, string | undefined> = {};
  for (const key of ENV_KEYS) {
    const value: unknown = import.meta.env[`${BROWSER_PREFIX}${key}`];
    raw[key] = typeof value === "string" ? value : undefined;
  }
  return raw;
}

let cached: Env | undefined;

/** Parses the environment once and returns the same result on later calls. */
export function loadEnv(): Env {
  cached ??= parseEnv(readRawEnv());
  return cached;
}

/** True in dev servers and tests, false in production builds. Dev-only checks (invariants, freezing) key off this. */
export function isDevBuild(): boolean {
  if (typeof process !== "undefined") return process.env["NODE_ENV"] !== "production";
  return import.meta.env.DEV;
}
