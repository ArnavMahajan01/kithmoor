import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startFakeOllama, type FakeOllama } from "@brain/fake-ollama";
import type { Env } from "@shared/env";
import { DEFAULT_SENTENCE_A, DEFAULT_SENTENCE_B, runBrainPing, runEmbedPing } from "./ping";

let dir = "";
let server: FakeOllama | undefined;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "kithmoor-ping-"));
});
afterEach(async () => {
  rmSync(dir, { recursive: true, force: true });
  await server?.close();
  server = undefined;
});

const env = (overrides: Partial<Env> = {}): Env => ({
  BRAIN_PROVIDER: "ollama",
  OLLAMA_URL: "http://127.0.0.1:1",
  OLLAMA_MODEL: "fake-model",
  EMBED_MODEL: "fake-embed",
  LOG_LEVEL: "error",
  ...overrides,
});

function capture() {
  const lines: string[] = [];
  return { io: { log: (line: string) => lines.push(line) }, lines };
}

describe("runBrainPing", () => {
  it("gets a valid JSON reply from the server, prints it, and writes a call log", async () => {
    server = await startFakeOllama();
    const { io, lines } = capture();
    const code = await runBrainPing(env({ OLLAMA_URL: server.url }), io, {
      runsDir: dir,
      runId: "ping-test",
    });

    expect(code).toBe(0);
    const text = lines.join("\n");
    expect(text).toContain("Health check ok: fake-model");
    expect(text).toMatch(/Reply \(valid JSON, first try\): \{.*"greeting".*"mood".*\}/);
    expect(server.requests[0]).toBe("POST /api/generate");

    const logPath = join(dir, "ping-test", "calls.jsonl");
    expect(existsSync(logPath)).toBe(true);
    const entries = readFileSync(logPath, "utf8").trimEnd().split("\n");
    expect(entries).toHaveLength(2); // the health check and the reply
  });

  it("explains how to fix a missing provider or model without calling anything", async () => {
    const wrongProvider = capture();
    expect(
      await runBrainPing(env({ BRAIN_PROVIDER: "mock" }), wrongProvider.io, { runsDir: dir }),
    ).toBe(1);
    expect(wrongProvider.lines.join("\n")).toContain("BRAIN_PROVIDER=ollama");

    const noModel = capture();
    expect(await runBrainPing(env({ OLLAMA_MODEL: undefined }), noModel.io, { runsDir: dir })).toBe(
      1,
    );
    expect(noModel.lines.join("\n")).toContain("OLLAMA_MODEL is not set");
  });

  it("says Ollama may not be running when nothing answers", async () => {
    server = await startFakeOllama();
    const url = server.url;
    await server.close();
    server = undefined;
    const { io, lines } = capture();
    expect(await runBrainPing(env({ OLLAMA_URL: url }), io, { runsDir: dir })).toBe(1);
    expect(lines.join("\n")).toContain("Is Ollama running?");
  });

  it("tells you to pull the model on a 404", async () => {
    server = await startFakeOllama({ failStatus: 404 });
    const { io, lines } = capture();
    expect(await runBrainPing(env({ OLLAMA_URL: server.url }), io, { runsDir: dir })).toBe(1);
    expect(lines.join("\n")).toContain("ollama pull");
  });
});

describe("runEmbedPing", () => {
  it("embeds two sentences and prints their cosine similarity", async () => {
    server = await startFakeOllama();
    const { io, lines } = capture();
    const code = await runEmbedPing(
      env({ OLLAMA_URL: server.url }),
      DEFAULT_SENTENCE_A,
      DEFAULT_SENTENCE_B,
      io,
    );

    expect(code).toBe(0);
    expect(lines.join("\n")).toMatch(/Cosine similarity: -?\d\.\d{4}/);
    expect(lines.join("\n")).toContain("Vectors have 16 numbers each.");
    expect(server.requests).toEqual(["POST /v1/embeddings"]);
  });

  it("needs EMBED_MODEL", async () => {
    const { io, lines } = capture();
    expect(await runEmbedPing(env({ EMBED_MODEL: undefined }), "a", "b", io)).toBe(1);
    expect(lines.join("\n")).toContain("EMBED_MODEL is not set");
  });

  it("reports a failure instead of crashing", async () => {
    server = await startFakeOllama({ failStatus: 404 });
    const { io, lines } = capture();
    expect(await runEmbedPing(env({ OLLAMA_URL: server.url }), "a", "b", io)).toBe(1);
    expect(lines.join("\n")).toContain("ollama pull");
  });
});
