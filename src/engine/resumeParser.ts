import { matchSkills } from "./learning";

const headings = {
  summary: [
    "summary",
    "profile",
    "objective",
    "professional summary",
    "career objective",
    "about me",
    "professional profile",
  ],
  experience: [
    "experience",
    "work experience",
    "professional experience",
    "employment",
    "employment history",
    "work history",
    "internships",
    "leadership experience",
  ],
  projects: [
    "projects",
    "personal projects",
    "academic projects",
    "selected projects",
    "research projects",
    "portfolio projects",
  ],
  education: [
    "education",
    "academic background",
    "qualifications",
    "academic qualifications",
  ],
  skills: [
    "skills",
    "technical skills",
    "core skills",
    "technologies",
    "technical proficiencies",
    "skills and tools",
  ],
  certifications: [
    "certifications",
    "certificates",
    "licenses and certifications",
    "certifications and training",
  ],
  achievements: ["achievements", "honors", "awards", "awards and achievements"],
  publications: [
    "publications",
    "selected publications",
    "research publications",
  ],
  links: ["links", "profiles", "portfolio links"],
} as const;
export type Section = keyof typeof headings;
export const sectionNames = Object.keys(headings) as Section[];
export type SourceDetails = {
  type: "TXT" | "PDF" | "DOCX" | "Paste";
  pages?: number;
  hasImages?: boolean;
  hasTables?: boolean;
  possibleColumns?: boolean;
};
export type Line = {
  text: string;
  number: number;
  section: Section | "contact";
};
export const verbStart =
  /^(?:built|build|designed?|develop(?:ed)?|implement(?:ed)?|automate[d]?|creat(?:e|ed)|deliver(?:ed)?|led|lead|improv(?:e|ed)|reduc(?:e|ed)|optimi[sz](?:e|ed)|analy[sz](?:e|ed)|deploy(?:ed)?|ship(?:ped)?|migrat(?:e|ed)|test(?:ed)?|train(?:ed)?|evaluat(?:e|ed)|maintain(?:ed)?|scal(?:e|ed)|integrat(?:e|ed)|monitor(?:ed)?|publish(?:ed)?|architect(?:ed)?|document(?:ed)?|validat(?:e|ed)|coordinat(?:e|ed)|mentor(?:ed)?|refactor(?:ed)?|debug(?:ged)?|launch(?:ed)?|measur(?:e|ed)|cut|run|ran|wrote|write)\b/i;
export const weakStart =
  /\b(?:was responsible for|responsible for|worked on|helped(?: with| to)?|assisted(?: with| in)?|participated in|tasked with)\b/i;
export const metricPattern =
  /(?:\d[\d,.]*\s*(?:%|×|x\b|ms\b|secs?\b|seconds?\b|minutes?\b|hours?\b|days?\b|users?\b|requests?\b|tests?\b|teams?\b|services?\b|datasets?\b|records?\b|endpoints?\b|pages?\b|engineers?\b|tickets?\b|pipelines?\b|samples?\b)|(?:USD|INR|[$₹])\s*\d)/i;
export const bulletPrefix = /^\s*(?:[-*•▪●◦‣–]\s+|\d+[.)]\s+)/;
export const stripBullet = (text: string) =>
  text.replace(bulletPrefix, "").trim();
