import { describe, expect, it } from "vitest";
import { roles } from "../data";
import { parseResume } from "./resumeParser";
import { scoreResume, smartChecks } from "./resumeScorer";
import {
  boostBullet,
  coverLetterGen,
  emptyFacts,
  jdAnalyzer,
  resumeText,
} from "./resumeTools";

const role = () => roles.find((r) => /front.?end/i.test(r.name)) || roles[0];
const raw = [
  "Mira Sen",
  "mira@example.com | +91 98765 43210 | https://github.com/example",
  "Summary: Frontend developer building accessibility tools.",
  "EXPERIENCE",
  "Engineer | Field Studio | Jan 2022 – Dec 2023",
  "  - Worked on dashboards.",
  "Projects",
  "Transit board",
  "- Built a TypeScript view using React to display live updates for 12 services.",
  "Technical skills: TypeScript, React, SQL",
  "Education",
  "B.Tech, Computer Science",
].join("\n");
describe("résumé parser", () => {
  it("extracts headings, contacts, exact source bullets, ranges, and company", () => {
    const p = parseResume(raw);
    expect(p.name).toBe("Mira Sen");
    expect(p.emails).toEqual(["mira@example.com"]);
    expect(p.phones[0]).toContain("98765");
    expect(p.links).toEqual(["https://github.com/example"]);
    expect(p.positions).toContainEqual({
      role: "Engineer",
      company: "Field Studio",
    });
    expect(p.dates[0]).toMatchObject({ start: "Jan 2022", end: "Dec 2023" });
    expect(p.bullets[0]).toEqual({
      text: "  - Worked on dashboards.",
      number: 6,
      section: "experience",
    });
    expect(p.sections.skills[0].text).toBe("TypeScript, React, SQL");
  });
  it("preserves Unicode, section order, and text following inline headings", () => {
    const p = parseResume(
      "Mónica Ruiz\r\nProfessional summary: Ingeniera\r\nWork history\r\nEngineer at Técla\r\nEducation\r\nLicenciatura",
    );
    expect(p.name).toBe("Mónica Ruiz");
    expect(p.order).toEqual(["summary", "experience", "education"]);
    expect(p.positions[0].company).toBe("Técla");
    expect(p.sections.summary[0].text).toBe("Ingeniera");
  });
});
describe("transparent rubric", () => {
  it("assigns zero to empty input and sums only bounded category scores", () => {
    expect(scoreResume("", role()).total).toBe(0);
    const r = scoreResume(raw, role());
    expect(r.groups.reduce((sum, g) => sum + g.max, 0)).toBe(100);
    expect(r.groups.reduce((sum, g) => sum + g.points, 0)).toBe(r.total);
    expect(r.groups.every((g) => g.points >= 0 && g.points <= g.max)).toBe(
      true,
    );
    expect(r.issues[0]).toMatchObject({
      line: 6,
      quote: "  - Worked on dashboards.",
    });
    expect(r.issues[0].rewrite).toContain("[verified change or scale]");
    expect(r.fixes.length).toBeLessThanOrEqual(5);
    expect(
      r.fixes.every((f, i) => i === 0 || r.fixes[i - 1].gain >= f.gain),
    ).toBe(true);
  });
  it("rewards concrete evidence and flags skills appearing only in a list", () => {
    const before = scoreResume(raw, role());
    const improved = scoreResume(
      raw.replace(
        "Worked on dashboards.",
        "Built a SQL dashboard using React for the operations team, reducing reporting time by 28%.",
      ),
      role(),
    );
    expect(improved.total).toBeGreaterThan(before.total);
    expect(before.flags.some((f) => f.includes("SQL"))).toBe(true);
    expect(improved.flags.some((f) => f.includes("SQL"))).toBe(false);
  });
  it("flags source-specific layout and chronology signals", () => {
    expect(
      scoreResume(raw.replace("Jan 2022", "Jan 2025"), role(), "", {
        type: "DOCX",
        hasTables: true,
      }).flags.join(" "),
    ).toMatch(/start date after its end/);
    expect(
      scoreResume(raw, role(), "", {
        type: "PDF",
        hasImages: true,
        pages: 2,
      }).flags.join(" "),
    ).toContain("embedded image");
    expect(
      smartChecks(
        raw.replace(
          "Worked on dashboards.",
          "Build dashboards for three customers.",
        ),
        3,
      ).join(" "),
    ).toContain("completed role");
  });
});
describe("targeted writing and matching", () => {
  it("keeps missing outcomes explicit and never invents a metric", () => {
    const r = boostBullet("Responsible for dashboards", "SQL", "");
    expect(r.variants).toHaveLength(3);
    expect(
      r.variants.every(
        (s) => !/\d/.test(s) && s.includes("[verified change or scale]"),
      ),
    ).toBe(true);
    expect(r.prompts.length).toBe(1);
  });
  it("hides CGPA and uses provided facts in generated material", () => {
    const f = {
      ...emptyFacts,
      name: "Mira",
      summary: "I build transit tools.",
      gpa: "8.7",
      education: "B.Tech",
    };
    expect(resumeText(f, "Studio")).not.toContain("8.7");
    expect(resumeText({ ...f, showGpa: true }, "Graduate")).toContain("8.7");
    expect(coverLetterGen(f, role(), "Atlas", "Formal")).toContain("Atlas");
  });
  it("distinguishes unmatched descriptions from a measured zero", () => {
    expect(jdAnalyzer("friendly teammate", "React", role()).score).toBeNull();
    expect(jdAnalyzer("TypeScript developer", "", role()).score).toBe(0);
    expect(jdAnalyzer("TypeScript developer", "TypeScript", role()).score).toBe(
      100,
    );
  });
});
