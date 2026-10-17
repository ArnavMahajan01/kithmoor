import { createWorkerHost, STEP_MS } from "./worker-host";

// The sim worker's entry (spec 200). The simulation, the minds and the brain run here, off the main thread; all the
// work is in worker-host.ts. This file only connects it to the worker's global scope and a 100 ms timer, and reports
// anything thrown outside the host's own guards (spec 206). Started by the sim client (sim-client.ts).

const scope = self as unknown as DedicatedWorkerGlobalScope;

const host = createWorkerHost({ post: (message) => scope.postMessage(message) });

scope.addEventListener("message", (event: MessageEvent<unknown>) => host.receive(event.data));
scope.addEventListener("error", (event: ErrorEvent) => {
  event.preventDefault();
  host.reportError(event.error ?? event.message);
});
scope.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
  event.preventDefault();
  host.reportError(event.reason);
});

setInterval(() => host.step(), STEP_MS);
