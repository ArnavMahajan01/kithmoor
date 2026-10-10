import { spawn, execFile, type ChildProcess } from "node:child_process";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { dirname } from "node:path";
import { err, ok, type Result } from "@shared/result";

// Runs Ollama only while something needs it. `ensureOllama` starts `ollama serve` as a child of this process,
// unless one already answers at the URL, and `stop()` ends it. Nothing here installs a background service or a
// login item: if this process ends, so does the server it started.

export const DEFAULT_OLLAMA_URL = "http://localhost:11434";
export const DEFAULT_SERVER_LOG = "runs/ollama-serve.log";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);
const STOP_GRACE_MS = 5_000;

export interface OllamaServer {
  /** True when this call started the server. Only then does `stop()` do anything. */
  readonly started: boolean;
  /** Ends the server this call started (SIGTERM, then SIGKILL after 5 s). Does nothing for one it found running. */
  stop(): Promise<void>;
}

export interface EnsureOllamaOptions {
  /** Where Ollama should answer, without `/v1`. Default `http://localhost:11434`. */
  readonly url?: string | undefined;
  /** Program to run. Default `ollama`. */
  readonly command?: string | undefined;
  /** Arguments for it. Default `["serve"]`. */
  readonly args?: readonly string[] | undefined;
  /** Extra environment for the server, on top of this process's. */
  readonly env?: Readonly<Record<string, string>> | undefined;
  /** Where the server's output goes. Default `runs/ollama-serve.log`. */
  readonly logFile?: string | undefined;
  /** How long to wait for it to answer. Default 30 000. */
  readonly readyTimeoutMs?: number | undefined;
  /** How often to ask whether it is up. Default 200. */
  readonly pollMs?: number | undefined;
}

