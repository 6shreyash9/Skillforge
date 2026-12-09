import { skillById, type Role } from "../data";
export interface InterviewCard {
  topic: string;
  prompt: string;
  outline: string[];
}
export function interviewBank(role: Role): InterviewCard[] {
  return [
    ...role.interviewTopics.map((topic, i) => ({
      topic,
      prompt:
        "How would you address " +
        topic.toLowerCase() +
        " while working on " +
        (role.projects[i % role.projects.length] || "your latest project") +
        "?",
      outline: [
        "Define the requirement and a measurable success criterion.",
        "Explain the trade-off between two approaches to " +
          topic.toLowerCase() +
          ".",
        "Show how you would test the outcome, including a failure case.",
      ],
    })),
    ...role.skills.slice(0, 5).map((r) => {
      const s = skillById[r.skillId];
      return {
        topic: s.name,
        prompt:
          s.tasks[0] +
          " Walk through your approach and how you would validate it.",
        outline: [s.why, ...s.ladder.slice(0, 2)],
      };
    }),
    {
      topic: "Behavioral / STAR",
      prompt:
        "Tell me about a time a technical decision you made needed to change.",
      outline: [
        "Situation — describe the original constraint.",
        "Task — specify what you owned.",
        "Action — explain the evidence that changed your decision.",
        "Result — quantify the outcome and say what you learned.",
      ],
    },
  ];
}
export function projectBrief(
  role: Role,
  level: string,
  chosen: string[],
  variation: number,
) {
  const base = role.projects[variation % role.projects.length];
  const selected = chosen.map((id) => skillById[id]?.name).filter(Boolean);
  const stack = Array.from(new Set([...selected, ...role.tools])).slice(
    0,
    level === "Beginner" ? 3 : 5,
  );
  return {
    name: base,
    stack,
    scope:
      level === "Beginner"
        ? "Deliver one end-to-end workflow with a small reproducible example."
        : level === "Intermediate"
          ? "Support two realistic workflows and measure the impact of a technical decision."
          : "Design for operational failure, compare alternatives, and document a reproducible evaluation.",
    milestones: [
      "Write an acceptance test for the primary workflow of " + base + ".",
      "Implement the smallest usable version with " +
        stack.slice(0, 2).join(" and ") +
        ".",
      level === "Beginner"
        ? "Test one normal input and one edge case."
        : "Evaluate an alternative design against a baseline, including a failure case.",
      "Record the demo and publish the setup steps, results, and limitations.",
    ],
    bullet:
      "Built " +
      base +
      " using " +
      stack.slice(0, 2).join(" and ") +
      " to [user outcome], measured by [verified result].",
  };
}
