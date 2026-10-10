import { parseArgs } from "node:util";
import { z } from "zod";
import { err, ok, type Result } from "@shared/result";

export const USAGE = "Usage: npm run demo -- [--seed <whole number>] [--help]";

const ArgsSchema = z.object({
  seed: z.coerce.number().int().default(42),
  help: z.boolean().default(false),
});

export type DemoArgs = z.infer<typeof ArgsSchema>;

/** Parses the command line. Bad input becomes a short readable message, never a stack trace. */
export function parseDemoArgs(argv: readonly string[]): Result<DemoArgs, string> {
  try {
    const { values } = parseArgs({
      args: [...argv],
      options: { seed: { type: "string" }, help: { type: "boolean" } },
      strict: true,
      allowPositionals: false,
    });
    const parsed = ArgsSchema.safeParse(values);
    if (parsed.success) return ok(parsed.data);
    return err(z.prettifyError(parsed.error));
  } catch (error) {
    return err(error instanceof Error ? error.message : String(error));
  }
}
