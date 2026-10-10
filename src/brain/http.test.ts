import { describe, expect, it } from "vitest";
import { joinUrl, postJson } from "./http";
import { expectErr, expectOk, hangingResponder, stubFetch } from "./test-support";

describe("joinUrl", () => {
  it("joins with exactly one slash", () => {
    expect(joinUrl("http://host/v1", "chat/completions")).toBe("http://host/v1/chat/completions");
    expect(joinUrl("http://host/v1/", "/chat/completions")).toBe("http://host/v1/chat/completions");
    expect(joinUrl("http://host///", "v1")).toBe("http://host/v1");
  });
});

describe("postJson", () => {
  it("sends the body as JSON and returns the parsed reply", async () => {
    const { fetch, requests } = stubFetch(() => Response.json({ hello: "world" }));
    const reply = expectOk(await postJson("http://h/x", { a: 1 }, { fetch }));
    expect(reply).toEqual({ hello: "world" });
    expect(requests[0]).toMatchObject({
      url: "http://h/x",
      method: "POST",
      body: { a: 1 },
      headers: { "content-type": "application/json" },
    });
    expect(requests[0]?.headers).not.toHaveProperty("authorization");
  });

  it("sends a bearer token only when there is a key", async () => {
    const { fetch, requests } = stubFetch(() => Response.json({}));
    await postJson("http://h/x", {}, { fetch, apiKey: "secret" });
    await postJson("http://h/x", {}, { fetch, apiKey: "" });
    expect(requests[0]?.headers["authorization"]).toBe("Bearer secret");
    expect(requests[1]?.headers).not.toHaveProperty("authorization");
  });

  it("maps an error status to an http error with the status and start of the body", async () => {
    const { fetch } = stubFetch(() => new Response("model 'x' not found", { status: 404 }));
    const error = expectErr(await postJson("http://h/x", {}, { fetch }));
    expect(error).toEqual({
      kind: "http",
      status: 404,
      message: "the model server answered 404: model 'x' not found",
    });
  });

  it("cuts a long error body", async () => {
    const { fetch } = stubFetch(() => new Response("e".repeat(5000), { status: 500 }));
    const error = expectErr(await postJson("http://h/x", {}, { fetch }));
    expect(error.message.length).toBeLessThan(300);
  });

  it("maps a failed connection to a network error", async () => {
    const { fetch } = stubFetch(() => {
      throw new TypeError("fetch failed");
    });
    const error = expectErr(await postJson("http://h/x", {}, { fetch }));
    expect(error.kind).toBe("network");
    expect(error.message).toContain("fetch failed");
  });

  it("maps a reply that is not JSON to bad_response", async () => {
    const { fetch } = stubFetch(() => new Response("<html>oops</html>", { status: 200 }));
    expect(expectErr(await postJson("http://h/x", {}, { fetch })).kind).toBe("bad_response");
  });

  it("reports a cancel as aborted and a timeout as timeout", async () => {
    const { fetch } = stubFetch(hangingResponder);
    const controller = new AbortController();
    const pending = postJson("http://h/x", {}, { fetch, signal: controller.signal });
    controller.abort();
    expect(expectErr(await pending).kind).toBe("aborted");

    const timeout = await postJson("http://h/x", {}, { fetch, signal: AbortSignal.timeout(10) });
    expect(expectErr(timeout).kind).toBe("timeout");
  });
});
