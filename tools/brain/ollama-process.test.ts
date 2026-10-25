import { createServer as createHttpServer, type Server } from "node:http";
import { createServer as createNetServer } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ensureOllama,
  isOllamaUp,
  runWithOllama,
  stopAllOllama,
  type OllamaServer,
  type RunProgram,
} from "./ollama-process";

// "ollama serve" is stood in for by `node -e <script>`: it answers /api/version on OLLAMA_HOST, ends on SIGTERM,
// and so behaves like the real server as far as starting and stopping go.
const FAKE_SERVE = `
const http = require("node:http");
const [host, port] = process.env.OLLAMA_HOST.split(":");
http.createServer((req, res) => { res.setHeader("content-type", "application/json"); res.end('{"version":"fake"}'); })
  .listen(Number(port), host);
process.on("SIGTERM", () => process.exit(0));
`;
const NEVER_ANSWERS = `setInterval(() => {}, 1000); process.on("SIGTERM", () => process.exit(0));`;
const EXITS_AT_ONCE = `process.exit(2);`;

/** The error text of a failed result; fails the test if it succeeded. */
function errorOf(result: Awaited<ReturnType<typeof ensureOllama>>): string {
  if (result.ok) throw new Error("expected a failure");
  return result.error;
}

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createNetServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

describe("ollama-process", () => {
  let dir: string;
  let port: number;
  let url: string;
  const started: OllamaServer[] = [];
  let bystander: Server | undefined;

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), "kithmoor-ollama-"));
    port = await freePort();
    url = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    for (const server of started.splice(0)) await server.stop();
    await new Promise<void>((resolve) => {
      if (bystander === undefined) resolve();
      else bystander.close(() => resolve());
    });
    bystander = undefined;
    rmSync(dir, { recursive: true, force: true });
  });

  const fake = (script: string, extra: object = {}): Parameters<typeof ensureOllama>[0] => ({
    url,
    command: process.execPath,
    args: ["-e", script],
    logFile: join(dir, "serve.log"),
    pollMs: 20,
    ...extra,
  });

  it("starts a server that answers, then stops it", async () => {
    expect(await isOllamaUp(url)).toBe(false);

    const result = await ensureOllama(fake(FAKE_SERVE));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    started.push(result.value);
    expect(result.value.started).toBe(true);
    expect(await isOllamaUp(url)).toBe(true);

    await result.value.stop();
    expect(await isOllamaUp(url)).toBe(false);
  });

  it("passes an explicit parallel capacity to an owned server", async () => {
    const script = FAKE_SERVE.replace(
      `res.end('{"version":"fake"}')`,
      'res.end(JSON.stringify({version: "fake", parallel: process.env.OLLAMA_NUM_PARALLEL}))',
    );
    const result = await ensureOllama(fake(script, { env: { OLLAMA_NUM_PARALLEL: "2" } }));
    if (!result.ok) throw new Error(result.error);
    started.push(result.value);
    expect(await (await fetch(`${url}/api/version`)).json()).toMatchObject({ parallel: "2" });
  });

  it("uses a server that is already running and leaves it running", async () => {
    bystander = createHttpServer((_req, res) => res.end('{"version":"other"}'));
    await new Promise<void>((resolve) => bystander?.listen(port, "127.0.0.1", resolve));

    const result = await ensureOllama(fake(EXITS_AT_ONCE));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.started).toBe(false);

    await result.value.stop();
    expect(await isOllamaUp(url)).toBe(true);
  });

  it("reports a missing ollama program", async () => {
    const result = await ensureOllama(fake(FAKE_SERVE, { command: join(dir, "no-such-ollama") }));
    expect(errorOf(result)).toContain("Is Ollama installed?");
  });

  it("reports a server that exits at once", async () => {
    const result = await ensureOllama(fake(EXITS_AT_ONCE));
    expect(errorOf(result)).toContain("exited right away");
  });

  it("gives up on a server that never answers, and does not leave it running", async () => {
    const result = await ensureOllama(fake(NEVER_ANSWERS, { readyTimeoutMs: 300 }));
    expect(errorOf(result)).toContain("did not answer within");
  });

  it("will not start a local server for another machine's address", async () => {
    const result = await ensureOllama({ url: "http://192.0.2.1:11434", readyTimeoutMs: 100 });
    expect(errorOf(result)).toContain("not this machine");
  });

  it("rejects an invalid URL", async () => {
    const result = await ensureOllama({ url: "not a url" });
    expect(errorOf(result)).toContain("not a valid URL");
  });

  describe("runWithOllama", () => {
    it("runs the command with Ollama up, passes its exit code on, and stops Ollama after", async () => {
      const lines: string[] = [];
      // The command checks that the server answers while it runs, and exits with 3.
      const check = `fetch("${url}/api/version").then((r) => process.exit(r.ok ? 3 : 4), () => process.exit(5));`;

      const code = await runWithOllama(process.execPath, ["-e", check], {
        ...fake(FAKE_SERVE),
        log: (line) => lines.push(line),
      });

      expect(code).toBe(3);
      expect(await isOllamaUp(url)).toBe(false);
      expect(lines).toEqual([
        "Ollama started. It stops when this command ends.",
        "Ollama stopped.",
      ]);
    });

    it("stops Ollama even when the command fails", async () => {
      const code = await runWithOllama(process.execPath, ["-e", "process.exit(1)"], {
        ...fake(FAKE_SERVE),
        log: () => undefined,
      });
      expect(code).toBe(1);
      expect(await isOllamaUp(url)).toBe(false);
    });

    it("stops Ollama when the command cannot be run", async () => {
      const lines: string[] = [];
      const code = await runWithOllama(join(dir, "no-such-command"), [], {
        ...fake(FAKE_SERVE),
        log: (line) => lines.push(line),
      });
      expect(code).toBe(1);
      expect(lines.some((line) => line.startsWith("Could not run"))).toBe(true);
      expect(await isOllamaUp(url)).toBe(false);
    });

    it("leaves an Ollama that was already running", async () => {
      bystander = createHttpServer((_req, res) => res.end('{"version":"other"}'));
      await new Promise<void>((resolve) => bystander?.listen(port, "127.0.0.1", resolve));
      const lines: string[] = [];

      const code = await runWithOllama(process.execPath, ["-e", "process.exit(0)"], {
        ...fake(EXITS_AT_ONCE),
        log: (line) => lines.push(line),
      });

      expect(code).toBe(0);
      expect(await isOllamaUp(url)).toBe(true);
      expect(lines).toEqual(["Using the Ollama that is already running. It will be left running."]);
    });

    it("does not run the command if Ollama cannot start", async () => {
      const lines: string[] = [];
      const code = await runWithOllama(process.execPath, ["-e", "process.exit(0)"], {
        ...fake(EXITS_AT_ONCE),
        log: (line) => lines.push(line),
      });
      expect(code).toBe(1);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain("Could not start Ollama");
    });
  });

  describe("stopAllOllama", () => {
    const outcomeFor = (error: (Error & { code?: number | string }) | null): Promise<string> => {
      const run: RunProgram = (_file, _args, callback) => callback(error);
      return stopAllOllama(run);
    };

    it("says stopped when pkill killed something", async () => {
      expect(await outcomeFor(null)).toBe("stopped");
    });

    it("says none when pkill found nothing (exit code 1)", async () => {
      expect(await outcomeFor(Object.assign(new Error("none"), { code: 1 }))).toBe("none");
    });

    it("says failed on any other error", async () => {
      expect(await outcomeFor(Object.assign(new Error("no pkill"), { code: "ENOENT" }))).toBe(
        "failed",
      );
    });
  });
});
