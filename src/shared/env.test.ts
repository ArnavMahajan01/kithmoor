import { afterEach, describe, expect, it, vi } from "vitest";
import { isDevBuild, parseEnv } from "./env";

describe("parseEnv", () => {
  it("applies defaults when keys are missing", () => {
    expect(parseEnv({})).toEqual({
      BRAIN_PROVIDER: "mock",
      OLLAMA_URL: "http://localhost:11434",
      LOG_LEVEL: "info",
    });
  });

  it("validates provider limits without changing defaults", () => {
    expect(parseEnv({ OLLAMA_MAX_CONCURRENT: "2", OLLAMA_NUM_PARALLEL: "2" })).toMatchObject({
      OLLAMA_MAX_CONCURRENT: 2,
      OLLAMA_NUM_PARALLEL: 2,
    });
    for (const value of ["0", "17", "1.5", "no"])
      expect(() => parseEnv({ OLLAMA_MAX_CONCURRENT: value })).toThrow("OLLAMA_MAX_CONCURRENT");
  });

  it("treats blank values as missing", () => {
    const env = parseEnv({ BRAIN_PROVIDER: "", OLLAMA_MODEL: "" });
    expect(env.BRAIN_PROVIDER).toBe("mock");
    expect(env.OLLAMA_MODEL).toBeUndefined();
  });

  it("keeps valid values", () => {
    const env = parseEnv({
      BRAIN_PROVIDER: "ollama",
      OLLAMA_MODEL: "some-model",
      CLOUD_PROXY_URL: "https://proxy.example.com",
      LOG_LEVEL: "debug",
    });
    expect(env.BRAIN_PROVIDER).toBe("ollama");
    expect(env.OLLAMA_MODEL).toBe("some-model");
    expect(env.CLOUD_PROXY_URL).toBe("https://proxy.example.com");
    expect(env.LOG_LEVEL).toBe("debug");
  });

  it("ignores unrelated keys", () => {
    expect(parseEnv({ PATH: "/usr/bin" })).not.toHaveProperty("PATH");
  });

  it("lists every bad key in one readable error", () => {
    const parse = () =>
      parseEnv({ BRAIN_PROVIDER: "gpt", OLLAMA_URL: "not a url", LOG_LEVEL: "loud" });
    expect(parse).toThrow(/Invalid environment variables/);
    expect(parse).toThrow(/BRAIN_PROVIDER/);
    expect(parse).toThrow(/OLLAMA_URL/);
    expect(parse).toThrow(/LOG_LEVEL/);
  });
});

describe("isDevBuild", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is true under test and development", () => {
    expect(isDevBuild()).toBe(true);
    vi.stubEnv("NODE_ENV", "development");
    expect(isDevBuild()).toBe(true);
  });

  it("is false in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(isDevBuild()).toBe(false);
  });
});