/** Settings given to a server we start. The server dies with the app, so a long keep-alive costs nothing at rest. */
const SERVER_ENV = { OLLAMA_KEEP_ALIVE: "30m", OLLAMA_NUM_PARALLEL: "1" } as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** True if something answers Ollama's version request at `url`. One request, at most 1 s. */
export async function isOllamaUp(url: string): Promise<boolean> {
  try {
    const response = await fetch(new URL("/api/version", url), {
      signal: AbortSignal.timeout(1_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Makes sure an Ollama server answers at `options.url`.
 *
 * - Already answering: uses it, and `stop()` leaves it alone.
 * - Not answering and the URL is this machine: starts `ollama serve` bound to that port on 127.0.0.1 only, waits
 *   until it answers, and returns a server whose `stop()` ends it.
 * - Not answering and the URL is another machine: an error. We never start a local server for a remote address.
 *
 * Time O(readyTimeoutMs / pollMs) requests. Space O(1).
 */
export async function ensureOllama(
  options: EnsureOllamaOptions = {},
): Promise<Result<OllamaServer, string>> {
  const url = options.url ?? DEFAULT_OLLAMA_URL;
  const command = options.command ?? "ollama";
  const readyTimeoutMs = options.readyTimeoutMs ?? 30_000;
  const pollMs = options.pollMs ?? 200;

  if (await isOllamaUp(url)) return ok({ started: false, stop: () => Promise.resolve() });

  const parsed = URL.canParse(url) ? new URL(url) : undefined;
  if (parsed === undefined) return err(`OLLAMA_URL is not a valid URL: ${url}`);
  if (!LOCAL_HOSTS.has(parsed.hostname)) {
    return err(
      `Nothing answers at ${url}, and that is not this machine, so no local server will be started for it.`,
    );
  }
  const port = parsed.port === "" ? "11434" : parsed.port;

  const logFile = options.logFile ?? DEFAULT_SERVER_LOG;
  mkdirSync(dirname(logFile), { recursive: true });
  const logFd = openSync(logFile, "a");

  let child: ChildProcess;
  try {
    child = spawn(command, [...(options.args ?? ["serve"])], {
      stdio: ["ignore", logFd, logFd],
      env: { ...process.env, ...SERVER_ENV, ...options.env, OLLAMA_HOST: `127.0.0.1:${port}` },
    });
  } finally {
    closeSync(logFd); // the child has its own copy
  }

  let ended: string | undefined;
  const exited = new Promise<void>((resolve) => {
    child.once("error", (error: NodeJS.ErrnoException) => {
      ended =
        error.code === "ENOENT"
          ? `could not run \`${command}\`. Is Ollama installed? (brew install ollama)`
          : error.message;
      resolve();
    });
    child.once("exit", (code, signal) => {
      ended ??= `\`${command}\` exited right away (${signal ?? `code ${code ?? "?"}`}). See ${logFile}.`;
      resolve();
    });
  });

  // Last resort: if this process ends without calling stop(), do not leave the server behind.
  const killOnExit = (): void => {
    child.kill("SIGTERM");
  };
  process.once("exit", killOnExit);

  const stop = async (): Promise<void> => {
    process.off("exit", killOnExit);
    if (ended !== undefined) return;
    child.kill("SIGTERM");
    const timer = setTimeout(() => child.kill("SIGKILL"), STOP_GRACE_MS);
    await exited;
    clearTimeout(timer);
  };

  const deadline = Date.now() + readyTimeoutMs;
  while (Date.now() < deadline) {
    if (await isOllamaUp(url)) return ok({ started: true, stop });
    if (ended !== undefined) break;
    await Promise.race([sleep(pollMs), exited]);
  }

  const reason = ended ?? `did not answer within ${readyTimeoutMs / 1000} s. See ${logFile}.`;
  await stop();
  return err(`Could not start Ollama: ${reason}`);
}

export interface RunWithOllamaOptions extends EnsureOllamaOptions {
  readonly log: (line: string) => void;
}

/**
 * Runs `command args` with Ollama available, then ends the Ollama it started. Returns the command's exit code
 * (1 if it could not run or was killed by a signal). The command's own output goes straight to the terminal.
 *
 * Ctrl-C reaches the command and Ollama together (same terminal group); SIGTERM and SIGHUP sent to this process
 * are passed on to the command. Either way Ollama is stopped once the command has ended.
 */
export async function runWithOllama(
  command: string,
  args: readonly string[],
  options: RunWithOllamaOptions,
): Promise<number> {
  const server = await ensureOllama(options);
  if (!server.ok) {
    options.log(server.error);
    return 1;
  }
  options.log(
    server.value.started
      ? "Ollama started. It stops when this command ends."
      : "Using the Ollama that is already running. It will be left running.",
  );

  const child = spawn(command, [...args], { stdio: "inherit" });
  const forward = (signal: NodeJS.Signals): void => {
    child.kill(signal);
  };
  const onTerm = (): void => forward("SIGTERM");
  const onHup = (): void => forward("SIGHUP");
  const onInt = (): void => undefined; // the terminal already sent Ctrl-C to the command; just don't die before cleanup
  process.on("SIGTERM", onTerm);
  process.on("SIGHUP", onHup);
  process.on("SIGINT", onInt);

  const code = await new Promise<number>((resolve) => {
    child.once("error", (error) => {
      options.log(`Could not run \`${command}\`: ${error.message}`);
      resolve(1);
    });
    child.once("exit", (exitCode) => resolve(exitCode ?? 1));
  });

  process.off("SIGTERM", onTerm);
  process.off("SIGHUP", onHup);
  process.off("SIGINT", onInt);

  await server.value.stop();
  if (server.value.started) options.log("Ollama stopped.");
  return code;
}

/**
 * Stops every `ollama serve` on this machine, including one started by the Ollama app. For a server left behind
 * by a crash. Returns how it went: `stopped`, or `none` if nothing was running. Time O(processes).
 */
export function stopAllOllama(run: RunProgram = execFile): Promise<"stopped" | "none" | "failed"> {
  return new Promise((resolve) => {
    run("pkill", ["-f", "ollama serve"], (error) => {
      if (error === null) resolve("stopped");
      else resolve(error.code === 1 ? "none" : "failed"); // pkill exits 1 when nothing matched
    });
  });
}

/** The part of `execFile` that `stopAllOllama` uses. Tests pass a stub. */
export type RunProgram = (
  file: string,
  args: string[],
  callback: (error: (Error & { code?: number | string }) | null) => void,
) => unknown;
