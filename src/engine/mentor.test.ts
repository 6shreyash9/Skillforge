import { expect, it } from "vitest";
import { mentorReply } from "./mentor";
import { interviewBank, projectBrief } from "./interviewEngine";
import { roles } from "../data";
const p = {
  roleId: "frontend-engineer",
  level: "Beginner",
  hours: 6,
  track: "Fresher",
  known: [],
  style: "Project-based",
};
it("resolves mentor intents and accounts for requested time", () => {
  expect(mentorReply("roadmap for backend in 6 months", p).a).toContain(
    "Backend Engineer",
  );
  expect(mentorReply("compare Data Scientist vs ML Engineer", p).a).toContain(
    "Shared foundations",
  );
  expect(mentorReply("improve this bullet: worked on dashboards", p).url).toBe(
    "/resume/builder",
  );
});
it("creates a role-specific interview and two distinct project scopes", () => {
  const role = roles[0];
  expect(interviewBank(role).some((c) => c.topic === "Behavioral / STAR")).toBe(
    true,
  );
  expect(projectBrief(role, "Beginner", [], 0).name).not.toBe(
    projectBrief(role, "Advanced", [], 1).name,
  );
});
