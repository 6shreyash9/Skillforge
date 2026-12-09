import { skills, type Role } from "../data";
import { matchSkills } from "./learning";
import {
  metricPattern,
  parseResume,
  stripBullet,
  verbStart,
  weakStart,
} from "./resumeParser";

const verbs = {
  build: ["Built", "Implemented", "Delivered"],
  lead: ["Led", "Coordinated", "Organized"],
  analyze: ["Analyzed", "Evaluated", "Measured"],
  operate: ["Maintained", "Monitored", "Improved"],
} as const;
export function boostBullet(
  input: string,
  tech = "",
  metric = "",
  category: keyof typeof verbs = "build",
) {
  if (!input.trim()) return { variants: [], prompts: [] };
  const draft = stripBullet(input)
    .replace(/[.;]+$/, "")
    .replace(/^(?:I\s+|we\s+)/i, "")
    .replace(weakStart, "")
    .trim();
  const body =
    draft
      .replace(verbStart, "")
      .trim()
      .replace(/^(?:the task of|on|with|to)\s+/i, "") || "the deliverable";
  const subject = body.replace(/^[A-Z][a-z]/, (pair) => pair.toLowerCase());
  const tools = matchSkills(draft);
  const method = tech.trim()
    ? " using " + tech.trim()
    : tools.length
      ? ""
      : " using [tool or method]";
  const result = metric.trim()
    ? ", " + metric.trim()
    : metricPattern.test(draft)
      ? ""
      : ", resulting in [verified change or scale]";
  const prompts = [];
  if (!tools.length && !tech.trim())
    prompts.push("Which tool or method did you personally use?");
  if (!metricPattern.test(draft) && !metric.trim())
    prompts.push(
      "How many users, requests, or hours did this affect? What changed from the baseline?",
    );
  return {
    variants: verbs[category].map(
      (verb) => verb + " " + subject + method + result + ".",
    ),
    prompts,
  };
}
export type ResumeFacts = {
  name: string;
  title: string;
  email: string;
  phone: string;
  city: string;
  links: string;
  summary: string;
  experience: string;
  projects: string;
  education: string;
  gpa: string;
  showGpa: boolean;
  skills: string;
  certifications: string;
  achievements: string;
  publications: string;
};
export const emptyFacts: ResumeFacts = {
  name: "",
  title: "",
  email: "",
  phone: "",
  city: "",
  links: "",
  summary: "",
  experience: "",
  projects: "",
  education: "",
  gpa: "",
  showGpa: false,
  skills: "",
  certifications: "",
  achievements: "",
  publications: "",
};
export const templates = [
  "Studio",
  "Classic",
  "Graduate",
  "Principal",
  "Research",
] as const;
export type Template = (typeof templates)[number];
export function resumeSections(f: ResumeFacts, template: Template) {
  const sectionData: Record<string, string> = {
    Summary: f.summary,
    Experience: f.experience,
    Projects: f.projects,
    Education: [f.education, f.showGpa && f.gpa ? "CGPA " + f.gpa : ""]
      .filter(Boolean)
      .join("\n"),
    "Technical skills": f.skills,
    Certifications: f.certifications,
    Achievements: f.achievements,
    Publications: f.publications,
  };
  const sequence =
    template === "Graduate"
      ? [
          "Summary",
          "Education",
          "Projects",
          "Technical skills",
          "Experience",
          "Achievements",
          "Certifications",
          "Publications",
        ]
      : template === "Research"
        ? [
            "Summary",
            "Education",
            "Publications",
            "Experience",
            "Projects",
            "Technical skills",
            "Certifications",
            "Achievements",
          ]
        : template === "Principal"
          ? [
              "Summary",
              "Experience",
              "Achievements",
              "Technical skills",
              "Projects",
              "Education",
              "Certifications",
              "Publications",
            ]
          : [
              "Summary",
              "Experience",
              "Projects",
              "Technical skills",
              "Education",
              "Certifications",
              "Achievements",
              "Publications",
            ];
  return sequence
    .filter((key) => sectionData[key]?.trim())
    .map((heading) => ({ heading, text: sectionData[heading] }));
}
export function resumeText(f: ResumeFacts, template: Template) {
  const contact = [
    f.name,
    f.title,
    [f.email, f.phone, f.city].filter(Boolean).join(" | "),
    f.links,
  ]
    .filter(Boolean)
    .join("\n");
  return [
    contact,
    ...resumeSections(f, template).map(
      ({ heading, text }) => heading + "\n" + text,
    ),
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function summaryDraft(f: ResumeFacts, role: Role) {
  const named = matchSkills([f.skills, f.projects, f.experience].join(" "))
    .slice(0, 4)
    .map((s) => s.name);
  const evidence = parseResume(
    "Projects\n" + f.projects + "\nExperience\n" + f.experience,
  ).bullets[0];
  return [
    f.title
      ? f.title + " pursuing " + role.name + " opportunities."
      : "Seeking a " + role.name + " role.",
    named.length ? "Technical focus includes " + named.join(", ") + "." : "",
    evidence ? stripBullet(evidence.text) : "",
  ]
    .filter(Boolean)
    .join(" ");
}
export function coverLetterGen(
  f: ResumeFacts,
  role: Role,
  company: string,
  tone: "Direct" | "Formal" | "Warm" = "Direct",
) {
  const target = company.trim() || "your team";
  const opening =
    tone === "Warm"
      ? "I would love to bring my experience to "
      : tone === "Formal"
        ? "I am submitting my application for a position with "
        : "I am applying to ";
  const evidence = parseResume(resumeText(f, "Studio"))
    .bullets.slice(0, 2)
    .map((l) => stripBullet(l.text).replace(/[.!?]?$/, "."))
    .join(" ");
  const stack = matchSkills(f.skills + " " + evidence)
    .slice(0, 4)
    .map((s) => s.name);
  return [
    "Dear hiring team,",
    opening + target + " as a " + role.name + ".",
    [
      f.summary,
      evidence,
      stack.length ? "My toolkit includes " + stack.join(", ") + "." : "",
    ]
      .filter(Boolean)
      .join(" "),
    "I would welcome the opportunity to discuss how my work fits your team’s priorities.",
    (tone === "Formal" ? "Sincerely," : "Best,") + "\n" + f.name,
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function linkedInGen(f: ResumeFacts, role: Role) {
  const tags = matchSkills(resumeText(f, "Studio")).map((s) => s.name);
  return [
    "Headline",
    [f.title || role.name, ...tags.slice(0, 3)].join(" | "),
    "",
    "About",
    f.summary || summaryDraft(f, role),
    "",
    "Skills",
    tags.join(", ") || f.skills,
  ].join("\n");
}
export function jdAnalyzer(jd: string, evidence: string, role: Role) {
  const requested = matchSkills(jd);
  const known = new Set(matchSkills(evidence).map((s) => s.id));
  const priority = (id: string) =>
    role.skills.find((s) => s.skillId === id)?.weight ?? 1;
  const sorted = [...requested].sort(
    (a, b) =>
      priority(b.id) - priority(a.id) ||
      a.hours - b.hours ||
      a.name.localeCompare(b.name),
  );
  const total = sorted.reduce((sum, s) => sum + priority(s.id), 0);
  const present = sorted.filter((s) => known.has(s.id));
  return {
    score: total
      ? Math.round(
          (present.reduce((sum, s) => sum + priority(s.id), 0) * 100) / total,
        )
      : null,
    present,
    missing: sorted.filter((s) => !known.has(s.id)),
    requested: sorted,
  };
}
export function profileSkillText(ids: string[]) {
  const idSet = new Set(ids);
  return skills
    .filter((s) => idSet.has(s.id))
    .map((s) => s.name)
    .join(", ");
}
