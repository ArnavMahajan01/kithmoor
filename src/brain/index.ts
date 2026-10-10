// Model access: the Brain interface, adapters, queue, call logging, embeddings.
// Expected failures (rejected action, invalid model output) are returned, not thrown.
//
// Node-only code (the file call log in call-log-file.ts) is not exported here, so the browser build never pulls it in.

export * from "./types";
export * from "./errors";
export * from "./schema";
export * from "./parse";
export * from "./timeouts";
export * from "./tokens";
export * from "./http";
export * from "./openai-compatible-client";
export * from "./adapter-base";
export * from "./queue";
export * from "./call-log";
export * from "./health";
export * from "./warmup";
export * from "./factory";
export * from "./adapters/mock";
export * from "./adapters/ollama";
export * from "./adapters/replay";
export * from "./embeddings/types";
export * from "./embeddings/similarity";
export * from "./embeddings/mock";
export * from "./embeddings/ollama";
export * from "./embeddings/cache";
