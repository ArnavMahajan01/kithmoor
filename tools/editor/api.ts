// The editor page's side of the dev-server file API (server/file-api.ts, spec 220e). Paths are relative to the repo
// root and must be inside the allowed folders; the server refuses anything else.
import { API_PREFIX } from "./server/file-api-paths";

export interface FileEntry {
  readonly name: string;
  readonly dir: boolean;
  readonly size: number;
  readonly modified: number;
}

const fileUrl = (path: string) => `${API_PREFIX}/file?path=${encodeURIComponent(path)}`;

async function check(res: Response, what: string): Promise<Response> {
  if (!res.ok) throw new Error(`${what}: ${res.status} ${await res.text()}`);
  return res;
}

/** A file's text, or null if there is no such file. */
export async function readText(path: string): Promise<string | null> {
  const res = await fetch(fileUrl(path));
  if (res.status === 404) return null;
  return (await check(res, `reading ${path}`)).text();
}

export async function readBytes(path: string): Promise<ArrayBuffer | null> {
  const res = await fetch(fileUrl(path));
  if (res.status === 404) return null;
  return (await check(res, `reading ${path}`)).arrayBuffer();
}

export async function writeFile(path: string, body: string | ArrayBuffer | Blob): Promise<void> {
  await check(await fetch(fileUrl(path), { method: "PUT", body }), `saving ${path}`);
}

export async function listFiles(path: string): Promise<FileEntry[]> {
  const res = await check(
    await fetch(`${API_PREFIX}/list?path=${encodeURIComponent(path)}`),
    `listing ${path}`,
  );
  return (await res.json()) as FileEntry[];
}

/** Opens a file with the system's default app (a .blend opens in Blender). */
export async function openWithSystem(path: string): Promise<void> {
  await check(
    await fetch(`${API_PREFIX}/open?path=${encodeURIComponent(path)}`, { method: "POST" }),
    `opening ${path}`,
  );
}

/** Runs one of the allowed commands; `onOutput` gets its output as it comes. Resolves with the exit code. */
export async function runCommand(
  command: string,
  args: readonly string[],
  onOutput: (text: string) => void,
): Promise<number> {
  const res = await check(
    await fetch(`${API_PREFIX}/run`, {
      method: "POST",
      body: JSON.stringify({ command, args }),
    }),
    `running ${command}`,
  );
  const reader = res.body?.getReader();
  const decoder = new TextDecoder();
  let all = "";
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      all += text;
      onOutput(text);
    }
  }
  const exit = /\[exit (\d+)\]\s*$/.exec(all);
  return exit ? Number(exit[1]) : 1;
}
