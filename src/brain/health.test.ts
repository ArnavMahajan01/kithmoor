import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure, mockRaw } from "./adapters/mock";
import { brainError } from "./errors";
import { checkBrainHealth, describeHealth, HEALTH_PURPOSE } from "./health";

describe("checkBrainHealth", () => {
  it("reports ok with the model name and latency when the brain answers", async () => {
    let clock = 0;
    const brain = createMockBrain(
      { [HEALTH_PURPOSE]: [{ ok: true }] },
      { now: () => (clock += 40) },
    );
    const health = await checkBrainHealth(brain);
    expect(health).toEqual({ ok: true, model: "mock", latencyMs: 40 });
  });

  it("sends a tiny request at the highest priority", async () => {
    const brain = createMockBrain({ [HEALTH_PURPOSE]: [{ ok: true }] });
    await checkBrainHealth(brain);
    expect(brain.calls).toHaveLength(1);
    expect(brain.calls[0]?.purpose).toBe("health");
    expect(brain.calls[0]?.messages.map((m) => m.role)).toEqual(["system", "user"]);
  });

  it("reports the error instead of throwing when the call fails", async () => {
    const brain = createMockBrain({
      [HEALTH_PURPOSE]: [mockFailure(brainError("network", "refused"))],
    });
    let clock = 0;
    const health = await checkBrainHealth(brain, { now: () => (clock += 5) });
    expect(health).toMatchObject({ ok: false, model: null, error: { kind: "network" } });
    expect(health.latencyMs).toBeGreaterThan(0);
  });

  it("reports a reply that is not the expected JSON as a failure", async () => {
    const brain = createMockBrain({ [HEALTH_PURPOSE]: [mockRaw("hello"), mockRaw("hello again")] });
    const health = await checkBrainHealth(brain);
    expect(health).toMatchObject({ ok: false, error: { kind: "invalid_output" } });
  });

  it("can be cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    const brain = createMockBrain({ [HEALTH_PURPOSE]: [{ ok: true }] });
    expect(await checkBrainHealth(brain, { signal: controller.signal })).toMatchObject({
      ok: false,
      error: { kind: "aborted" },
    });
  });
});

describe("describeHealth", () => {
  it("makes one readable line for either outcome", () => {
    expect(describeHealth({ ok: true, model: "llama3.2", latencyMs: 412.4 })).toBe(
      "ok: llama3.2 answered in 412 ms",
    );
    expect(
      describeHealth({
        ok: false,
        model: null,
        latencyMs: 1,
        error: brainError("timeout", "slow"),
      }),
    ).toBe("failed: timeout: slow");
  });
});
