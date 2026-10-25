import { createMockBrain } from "@brain/adapters/mock";
import type { Brain } from "@brain/types";

/** Scripted decisions pass the same schema/plan checks as a model. No game rules live here. */
export function createDemoBrain(relaxed = false, decisionDelayMs = 500): Brain {
  const decisions = new Map<string, number>();
  let turn = 0,
    reply = 0;
  const mock = createMockBrain((call) => {
    const text = call.messages.map((message) => message.content).join("\n");
    const who = /You are (Mara|Tom|Elda)\b/.exec(text)?.[1] ?? "Tom";
    if (call.purpose === "decision") {
      const count = decisions.get(who) ?? 0;
      decisions.set(who, count + 1);
      if (relaxed && who === "Mara")
        return {
          thought: "There is work to do at the chapel this morning.",
          intent: "Visit the chapel",
          say: null,
          plan: count === 0 ? [{ type: "move_to", place: "the chapel" }] : [],
        };
      if (count === 0)
        return {
          thought: "A morning walk to the well before work.",
          intent: "Walk to the well",
          say: null,
          plan: [{ type: "move_to", place: "the well" }],
        };
      if (who === "Tom" && count === 1)
        return {
          thought: "Elda might know how the morning is going.",
          intent: "Ask Elda about the village",
          say: null,
          plan: [{ type: "say", to: "Elda", text: "Morning, Elda. Did you hear the chapel bell?" }],
        };
      if (!relaxed && who === "Elda" && count === 2)
        return {
          thought: "Mara has just arrived too.",
          intent: "Speak with Mara",
          say: null,
          plan: [{ type: "say", to: "Mara", text: "Morning, Mara. Is the square busy today?" }],
        };
      return {
        thought:
          who === "Tom"
            ? "The river will be quiet enough to fish later."
            : "A quiet morning in the village.",
        intent: "Enjoy the morning",
        say: null,
        plan: [],
      };
    }
    if (call.purpose === "turn") {
      const lines = [
        "Good morning. Yes, I heard it from the square.",
        "I will head to the river when the morning work is done.",
        "It is peaceful by the water at this hour.",
        "Then I will see you later. Take care.",
      ];
      const index = turn++;
      return {
        say: lines[index % lines.length],
        thought: "It is good to catch up.",
        endConversation: index % 4 === 3,
      };
    }
    if (call.purpose === "reply") {
      const last = reply++;
      return {
        say:
          last === 0
            ? "Morning, newcomer. The river is quiet today. How can I help?"
            : "You can borrow my fishing rod. Bring it back when you are done.",
        thought: "A friendly visitor.",
        endConversation: last > 0,
        offer: last > 0 ? "fishing rod" : null,
      };
    }
    if (call.purpose === "quick-replies")
      return {
        options: ["Could I borrow your rod?", "Have you heard any news?", "How is the fishing?"],
      };
    return undefined;
  });
  return {
    async think(request) {
      if (["decision", "turn", "reply"].includes(request.purpose)) {
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            request.purpose === "turn"
              ? relaxed
                ? 2800
                : 1600
              : request.purpose === "decision"
                ? decisionDelayMs
                : 500,
          ),
        );
        if (request.purpose === "reply") {
          const line =
            reply === 0
              ? "Morning, newcomer. The river is quiet today. How can I help?"
              : "You can borrow my fishing rod. Bring it back when you are done.";
          for (let n = 6; n < line.length; n += 9) {
            if (request.signal?.aborted) break;
            request.onSay?.(line.slice(0, n));
            await new Promise((resolve) => setTimeout(resolve, 70));
          }
        }
      }
      return mock.think(request);
    },
  };
}
