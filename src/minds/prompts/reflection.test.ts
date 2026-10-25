import { describe, expect, it } from "vitest";
import { profileOf } from "../cast";
import { record } from "../memory/test-support";
import { cast, mara } from "../test-support";
import {
  buildInsightsPrompt,
  buildPlanDayPrompt,
  buildQuestionsPrompt,
  PLAN_DAY_PROMPT_VERSION,
  REFLECT_INSIGHTS_PROMPT_VERSION,
  REFLECT_QUESTIONS_PROMPT_VERSION,
  type ReflectionPrompt,
} from "./reflection";

const profile = profileOf(cast, mara);
const now = { day: 1, minute: 23 * 60 };
const whole = (prompt: ReflectionPrompt) =>
  `${prompt.system}\n\n--- user ---\n\n${prompt.messages.map((m) => m.content).join("\n")}`;

const today = [
  record(mara, "You picked up the chapel key.", { day: 1, minute: 400 }),
  record(
    mara,
    'The newcomer said to you: "Who keeps the keys?"',
    { day: 1, minute: 900 },
    { importance: 7 },
  ),
  record(mara, "Tom waited 20 minutes, fishing.", { day: 1, minute: 1000 }, { count: 3 }),
];

describe("reflection prompts", () => {
  it("have their own versions", () => {
    expect(REFLECT_QUESTIONS_PROMPT_VERSION).toBe("reflect-questions@4");
    expect(REFLECT_INSIGHTS_PROMPT_VERSION).toBe("reflect-insights@5");
    expect(PLAN_DAY_PROMPT_VERSION).toBe("plan-day@5");
  });

  it("questions: the day's memories with relative times, asking for at most 3 questions (snapshot)", () => {
    const prompt = buildQuestionsPrompt({ profile, memories: today, now });
    expect(prompt.messages).toHaveLength(1);
    expect(whole(prompt)).toContain('{"questions": ["<question>", ...]}');
    expect(whole(prompt)).toContain("- This afternoon: The newcomer said to you:");
    expect(whole(prompt)).toMatchSnapshot();
  });

  it("keeps the reflection prefix while days and recalled memories change", () => {
    const before = buildQuestionsPrompt({ profile, memories: today, now });
    const after = buildQuestionsPrompt({ profile, memories: [], now: { day: 2, minute: 10 } });
    expect(after.system).toBe(before.system);
    expect(after.messages).not.toEqual(before.messages);
  });

  it("questions: says so when nothing much happened", () => {
    expect(whole(buildQuestionsPrompt({ profile, memories: [], now }))).toContain("Nothing much.");
  });

  it("insights: each question with its own memories, and the optional relationship changes (snapshot)", () => {
    const prompt = buildInsightsPrompt({
      profile,
      now,
      questions: [
        { question: "Why does the newcomer care about the keys?", memories: today.slice(0, 2) },
        { question: "Is Tom watching the chapel?", memories: [] },
      ],
    });
    const text = whole(prompt);
    expect(text).toContain("## Question 1: Why does the newcomer care about the keys?");
    expect(text).toContain('"relationshipChanges"');
    expect(text).toMatchSnapshot();
  });

  it("plan-day: goals, pinned goals, conclusions and the opinion so far (snapshot)", () => {
    const prompt = buildPlanDayPrompt({
      profile,
      now,
      goals: ["Open the chapel and tend its candles"],
      pinnedGoals: ["Keep the relic safe until you decide what's right"],
      reflections: [{ time: now, text: "The newcomer is too curious about the keys." }],
      opinionOfPlayer: "",
    });
    const text = whole(prompt);
    expect(text).toContain("## Goals you will keep no matter what\n- Keep the relic safe");
    expect(text).not.toContain("What you made of the newcomer so far");
    expect(text).toContain('"opinionOfPlayer"');
    expect(text).toMatchSnapshot();
  });
});
