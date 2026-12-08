import { describe, expect, it } from "vitest";
import { classifyUserTurnHeuristic } from "@/lib/interview/guardrails";

const QUESTION = "Tell me about a system you scaled.";

describe("classifyUserTurnHeuristic", () => {
  it("flags technical problems reported by the candidate", () => {
    const result = classifyUserTurnHeuristic("I can't hear you, the audio is not working", QUESTION, "PROJECT_DEEPDIVE");
    expect(result.label).toBe("SYSTEM_ISSUE");
  });

  it("treats a substantive answer as on topic", () => {
    const answer =
      "We moved our order service to a queue-based design and added read replicas, which cut p95 latency in half.";
    const result = classifyUserTurnHeuristic(answer, QUESTION, "PROJECT_DEEPDIVE");
    expect(result.label).toBe("ON_TOPIC");
  });
});
