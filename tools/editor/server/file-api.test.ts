import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { commandFor, fileApiHandler, resolveAllowed } from "./file-api";

let root: string;
let server: Server;
let base: string;
const opened: string[] = [];

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "editor-api-"));
  mkdirSync(join(root, "assets/maps"), { recursive: true });
  mkdirSync(join(root, "assets/models"), { recursive: true });
  mkdirSync(join(root, "src"), { recursive: true });
  writeFileSync(join(root, "assets/maps/village.layout.json"), '{"version":1}\n');
  writeFileSync(join(root, "src/secret.ts"), "secret");
  writeFileSync(join(root, "package.json"), "{}");
  symlinkSync(join(root, "src"), join(root, "assets/models/escape"));
  const handle = fileApiHandler({ root, open: (p) => opened.push(p) });
  server = createServer((req, res) => {
    void handle(req, res, () => {
      res.statusCode = 404;
      res.end("not the api");
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/__editor`;
});

afterAll(() => {
  server.close();
  rmSync(root, { recursive: true, force: true });
});

const file = (path: string) => `${base}/file?path=${encodeURIComponent(path)}`;

describe("editor file API (spec 220e)", () => {
  it("allows only paths inside the allowed folders", () => {
    expect(resolveAllowed(root, "assets/maps/village.layout.json")).toBe(
      join(root, "assets/maps/village.layout.json"),
    );
    expect(resolveAllowed(root, "assets/models/new/thing.glb")).toBe(
      join(root, "assets/models/new/thing.glb"),
    );
    expect(resolveAllowed(root, "assets/CREDITS.md")).toBe(join(root, "assets/CREDITS.md"));
    for (const bad of [
      "",
      "src/secret.ts",
      "package.json",
      "assets/maps/../../src/secret.ts",
      "../outside.txt",
      "/etc/passwd",
      "assets/mapsx/thing.json",
      "assets\\maps\\x",
      "assets/maps/\0x",
      "assets/models/escape/secret.ts",
    ])
      expect(resolveAllowed(root, bad), bad).toBeNull();
  });

  it("reads, writes and lists files", async () => {
    expect(await (await fetch(file("assets/maps/village.layout.json"))).text()).toBe(
      '{"version":1}\n',
    );
    const put = await fetch(file("assets/maps/drafts/new.layout.json"), {
      method: "PUT",
      body: "draft",
    });
    expect(put.status).toBe(200);
    expect(readFileSync(join(root, "assets/maps/drafts/new.layout.json"), "utf8")).toBe("draft");
    const list = (await (await fetch(`${base}/list?path=assets/maps`)).json()) as {
      name: string;
    }[];
    expect(list.map((e) => e.name)).toEqual(["drafts", "village.layout.json"]);
    expect((await fetch(file("assets/maps/missing.json"))).status).toBe(404);
  });

  it("refuses everything outside with 403, through every route", async () => {
    expect((await fetch(file("src/secret.ts"))).status).toBe(403);
    expect((await fetch(file("../../etc/passwd"))).status).toBe(403);
    expect((await fetch(file("package.json"), { method: "PUT", body: "x" })).status).toBe(403);
    expect((await fetch(file("assets/models/escape/secret.ts"))).status).toBe(403);
    expect((await fetch(`${base}/list?path=src`)).status).toBe(403);
    expect((await fetch(`${base}/open?path=src/secret.ts`, { method: "POST" })).status).toBe(403);
    expect(readFileSync(join(root, "package.json"), "utf8")).toBe("{}");
  });

  it("opens an allowed file with the system and runs only listed commands", async () => {
    const res = await fetch(`${base}/open?path=assets/maps/village.layout.json`, {
      method: "POST",
    });
    expect(res.status).toBe(200);
    expect(opened).toEqual([join(root, "assets/maps/village.layout.json")]);
    const run = await fetch(`${base}/run`, {
      method: "POST",
      body: JSON.stringify({ command: "rm", args: ["-rf", "/"] }),
    });
    expect(run.status).toBe(403);
    expect(commandFor("art:build", ["cottage-tom", "well"])).toEqual([
      "npm",
      ["run", "--silent", "art:build", "--", "cottage-tom", "well"],
    ]);
    expect(commandFor("art:build", ["; rm -rf /"])).toBeNull();
    expect(commandFor("art:check", ["x"])).toBeNull();
    expect((await fetch(`${base.replace("/__editor", "")}/other`)).status).toBe(404);
  });
});
