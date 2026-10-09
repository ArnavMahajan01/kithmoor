import { z } from "zod";
import { isId, type IdOf, type IdPrefix } from "./ids";

/** Zod schema for one id kind, using the same rules as the constructors in `ids.ts`. */
export function idSchema<P extends IdPrefix>(prefix: P) {
  return z.custom<IdOf<P>>((value) => typeof value === "string" && isId(prefix, value), {
    message: `Expected a ${prefix} id like "${prefix}:name"`,
  });
}
