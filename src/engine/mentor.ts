import Fuse from "fuse.js";
import { roles, skills, type Role } from "../data";
import { generateRoadmap, matchSkills, type LearningProfile } from "./learning";
import { boostBullet } from "./resumeTools";
const roleSearch = new Fuse(roles, {
  keys: ["name", "id"],
  threshold: 0.46,
  ignoreLocation: true,
});
function findRole(term: string): Role | undefined {
  const q = term
    .toLowerCase()
    .trim()
    .replace(/^(a|an) /, "");
  if (/^(ml|machine learning)$/.test(q))
    return roles.find((r) => r.id === "ml-engineer");
  return (
    roles.find((r) => q.includes(r.name.toLowerCase())) ||
    roles.find((r) => r.name.toLowerCase().includes(q)) ||
    roleSearch.search(q)[0]?.item
  );
}
export function mentorReply(
  query: string,
  profile: LearningProfile,
): { a: string; url?: string; label?: string } {
  if (/bullet/i.test(query)) {
    const raw = query
      .split(/bullet\s*:?/i)
      .slice(1)
      .join(" ")
      .trim();
    if (!raw)
      return {
        a: "Paste a bullet after “Improve this bullet:” and include the technology and a result you can verify.",
      };
    const b = boostBullet(raw);
    return {
      a: [b.variants[0], ...b.prompts].join(" "),
      url: "/resume/builder",
      label: "Open bullet booster",
    };
  }
  if (/compare|\bvs\.?\b|versus/i.test(query)) {
    const [l, r] = query
      .replace(/^.*?compare\s*/i, "")
      .split(/\s+(?:vs\.?|versus|and|with)\s+/i);
    const a = l && findRole(l),
      b = r && findRole(r);
    if (a && b) {
      const common = a.skills
        .filter((s) => b.skills.some((t) => t.skillId === s.skillId))
        .map((s) => skills.find((t) => t.id === s.skillId)?.name);
      return {
        a:
          a.name +
          " — " +
          a.overview +
          " " +
          b.name +
          " — " +
          b.overview +
          " Shared foundations: " +
          (common.slice(0, 3).join(", ") ||
            "start with the core skills on each role page") +
          ".",
        url: "/careers/" + b.id,
        label: "Explore " + b.name,
      };
    }
  }
  const roleTerm = query.match(
    /(?:for|into)\s+(.+?)(?:\s+in\s+\d|[?!.]|$)/i,
  )?.[1];
  const role =
    (roleTerm && findRole(roleTerm)) ||
    roles.find((r) => r.id === profile.roleId) ||
    roles[0];
  if (/roadmap|plan|next|after|learn|comes/i.test(query)) {
    const known = matchSkills(query).map((s) => s.id),
      plan = generateRoadmap({
        ...profile,
        roleId: role.id,
        known: [...new Set([...profile.known, ...known])],
      });
    const first = plan[0];
    if (first) {
      const months = query.match(/(\d+)\s*months?/i),
        hours = plan.reduce((s, n) => s + n.hours, 0);
      return {
        a:
          "For " +
          role.name +
          ", start with " +
          first.skill.name +
          ". " +
          first.skill.why +
          " Then work through " +
          (plan
            .slice(1, 3)
            .map((n) => n.skill.name)
            .join(" and ") || "a portfolio project") +
          ". " +
          (months
            ? "For a " +
              months[1] +
              "-month plan, budget about " +
              Math.ceil(hours / Math.max(1, +months[1] * 4.35)) +
              " hours a week."
            : "Allow around " + first.hours + " hours for the first skill."),
        url: "/skills/" + first.skill.id,
        label: "Study " + first.skill.name,
      };
    }
  }
  const s = matchSkills(query)[0];
  if (s)
    return {
      a: s.why + " Start with " + s.ladder[0] + ".",
      url: "/skills/" + s.id,
      label: "Open skill guide",
    };
  return {
    a: "I can help with the career atlas, learning plans, skill comparisons, and résumé bullets. Try “Roadmap for backend in 6 months” or name a skill.",
    url: "/careers",
    label: "Browse career atlas",
  };
}
