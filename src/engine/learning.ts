import {
  roles,
  roleById,
  skillById,
  skills,
  type Role,
  type Skill,
} from "../data";

export interface LearningProfile {
  roleId: string;
  level: string;
  known: string[];
  hours: number;
  style: string;
  track: string;
}

export const phaseNames = [
  "Foundation",
  "Core",
  "Specialize",
  "Job-ready",
] as const;
export type Phase = (typeof phaseNames)[number];
export interface RoadNode {
  skill: Skill;
  phase: Phase;
  hours: number;
  week: number;
  start: string;
  end: string;
}

export function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‐‑‒–—_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const forms = skills.map((skill) => ({
  skill,
  alternatives: Array.from(
    new Set(
      [skill.name, skill.id, ...skill.aliases].map(normalize).filter(Boolean),
    ),
  ),
}));
const idf = new Map(
  skills.map((skill) => {
    const count = roles.filter((role) =>
      role.skills.some((item) => item.skillId === skill.id),
    ).length;
    return [skill.id, 1 + Math.log((1 + roles.length) / (1 + count))];
  }),
);

// Match the longest complete alias first so Node.js does not also count as JS.
const byAlias = new Map<string, Skill>();
for (const { skill, alternatives } of forms) {
  for (const alias of alternatives) {
    if (!byAlias.has(alias) || normalize(skill.name) === alias)
      byAlias.set(alias, skill);
  }
}
const escapeRegex = (text: string) =>
  text.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
const pattern = Array.from(byAlias.keys())
  .sort((a, b) => b.length - a.length)
  .map(escapeRegex)
  .join("|");
const terms = new RegExp(
  "(?<![\\p{L}\\p{N}])(?:" + pattern + ")(?![\\p{L}\\p{N}+#])",
  "gu",
);

export function matchSkills(text: string): Skill[] {
  const normalized = normalize(text);
  const found = new Map<string, Skill>();
  for (const match of normalized.matchAll(terms)) {
    const term = match[0];
    if (
      term === "go" &&
      /^ (to|through|ahead|live|back|over|beyond|into)\b/.test(
        normalized.slice(match.index + 2),
      )
    )
      continue;
    const skill = byAlias.get(term)!;
    found.set(skill.id, skill);
  }
  return [...found.values()];
}

export function skillMatcher(text: string, role: Role, jd = "") {
  const presentIds = new Set(matchSkills(text).map((skill) => skill.id));
  const jobSkills = matchSkills(jd);
  const jobIds = new Set(jobSkills.map((skill) => skill.id));
  const criteria = new Map(role.skills.map((ref) => [ref.skillId, { ...ref }]));
  jobSkills.forEach((skill) => {
    if (!criteria.has(skill.id))
      criteria.set(skill.id, { skillId: skill.id, weight: 3, required: true });
  });
  const ranked = [...criteria.values()]
    .map((ref) => ({
      ...ref,
      importance:
        ref.weight *
        (idf.get(ref.skillId) ?? 1) *
        (jobIds.has(ref.skillId) ? 1.5 : 1),
    }))
    .sort((a, b) => b.importance - a.importance);
  const present: Skill[] = [],
    missingCritical: Skill[] = [],
    missingNice: Skill[] = [];
  let total = 0,
    earned = 0;
  for (const criterion of ranked) {
    const skill = skillById[criterion.skillId];
    if (!skill) continue;
    total += criterion.importance;
    if (presentIds.has(skill.id)) {
      earned += criterion.importance;
      present.push(skill);
    } else if (criterion.required || jobIds.has(skill.id))
      missingCritical.push(skill);
    else missingNice.push(skill);
  }
  return {
    score: total ? Math.round((earned / total) * 100) : 0,
    present,
    missingCritical,
    missingNice,
  };
}

export function searchSkills(query: string) {
  const q = normalize(query);
  if (!q) return skills;
  const scored = forms.map(({ skill, alternatives }) => {
    const best = alternatives.reduce((rank, name) => {
      if (name === q) return 0;
      if (name.startsWith(q)) return Math.min(rank, 1);
      if (name.includes(q)) return Math.min(rank, 2);
      // A subsequence also accepts searches such as "kbrnt" for Kubernetes.
      let i = 0;
      for (const c of name) if (c === q[i]) i++;
      return q.length >= 3 && i === q.length
        ? Math.min(rank, 3 + (name.length - q.length) / 100)
        : rank;
    }, Infinity);
    return { skill, best };
  });
  return scored
    .filter((row) => Number.isFinite(row.best))
    .sort((a, b) => a.best - b.best || a.skill.name.localeCompare(b.skill.name))
    .map((row) => row.skill);
}

export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function localOffset(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return dateKey(next);
}

