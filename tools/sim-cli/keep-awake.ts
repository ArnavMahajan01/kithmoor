import { spawn } from "node:child_process";

// Long runs on a real model take hours, and a Mac that idle-sleeps mid-run turns one model call into a 15-minute
// "timeout" (found in the first real-model batch: two calls of 593 s and 900 s matched two idle sleeps exactly). On
// macOS the harness asks `caffeinate` to keep the machine awake until this process ends. Elsewhere it does nothing.

/** The command that keeps this machine awake while `pid` runs, or null where there is none. Pure. */
export function keepAwakeCommand(platform: NodeJS.Platform, pid: number): readonly string[] | null {
  return platform === "darwin" ? ["caffeinate", "-i", "-w", String(pid)] : null;
}

/** Keeps the machine from idle-sleeping until this process exits. Never throws; returns whether it could. */
export function keepAwake(): boolean {
  const command = keepAwakeCommand(process.platform, process.pid);
  if (!command) return false;
  const [program = "", ...args] = command;
  try {
    const child = spawn(program, args, { stdio: "ignore", detached: true });
    child.on("error", () => undefined);
    child.unref();
    return true;
  } catch {
    return false;
  }
}
