import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

/** Local Chromium DevTools session, using Node's built-in WebSocket (no automation package). */
export async function openBrowser(url: string, executable?: string) {
  const candidates = executable
    ? [executable]
    : [
        "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/usr/bin/google-chrome",
      ];
  let binary: string | undefined;
  for (const candidate of candidates) {
    try {
      await access(candidate);
      binary = candidate;
      break;
    } catch {
      /* try next */
    }
  }
  if (!binary) throw new Error("No Chromium browser found. Pass --browser /path/to/chromium.");
  const profile = await mkdtemp(join(tmpdir(), "kithmoor-icons-"));
  const child = spawn(
    binary,
    [
      "--headless=new",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--use-angle=metal",
      "--ignore-gpu-blocklist",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let socket: WebSocket | undefined;
  async function close() {
    socket?.close();
    child.kill();
    await delay(300);
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  }
  try {
    let port = "";
    for (let i = 0; i < 100; i++) {
      try {
        port = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]!;
        break;
      } catch {
        await delay(100);
      }
    }
    if (!port) throw new Error("Chromium did not start its local debugging port.");
    const pages = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as {
      type: string;
      webSocketDebuggerUrl: string;
    }[];
    const page = pages.find((page) => page.type === "page");
    if (!page) throw new Error("No browser page.");
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise<void>((resolve, reject) => {
      socket!.onopen = () => resolve();
      socket!.onerror = () => reject(new Error("DevTools connection failed"));
    });
    let next = 0;
    const pending = new Map<
      number,
      {
        resolve: (value: Record<string, unknown>) => void;
        reject: (error: Error) => void;
        timer: ReturnType<typeof setTimeout>;
      }
    >();
    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data)) as {
        id?: number;
        result?: Record<string, unknown>;
        error?: { message: string };
      };
      if (message.id === undefined) return;
      const request = pending.get(message.id);
      if (!request) return;
      clearTimeout(request.timer);
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result ?? {});
    };
    const session = {
      async call(
        method: string,
        params: Record<string, unknown> = {},
      ): Promise<Record<string, unknown>> {
        const id = ++next;
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            pending.delete(id);
            reject(new Error(`${method} timed out`));
          }, 120_000);
          pending.set(id, { resolve, reject, timer });
          socket!.send(JSON.stringify({ id, method, params }));
        });
      },
      close,
    };
    await session.call("Page.navigate", { url });
    for (let attempt = 0; attempt < 600; attempt++) {
      try {
        const result = await session.call("Runtime.evaluate", {
          expression: `location.href === ${JSON.stringify(url)} && document.readyState === "complete"`,
          returnByValue: true,
        });
        if ((result.result as { value?: boolean }).value) return session;
      } catch {
        /* navigation replaces the execution context */
      }
      await delay(100);
    }
    throw new Error("Browser page did not finish loading");
  } catch (error) {
    await close();
    throw error;
  }
}
