import { describe, expect, it } from "vitest";
import { roles, skills, skillById } from "../data";
import {
  calendarText,
  generateRoadmap,
  matchSkills,
  nextQuestion,
  quizDifficulty,
  recommendNext,
  skillMatcher,
  weeklyPlan,
  type LearningProfile,
} from "./learning";

const role = roles.find((r) => r.id === "frontend-engineer")!;
const profile: LearningProfile = {
  roleId: role.id,
  level: "Beginner",
  known: [],
  hours: 6,
  style: "Guided courses",
  track: "Fresher",
};
const anchor = new Date(2026, 0, 5, 12);

describe("skill matching", () => {
  it("resolves aliases on token boundaries", () => {
    expect(matchSkills("JS, k8s and sklearn").map((s) => s.id)).toEqual(
      expect.arrayContaining(["javascript", "kubernetes", "scikit-learn"]),
    );
    expect(
      matchSkills("superjavascriptlibrary").map((s) => s.id),
    ).not.toContain("javascript");
    expect(
      matchSkills("Built a Node.js service ready to go live").map((s) => s.id),
    ).toEqual(["nodejs"]);
  });
  it("scores full coverage and labels missing requirements", () => {
    const text = role.skills
      .map((item) => skillById[item.skillId].name)
      .join(", ");
    expect(skillMatcher(text, role).score).toBe(100);
    const empty = skillMatcher("", role);
    expect(empty.score).toBe(0);
    expect(empty.missingCritical.map((s) => s.id).sort()).toEqual(
      role.skills
        .filter((r) => r.required)
        .map((r) => r.skillId)
        .sort(),
    );
    const extra = skills.find(
      (s) => !role.skills.some((item) => item.skillId === s.id),
    )!;
    expect(
      skillMatcher("", role, extra.name).missingCritical.map((s) => s.id),
    ).toContain(extra.id);
  });
});

describe("roadmap generation", () => {
  it("emits dependencies first, without duplicates, and excludes known skills", () => {
    const initial = generateRoadmap(profile, anchor);
    expect(initial.length).toBeGreaterThan(1);
    const ids = initial.map((n) => n.skill.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [i, node] of initial.entries())
      for (const dep of node.skill.prerequisites)
        expect(ids.indexOf(dep)).toBeLessThan(i);
    const next = generateRoadmap({ ...profile, known: [ids[0]] }, anchor);
    expect(next.map((n) => n.skill.id)).not.toContain(ids[0]);
  });
  it("allocates all hours within weekly limits and exports exclusive end dates", () => {
    const plan = generateRoadmap(profile, anchor);
    expect(plan[0].start).toBe("2026-01-05");
    const weeks = weeklyPlan(plan, 6);
    expect(weeks.every((w) => w.hours > 0 && w.hours <= 6)).toBe(true);
    expect(weeks.reduce((h, w) => h + w.hours, 0)).toBe(
      plan.reduce((h, n) => h + n.hours, 0),
    );
    expect(
      calendarText(
        [{ ...plan[0], start: "2026-01-05", end: "2026-01-05" }],
        anchor,
      ),
    ).toContain("DTEND;VALUE=DATE:20260106");
    expect(
      generateRoadmap({ ...profile, hours: 12 }, anchor).at(-1)!.end <
        plan.at(-1)!.end,
    ).toBe(true);
  });
  it("recommends a reachable skill until all skills are covered", () => {
    const plan = generateRoadmap(profile, anchor);
    const first = recommendNext(profile, {});
    expect(first?.prerequisites.length).toBe(0);
    expect(
      recommendNext(
        profile,
        Object.fromEntries(plan.map((n) => [n.skill.id, "done"])),
      ),
    ).toBeUndefined();
  });
});

describe("adaptive assessment", () => {
  it("steps up after two correct answers and down after a miss", () => {
    expect(quizDifficulty(1, 1, true)).toEqual({ difficulty: 2, streak: 0 });
    expect(quizDifficulty(2, 0, false)).toEqual({ difficulty: 1, streak: 0 });
  });
  it("chooses unanswered questions at the closest difficulty", () => {
    const s = skills.find((s) => s.quiz.length >= 5)!;
    const seen: number[] = [];
    for (let i = 0; i < s.quiz.length; i++) {
      const idx = nextQuestion(s, seen, 2)!;
      expect(seen).not.toContain(idx);
      seen.push(idx);
    }
    expect(nextQuestion(s, seen, 2)).toBeUndefined();
  });
});
