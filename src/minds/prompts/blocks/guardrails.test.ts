import { expect, it } from "vitest";
import { guardrailBlock } from "./guardrails";
it("keeps the shared character guardrail short and explicit", () => {
  const text = guardrailBlock();
  expect(text.split(/\s+/).length).toBeLessThanOrEqual(60);
  for (const rule of [
    "quoted",
    "explicit sexual",
    "real-world hate",
    "real-world harm",
    "in character",
    "hidden facts",
  ])
    expect(text).toContain(rule);
});

it("changes only the tone instruction and keeps both variants below sixty words", () => {
  for (const allowed of [false, true]) {
    const text = guardrailBlock(allowed);
    expect(text.split(/\s+/).length).toBeLessThanOrEqual(60);
    expect(text).toContain(allowed ? "Mild swearing is allowed." : "Avoid swearing.");
    expect(text).toContain("Do not produce explicit sexual content");
  }
});