const rangePattern =
  /\b((?:(?:jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\.?[\s,/-]+)?(?:19|20)\d{2}(?:-\d{2})?)\s*(?:–|—|-|\bto\b)\s*((?:(?:jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\.?[\s,/-]+)?(?:19|20)\d{2}(?:-\d{2})?|present|current|now)\b/gi;
export const dateIndex = (value: string, end = false, now = new Date()) => {
  if (/present|current|now/i.test(value))
    return now.getFullYear() * 12 + now.getMonth();
  const year = Number(value.match(/(?:19|20)\d{2}/)?.[0]);
  const iso = value.match(/\d{4}-(\d{2})/);
  const month = [
    "jan",
    "feb",
    "mar",
    "apr",
    "may",
    "jun",
    "jul",
    "aug",
    "sep",
    "oct",
    "nov",
    "dec",
  ].indexOf(value.toLowerCase().slice(0, 3));
  return (
    year * 12 + (iso ? Number(iso[1]) - 1 : month >= 0 ? month : end ? 11 : 0)
  );
};
export function parseResume(raw: string) {
  const text = raw.replace(/\r\n?/g, "\n");
  const sections = Object.fromEntries(
    sectionNames.map((key) => [key, [] as Line[]]),
  ) as Record<Section, Line[]>;
  const order: Section[] = [];
  const lines: Line[] = [],
    bullets: Line[] = [],
    contact: Line[] = [];
  let current: Line["section"] = "contact";
  const add = (value: string, number: number) => {
    if (!value.trim()) return;
    const line = { text: value, number, section: current };
    lines.push(line);
    if (current === "contact") contact.push(line);
    else sections[current].push(line);
    if (
      current === "experience" ||
      current === "projects" ||
      current === "achievements" ||
      current === "contact"
    ) {
      if (
        bulletPrefix.test(value) ||
        (value.trim().split(/\s+/).length >= 5 &&
          (verbStart.test(value.trim()) || weakStart.test(value.trim())))
      )
        bullets.push(line);
    }
  };
  text.split("\n").forEach((value, index) => {
    const candidate = value
      .trim()
      .split(/[:：]/, 1)[0]
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
    const key = sectionNames.find((name) =>
      (headings[name] as readonly string[]).includes(candidate),
    );
    if (key) {
      current = key;
      if (!order.includes(key)) order.push(key);
      const delimiter = value.search(/[:：]/);
      if (delimiter >= 0) add(value.slice(delimiter + 1).trim(), index + 1);
    } else add(value, index + 1);
  });
  const emails = [
    ...new Set(text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []),
  ];
  const phones = [
    ...new Set(
      (
        contact
          .map((line) => line.text)
          .join("\n")
          .match(
            /(?:\+\d{1,3}[- .]?)?(?:\(\d{2,4}\)|\d{2,5})[- .]?\d{3,5}[- .]?\d{3,5}\b/g,
          ) ?? []
      ).filter((value) => value.replace(/\D/g, "").length >= 10),
    ),
  ];
  const links = [
    ...new Set(
      (
        text.match(
          /(?:https?:\/\/|www\.|(?:github|linkedin)\.com\/)[^\s|<>]+/gi,
        ) ?? []
      ).map((link) => link.replace(/[),.;]+$/, "")),
    ),
  ];
  const dates = lines.flatMap((line) =>
    [...line.text.matchAll(rangePattern)].map((m) => ({
      line: line.number,
      section: line.section,
      raw: m[0],
      start: m[1],
      end: m[2],
    })),
  );
  const roles = sections.experience
    .filter(
      (line) =>
        !bullets.includes(line) &&
        !/^\s*(?:(?:[A-Za-z]{3,9}\s+)?\d{4})\s*(?:–|—|-|to)/i.test(line.text),
    )
    .map((line) =>
      line.text
        .replace(rangePattern, "")
        .replace(/[|,·—– -]+$/, "")
        .trim(),
    )
    .filter(Boolean);
  const positions = roles.map((raw) => {
    const [title, ...employer] = raw.split(/\s+(?:at|@|[|·—–])\s+|,\s+/i);
    return { role: title, company: employer.join(", ") };
  });
  return {
    text,
    lines,
    sections,
    order,
    emails,
    phones,
    links,
    dates,
    positions,
    bullets,
    skills: matchSkills(text),
    name:
      contact
        .find(
          (line) =>
            !line.text.includes("@") &&
            !links.some((link) => line.text.includes(link)) &&
            /^[\p{L}.'’-]+(?:\s+[\p{L}.'’-]+){1,4}$/u.test(line.text.trim()),
        )
        ?.text.trim() ?? "",
  };
}
export type ParsedResume = ReturnType<typeof parseResume>;
