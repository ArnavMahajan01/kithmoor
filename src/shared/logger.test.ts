import { describe, expect, it } from "vitest";
import type { LogLevel } from "./env";
import { createLogger, type LogSink } from "./logger";

function capture(): { sink: LogSink; lines: [LogLevel, unknown[]][] } {
  const lines: [LogLevel, unknown[]][] = [];
  return { sink: (level, args) => lines.push([level, args]), lines };
}

describe("createLogger", () => {
  it("prefixes each line with the scope", () => {
    const { sink, lines } = capture();
    createLogger("sim", { level: "debug", sink }).info("tick", 3);
    expect(lines).toEqual([["info", ["[sim]", "tick", 3]]]);
  });

  it("drops lines below the configured level", () => {
    const { sink, lines } = capture();
    const log = createLogger("brain", { level: "warn", sink });
    log.debug("d");
    log.info("i");
    log.warn("w");
    log.error("e");
    expect(lines.map(([level]) => level)).toEqual(["warn", "error"]);
  });

  it("emits every level at debug", () => {
    const { sink, lines } = capture();
    const log = createLogger("x", { level: "debug", sink });
    log.debug("d");
    log.info("i");
    log.warn("w");
    log.error("e");
    expect(lines).toHaveLength(4);
  });
});
