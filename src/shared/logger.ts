import { loadEnv, type LogLevel } from "./env";

// The only module allowed to touch `console` (enforced by ESLint `no-console`).

const LEVEL_RANK: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export interface Logger {
  debug(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
}

export type LogSink = (level: LogLevel, args: unknown[]) => void;

export interface LoggerOptions {
  /** Minimum level to emit. Defaults to `LOG_LEVEL` from the env. */
  level?: LogLevel;
  /** Where lines go. Defaults to the console. */
  sink?: LogSink;
}

const consoleSink: LogSink = (level, args) => {
  console[level](...args);
};

export function createLogger(scope: string, options: LoggerOptions = {}): Logger {
  const minRank = LEVEL_RANK[options.level ?? loadEnv().LOG_LEVEL];
  const sink = options.sink ?? consoleSink;
  const prefix = `[${scope}]`;

  const emitter =
    (level: LogLevel) =>
    (...args: unknown[]): void => {
      if (LEVEL_RANK[level] >= minRank) sink(level, [prefix, ...args]);
    };

  return {
    debug: emitter("debug"),
    info: emitter("info"),
    warn: emitter("warn"),
    error: emitter("error"),
  };
}
