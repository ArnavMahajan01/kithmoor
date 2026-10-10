import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { mockEmbedding } from "./embeddings/mock";

// A tiny stand-in for an Ollama server, for tests and for trying the tools without installing Ollama. Node only; it
// is not exported from src/brain/index.ts, so it never reaches the browser build.
//
// It speaks just enough of Ollama's API: `/v1/chat/completions` (answering with an object built from the requested
// JSON Schema), `/v1/embeddings` (hash-based vectors), and `/api/generate` (model load). It is not a model.

export interface FakeOllamaOptions {
  /** Wait this long before answering, to simulate a slow model. */
  readonly delayMs?: number;
  /** Answer every request with this error status instead. */
  readonly failStatus?: number;
  /** The text for a chat reply, if you want something other than a sample built from the schema. */
  readonly chatContent?: (body: unknown) => string;
}

export interface FakeOllama {
  /** `http://127.0.0.1:<port>`, usable as OLLAMA_URL. */
  readonly url: string;
  /** Every request received, as `METHOD /path`. */
  readonly requests: string[];
  close(): Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A small value that satisfies a JSON Schema: first enum value, "text", 1, true, [], and required object fields. */
export function sampleFromSchema(schema: unknown): unknown {
  if (!isRecord(schema)) return null;
  if (Array.isArray(schema["enum"])) return schema["enum"][0];
  switch (schema["type"]) {
    case "object": {
      const properties = isRecord(schema["properties"]) ? schema["properties"] : {};
      return Object.fromEntries(
        Object.entries(properties).map(([name, sub]) => [name, sampleFromSchema(sub)]),
      );
    }
    case "array":
      return [];
    case "string":
      return "text";
    case "integer":
    case "number":
      return 1;
    case "boolean":
      return true;
    default:
      return null;
  }
}

function readBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    let text = "";
    request.on("data", (chunk: Buffer) => {
      text += chunk.toString("utf8");
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(text) as unknown);
      } catch {
        resolve(undefined);
      }
    });
  });
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function chatContentFor(body: unknown): string {
  const format = isRecord(body) ? body["response_format"] : undefined;
  const jsonSchema = isRecord(format) ? format["json_schema"] : undefined;
  const schema = isRecord(jsonSchema) ? jsonSchema["schema"] : undefined;
  return JSON.stringify(sampleFromSchema(schema));
}

export async function startFakeOllama(options: FakeOllamaOptions = {}): Promise<FakeOllama> {
  const requests: string[] = [];

  const server: Server = createServer((request, response) => {
    void (async () => {
      const path = new URL(request.url ?? "/", "http://fake").pathname;
      requests.push(`${request.method ?? "GET"} ${path}`);
      const body = await readBody(request);

      if (options.delayMs !== undefined) {
        await new Promise((resolve) => setTimeout(resolve, options.delayMs));
      }
      if (options.failStatus !== undefined) {
        send(response, options.failStatus, { error: "the fake server was told to fail" });
        return;
      }

      if (request.method === "POST" && path === "/v1/chat/completions") {
        const content = (options.chatContent ?? chatContentFor)(body);
        send(response, 200, {
          id: "chatcmpl-fake",
          model: isRecord(body) && typeof body["model"] === "string" ? body["model"] : "fake",
          choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
          usage: { prompt_tokens: 20, completion_tokens: Math.ceil(content.length / 4) },
        });
      } else if (request.method === "POST" && path === "/v1/embeddings") {
        const input =
          isRecord(body) && Array.isArray(body["input"]) ? (body["input"] as unknown[]) : [];
        send(response, 200, {
          object: "list",
          data: input.map((text, index) => ({
            object: "embedding",
            index,
            embedding: mockEmbedding(String(text), 16),
          })),
          model: isRecord(body) ? body["model"] : "fake",
        });
      } else if (request.method === "POST" && path === "/api/generate") {
        send(response, 200, { done: true, done_reason: "load" });
      } else {
        send(response, 404, { error: "not found" });
      }
    })();
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}
