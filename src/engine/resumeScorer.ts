import type { Role } from "../data";
import { matchSkills, skillMatcher } from "./learning";
import {
  dateIndex,
  metricPattern,
  parseResume,
  stripBullet,
  verbStart,
  weakStart,
  type ParsedResume,
  type SourceDetails,
} from "./resumeParser";
import { boostBullet } from "./resumeTools";

type Cat = { name: string; points: number; max: number; formula: string };
type Issue = { line: number; quote: string; label: string; rewrite: string };
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const clamp = (x: number, max: number) =>
  Math.min(max, Math.max(0, Math.round(x)));
const rate = (count: number, total: number) => (total ? count / total : 0);

function dateChecks(p: ParsedResume) {
  const flags: string[] = [];
  const ranges = p.dates
    .filter((d) => d.section === "experience")
    .map((d) => ({ ...d, a: dateIndex(d.start), b: dateIndex(d.end, true) }))
    .sort((x, y) => x.a - y.a);
  let previous: (typeof ranges)[number] | undefined;
  for (const d of ranges) {
    if (d.a > d.b)
      flags.push(
        "Line " +
          d.line +
          " has a start date after its end date (" +
          d.raw +
          ").",
      );
    if (previous && d.a < previous.b && previous.line !== d.line)
      flags.push(
        "Experience dates on lines " +
          previous.line +
          " and " +
          d.line +
          " may overlap. Label concurrent work if appropriate.",
      );
    if (previous && d.a - previous.b > 12)
      flags.push(
        "Lines " +
          previous.line +
          " and " +
          d.line +
          " leave more than a year between roles. Check the dates.",
      );
    if (!previous || d.b > previous.b) previous = d;
  }
  return flags;
}
export function scoreResume(
  raw: string,
  role: Role,
  jd = "",
  source: SourceDetails = { type: "Paste" },
) {
  const p = parseResume(raw);
  const portfolio = [...p.sections.experience, ...p.sections.projects]
    .map((l) => l.text)
    .join("\n");
  const evidenced = matchSkills(p.bullets.map((b) => b.text).join("\n"));
  const declared = matchSkills(p.sections.skills.map((b) => b.text).join("\n"));
  const unsupported = declared.filter(
    (s) => !evidenced.some((other) => other.id === s.id),
  );
  const keywords = skillMatcher(raw, role, jd);
  const issues: Issue[] = [];
  const qualities = p.bullets.map((b) => {
    const clean = stripBullet(b.text);
    const n = words(clean);
    const checks = [
      [verbStart.test(clean), "Open with your action"],
      [metricPattern.test(clean), "Supply a verified measure of impact"],
      [matchSkills(clean).length > 0, "Identify the tool or technique"],
      [
        /\b(?:by|using|through|via|with)\b/i.test(clean) &&
          /\b(?:reducing|improving|increasing|saving|resulting|enabling|achieving|cutting|reduced|improved|increased|saved|from|so that)\b/i.test(
            clean,
          ),
        "Connect your method to the outcome",
      ],
      [n >= 12 && n <= 28, "Aim for 12–28 words; this bullet has " + n],
      [!weakStart.test(clean), "Replace the weak ownership phrase"],
      [!/\b(?:I|we|my|our|me)\b/i.test(clean), "Remove first-person phrasing"],
    ] as const;
    const missing = checks.filter(([ok]) => !ok).map(([, label]) => label);
    if (missing.length) {
      const variant = boostBullet(clean).variants[0];
      const rewrite =
        n > 28
          ? "Keep one result. Lead with “" +
            clean.split(/\s+/).slice(0, 9).join(" ") +
            "…” and move secondary work to another bullet."
          : variant;
      issues.push({
        line: b.number,
        quote: b.text,
        label: missing.join(" · "),
        rewrite: rewrite || clean,
      });
    }
    return rate(checks.length - missing.length, checks.length);
  });
  const dates = dateChecks(p);
  const length = words(raw);
  const filled = p.order.filter((s) => p.sections[s].length > 0);
  const standard = filled.length >= 3;
  const readable = length >= 35 && !/\uFFFD{2,}/.test(raw);
  const history =
    p.sections.experience.length > 0 || p.sections.projects.length > 0;
  const experienceDates = p.dates.filter((d) => d.section === "experience");
  const consistent =
    experienceDates.length > 0 &&
    !dates.some((d) => d.includes("after its end")) &&
    new Set(
      experienceDates.map((d) =>
        /\d{4}-\d{2}/.test(d.start)
          ? "ISO"
          : /^[a-z]/i.test(d.start)
            ? "month"
            : "year",
      ),
    ).size === 1;
  const layoutRisks =
    Number(Boolean(source.hasImages)) +
    Number(Boolean(source.hasTables)) +
    Number(Boolean(source.possibleColumns));
  const bulletDensity = p.bullets.length / Math.max(1, p.positions.length);
  const estimatedPages = source.pages || Math.max(1, Math.ceil(length / 550));
  const typo =
    /\b(?:javasript|pyhton|kubernets|postgressql|machne learning|typesript)\b/i.test(
      raw,
    );
  const buzz =
    raw.match(
      /\b(?:synergy|guru|rockstar|ninja|visionary|world-class|thought leader)\b/gi,
    ) || [];
  const evidenceMatched = role.skills.filter((r) =>
    evidenced.some((e) => e.id === r.skillId),
  );
  const category = (
    name: string,
    points: number,
    max: number,
    formula: string,
  ): Cat => ({
    name,
    points: raw.trim() ? clamp(points, max) : 0,
    max,
    formula,
  });
  const groups = [
    category(
      "ATS compatibility",
      (readable ? 3 : 0) +
        Math.min(4, filled.length) +
        (standard ? 2 : 0) +
        (consistent ? 2 : 0) +
        (readable ? Math.max(0, 3 - layoutRisks) : 0) +
        (source.type === "Paste" ? Number(readable) : 1),
      15,
      "Readable extraction 3 + filled headings 4 + standard structure 2 + consistent role dates 2 + layout checks 3 + input readability/type 1.",
    ),
    category(
      "Role & keyword match",
      (25 * keywords.score) / 100,
      25,
      "25 × weighted skill coverage. Role importance and taxonomy rarity set weights. Skills mentioned in the job description receive extra weight.",
    ),
    category(
      "Bullet quality",
      20 *
        rate(
          qualities.reduce((a, b) => a + b, 0),
          qualities.length,
        ),
      20,
      "20 × average of seven checks per bullet: action, metric, technique, method and outcome, length, ownership, and point of view.",
    ),
    category(
      "Relevant experience",
      Number(history) * 3 +
        Math.min(6, evidenceMatched.length * 2) +
        Math.min(3, p.bullets.length) +
        Math.min(
          3,
          p.bullets.filter((b) => metricPattern.test(b.text)).length * 1.5,
        ),
      15,
      "Work or projects 3 + role skills shown in bullets 6 + evidence bullets 3 + measured outcomes 3.",
    ),
    category(
      "Structure & completeness",
      Number(p.emails.length > 0) * 2 +
        Number(p.links.length > 0) +
        Number(p.sections.summary.length > 0) * 2 +
        Number(p.sections.education.length > 0) * 2 +
        Number(history) * 2 +
        Number(
          p.order[0] === "summary" ||
            p.order[0] === "experience" ||
            p.order[0] === "education",
        ),
      10,
      "Email 2 + links 1 + summary 2 + education 2 + work/projects 2 + conventional opening section 1.",
    ),
    category(
      "Length & readability",
      Number(length >= 100 && length <= 1100) * 2 +
        Number(estimatedPages <= 2 && length >= 50) +
        Number(bulletDensity >= 1 && bulletDensity <= 8) * 2 +
        Number(!typo && length >= 20) +
        Number(p.lines.length >= 6) +
        Number(!p.lines.some((l) => words(l.text) > 80) && length >= 35),
      8,
      "Word count 2 + page estimate 1 + bullet density 2 + technical spelling 1 + distinct lines 1 + paragraph density 1.",
    ),
    category(
      "Credibility & consistency",
      Number(experienceDates.length > 0 && !dates.length) * 2 +
        Number(!buzz.length && length >= 20) +
        4 * rate(declared.length - unsupported.length, declared.length),
      7,
      "Coherent employment dates 2 + restrained claims 1 + share of listed skills demonstrated in bullets 4. Date flags require human review.",
    ),
  ];
  const total = groups.reduce((sum, c) => sum + c.points, 0);
  const fixesText = [
    "Use standard headings for Experience, Projects, Skills, and Education. Put one role and its date range on a single line.",
    keywords.missingCritical.length
      ? "Document verifiable experience with " +
        keywords.missingCritical
          .slice(0, 3)
          .map((s) => s.name)
          .join(", ") +
        "."
      : "Add a demonstrated example of a missing role or job-description skill.",
    issues.length
      ? "Revise line " +
        issues[0].line +
        " using the quoted feedback and a result you can verify."
      : "Write work bullets with an action, a named technique, and a measured outcome.",
    "Add a project bullet connecting a role skill to a deliverable, scope, and outcome.",
    "Complete the missing contact, summary, education, and work/project sections.",
    "Split dense paragraphs into concise achievement bullets. Review page length in print preview.",
    unsupported.length
      ? "Show how you used " +
        unsupported
          .slice(0, 3)
          .map((s) => s.name)
          .join(", ") +
        " in a work or project bullet."
      : "Review the employment ranges and connect declared skills to work evidence.",
  ];
  const fixes = groups
    .map((g, i) => ({
      text: fixesText[i],
      gain: g.max - g.points,
      category: g.name,
    }))
    .filter((f) => f.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 5);
  const flags = [
    ...dates,
    ...(buzz.length
      ? [
          "Replace unsupported superlatives: " +
            [...new Set(buzz)].join(", ") +
            ".",
        ]
      : []),
    ...(unsupported.length
      ? [
          "Listed without bullet evidence: " +
            unsupported.map((s) => s.name).join(", ") +
            ".",
        ]
      : []),
    ...(source.hasImages
      ? [
          "An embedded image was detected. Repeat important text in selectable body copy.",
        ]
      : []),
    ...(source.hasTables || source.possibleColumns
      ? [
          "Possible table or column layout detected. Check the extracted reading order.",
        ]
      : []),
  ];
  const strengths = [
    ...(p.emails.length ? ["A readable email address was found."] : []),
    ...(evidenceMatched.length
      ? [
          "Work or projects demonstrate " +
            evidenced
              .filter((s) => evidenceMatched.some((r) => r.skillId === s.id))
              .map((s) => s.name)
              .join(", ") +
            ".",
        ]
      : []),
    ...(p.bullets.some((b) => metricPattern.test(b.text))
      ? ["At least one achievement includes measurable scope or impact."]
      : []),
  ];
  return {
    total,
    groups,
    issues,
    fixes,
    flags,
    strengths,
    keywords,
    estimatedPages,
    wordCount: length,
    portfolioWords: words(portfolio),
    source,
  };
}
export type ResumeScore = ReturnType<typeof scoreResume>;
export function smartChecks(raw: string, years: number, sectionText = "") {
  const p = parseResume(raw);
  const notes = dateChecks(p);
  if (sectionText && words(sectionText) > 180)
    notes.push(
      "This section exceeds 180 words. Split dense material into shorter entries.",
    );
  if (years < 5 && (words(raw) > 500 || raw.split("\n").length > 53))
    notes.push(
      "For under five years of experience, this draft may exceed one page. Check print preview.",
    );
  const verbs = new Set<string>();
  for (const b of p.bullets) {
    const clean = stripBullet(b.text);
    const verb = clean.split(" ")[0].toLowerCase();
    if (verbs.has(verb))
      notes.push(
        "Line " +
          b.number +
          " repeats the opening verb “" +
          verb +
          "”. Choose the verb that describes your contribution.",
      );
    verbs.add(verb);
    if (
      /\b(?:was|were|been|is|are)\s+(?:\w+ed|built|written|led)\b/i.test(clean)
    )
      notes.push(
        "Line " + b.number + " uses passive voice. Name your action first.",
      );
    const date = p.dates
      .filter((d) => d.section === b.section && d.line < b.number)
      .at(-1);
    if (
      date &&
      b.section === "experience" &&
      /^\w+(?:ed)\b/i.test(clean) &&
      /present|current|now/i.test(date.end)
    )
      notes.push(
        "Line " +
          b.number +
          " uses past tense in a current role. Use present tense for continuing responsibilities.",
      );
    else if (
      date &&
      b.section === "experience" &&
      !/present|current|now/i.test(date.end) &&
      /^(?:build|design|maintain|develop|lead|manage|implement|analyze|test)\b/i.test(
        clean,
      )
    )
      notes.push(
        "Line " +
          b.number +
          " belongs to a completed role. Change “" +
          verb +
          "” to past tense.",
      );
  }
  return notes;
}
