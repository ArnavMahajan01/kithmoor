/** Put in the `default` branch of a `switch` over a union so adding a variant becomes a compile error. */
export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`);
}
