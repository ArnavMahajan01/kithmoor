import { expect, it } from "vitest";
import { chatReply, stubFetch } from "@brain/test-support";
import { testConnection } from "./test-connection";
const configuration = {
  provider: "ollama",
  ollamaUrl: "http://localhost:11434",
  ollamaModel: "test-model",
} as const;
it("tests the chosen draft model with the structured health request", async () => {
  const { fetch, requests } = stubFetch(() => chatReply('{"ok":true}'));
  const result = await testConnection(configuration, { fetch });
  expect(result).toMatchObject({ ok: true, model: "stub-model" });
  expect(requests).toHaveLength(1);
});
it("reports a failed connection and rejects non-HTTP drafts", async () => {
  const { fetch, requests } = stubFetch(() => {
    throw Error("refused");
  });
  expect(await testConnection(configuration, { fetch })).toMatchObject({ ok: false });
  expect(
    await testConnection({ ...configuration, ollamaUrl: "file:///tmp/model" }, { fetch }),
  ).toMatchObject({ ok: false, latencyMs: 0 });
  expect(requests).toHaveLength(1);
});
