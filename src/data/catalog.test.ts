import { describe, it, expect } from "vitest";
import { roles, skills, resources, skillById, roleById } from "./index";
describe("catalog integrity", () => {
  it("resolves every role, course and quiz reference", () => {
    expect(roles.length).toBeGreaterThanOrEqual(40);
    expect(skills.length).toBeGreaterThanOrEqual(200);
    expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
    const lessons = new Map(resources.map((r) => [r.id, r]));
    for (const r of roles) {
      expect(
        r.skills.every(
          (s) => skillById[s.skillId] && s.weight >= 1 && s.weight <= 5,
        ),
      ).toBe(true);
      expect(r.relatedRoles.every((id) => id !== r.id && roleById[id])).toBe(
        true,
      );
    }
    for (const s of skills) {
      expect(s.resources.length).toBeGreaterThanOrEqual(3);
      expect(s.resources.length).toBeLessThanOrEqual(6);
      expect(s.resources.every((id) => lessons.get(id)?.skillId === s.id)).toBe(
        true,
      );
      expect(s.quiz.length).toBeGreaterThanOrEqual(5);
      expect(
        s.quiz.every((q) => q.options[q.answer] && q.options.length >= 3),
      ).toBe(true);
    }
  });
  it("has acyclic prerequisites throughout the library", () => {
    const done = new Set<string>();
    const visit = (id: string, stack: Set<string>) => {
      if (done.has(id)) return;
      expect(stack.has(id), id).toBe(false);
      expect(skillById[id]).toBeDefined();
      stack.add(id);
      skillById[id].prerequisites.forEach((k) => visit(k, stack));
      stack.delete(id);
      done.add(id);
    };
    skills.forEach((s) => visit(s.id, new Set()));
  });
});