export function generateRoadmap(
  profile: LearningProfile,
  start = new Date(),
): RoadNode[] {
  const role = roleById[profile.roleId];
  if (!role) return [];
  const known = new Set(profile.known);
  const visited = new Set<string>(),
    visiting = new Set<string>();
  const ordered: Skill[] = [];
  const visit = (id: string) => {
    const skill = skillById[id];
    if (!skill || known.has(id) || visited.has(id) || visiting.has(id)) return;
    visiting.add(id);
    skill.prerequisites.forEach(visit);
    visiting.delete(id);
    visited.add(id);
    ordered.push(skill);
  };
  [...role.skills]
    .sort(
      (a, b) => Number(b.required) - Number(a.required) || b.weight - a.weight,
    )
    .forEach((ref) => visit(ref.skillId));
  const budget = Math.min(80, Math.max(1, Number(profile.hours) || 5));
  const experience = /experienced|senior|advanced/i.test(profile.level)
    ? 0.75
    : /intermediate|practi/i.test(profile.level)
      ? 0.9
      : 1;
  const practice = /project|building|hands.on/i.test(profile.style) ? 1.15 : 1;
  let elapsed = 0;
  return ordered.map((skill, i) => {
    const hours = Math.max(1, Math.ceil(skill.hours * experience * practice));
    const from = elapsed;
    elapsed += hours;
    return {
      skill,
      phase: phaseNames[Math.min(3, Math.floor((4 * i) / ordered.length))],
      hours,
      week: Math.floor(from / budget) + 1,
      start: localOffset(start, Math.floor((from / budget) * 7)),
      end: localOffset(
        start,
        Math.max(
          Math.floor((from / budget) * 7),
          Math.ceil((elapsed / budget) * 7) - 1,
        ),
      ),
    };
  });
}

export function recommendNext(
  profile: LearningProfile,
  status: Record<string, string>,
): Skill | undefined {
  const role = roleById[profile.roleId];
  if (!role) return undefined;
  const done = new Set([
    ...profile.known,
    ...Object.keys(status).filter((id) => status[id] === "done"),
  ]);
  const plan = generateRoadmap({ ...profile, known: [...done] });
  const eligible = plan.filter(({ skill }) =>
    skill.prerequisites.every((id) => done.has(id) || !skillById[id]),
  );
  const priority = (node: RoadNode) => {
    const weight =
      role.skills.find((item) => item.skillId === node.skill.id)?.weight ?? 2;
    const dependents = plan.filter((other) =>
      other.skill.prerequisites.includes(node.skill.id),
    ).length;
    const demand = roles
      .filter((other) =>
        other.skills.some((ref) => ref.skillId === node.skill.id),
      )
      .reduce((sum, other) => sum + other.demand, 0);
    return (
      ((weight + dependents) *
        (1 + Math.log1p(demand)) *
        (status[node.skill.id] === "learning" ? 2 : 1)) /
      Math.sqrt(node.hours)
    );
  };
  return eligible.sort((a, b) => priority(b) - priority(a))[0]?.skill;
}

export function weeklyPlan(nodes: RoadNode[], hours: number) {
  const weeks: {
    week: number;
    tasks: { skill: Skill; hours: number }[];
    hours: number;
  }[] = [];
  const budget = Math.max(1, Math.round(hours || 5));
  for (const node of nodes) {
    let left = node.hours;
    while (left > 0) {
      let week = weeks[weeks.length - 1];
      if (!week || week.hours === budget) {
        week = { week: weeks.length + 1, tasks: [], hours: 0 };
        weeks.push(week);
      }
      const allocated = Math.min(budget - week.hours, left);
      week.tasks.push({ skill: node.skill, hours: allocated });
      week.hours += allocated;
      left -= allocated;
    }
  }
  return weeks;
}

export function calendarText(nodes: RoadNode[], stamp = new Date()) {
  const escape = (value: string) =>
    value
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  const compact = (day: string) => day.replace(/-/g, "");
  const utc = stamp
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const events = nodes.flatMap((node) => {
    const end = new Date(node.end + "T12:00:00");
    return [
      "BEGIN:VEVENT",
      "UID:" + node.skill.id + "-" + compact(node.start) + "@skillforge.local",
      "DTSTAMP:" + utc,
      "DTSTART;VALUE=DATE:" + compact(node.start),
      "DTEND;VALUE=DATE:" + compact(localOffset(end, 1)),
      "SUMMARY:" + escape(node.skill.name + " · " + node.phase),
      "DESCRIPTION:" +
        escape(node.hours + " hours of study. " + node.skill.tasks[0]),
      "END:VEVENT",
    ];
  });
  // Fold long UTF-8 content lines within RFC 5545's 75-octet limit.
  const fold = (s: string) => {
    let out = "",
      bytes = 0;
    for (const ch of s) {
      const size = new TextEncoder().encode(ch).length;
      if (bytes + size > 75) {
        out += "\r\n ";
        bytes = 1;
      }
      out += ch;
      bytes += size;
    }
    return out;
  };
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SkillForge//Learning Plan//EN",
      "CALSCALE:GREGORIAN",
      ...events,
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}

export function quizDifficulty(
  difficulty: number,
  streak: number,
  correct: boolean,
) {
  if (!correct) return { difficulty: Math.max(1, difficulty - 1), streak: 0 };
  const next = streak + 1;
  return next >= 2
    ? { difficulty: Math.min(3, difficulty + 1), streak: 0 }
    : { difficulty, streak: next };
}
export function nextQuestion(skill: Skill, seen: number[], difficulty: number) {
  return skill.quiz
    .map((q, i) => ({ i, distance: Math.abs(q.difficulty - difficulty) }))
    .filter((q) => !seen.includes(q.i))
    .sort((a, b) => a.distance - b.distance || a.i - b.i)[0]?.i;
}
