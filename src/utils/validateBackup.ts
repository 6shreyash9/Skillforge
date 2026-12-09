import { emptyFacts, templates } from "../engine/resumeTools";
import { roleById } from "../data";

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const textList = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
const count = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const dictionary = (value: unknown, check: (x: unknown) => boolean) =>
  record(value) && Object.values(value).every(check);
const day = (value: unknown) =>
  typeof value === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(value) &&
  Number.isFinite(Date.parse(value));
const has = (obj: Record<string, unknown>, fields: string[]) =>
  Object.keys(obj).every((k) => fields.includes(k));
function profileData(s: Record<string, unknown>) {
  const p = s.profile;
  return (
    has(s, [
      "profile",
      "configured",
      "status",
      "watched",
      "saved",
      "activity",
      "ledger",
      "xp",
      "theme",
      "lang",
      "checks",
      "weak",
      "focusUntil",
      "focusSkill",
    ]) &&
    record(p) &&
    textList(p.known) &&
    typeof p.roleId === "string" &&
    Object.hasOwn(roleById, p.roleId) &&
    typeof p.level === "string" &&
    typeof p.track === "string" &&
    typeof p.style === "string" &&
    typeof p.hours === "number" &&
    Number.isInteger(p.hours) &&
    p.hours >= 1 &&
    p.hours <= 80 &&
    typeof s.configured === "boolean" &&
    ["en", "hi"].includes(String(s.lang)) &&
    ["dark", "light"].includes(String(s.theme)) &&
    ["watched", "saved", "weak", "checks"].every((k) => textList(s[k])) &&
    dictionary(s.status, (x) =>
      ["todo", "learning", "done"].includes(String(x)),
    ) &&
    dictionary(s.activity, count) &&
    dictionary(s.ledger, count) &&
    count(s.xp) &&
    count(s.focusUntil) &&
    typeof s.focusSkill === "string"
  );
}
function reviewData(s: Record<string, unknown>) {
  return (
    has(s, ["scheduleStart", "mastery", "cards"]) &&
    dictionary(s.scheduleStart, day) &&
    dictionary(
      s.mastery,
      (x) =>
        record(x) &&
        count(x.score) &&
        Number(x.score) <= 100 &&
        typeof x.level === "string" &&
        day(x.date),
    ) &&
    dictionary(s.cards, (x) => record(x) && day(x.due) && count(x.interval))
  );
}
function resumeData(s: Record<string, unknown>) {
  return (
    has(s, ["selected", "versions"]) &&
    typeof s.selected === "string" &&
    Array.isArray(s.versions) &&
    s.versions.length > 0 &&
    s.versions.every(
      (d) =>
        record(d) &&
        typeof d.id === "string" &&
        typeof d.label === "string" &&
        typeof d.roleId === "string" &&
        count(d.years) &&
        templates.some((t) => d.template === t) &&
        record(d.facts) &&
        Object.entries(emptyFacts).every(
          ([k, v]) =>
            typeof (d.facts as Record<string, unknown>)[k] === typeof v,
        ),
    ) &&
    s.versions.some((v) => v.id === s.selected) &&
    new Set(s.versions.map((v) => v.id)).size === s.versions.length
  );
}
export function validBackupRecord(key: string, value: unknown) {
  if (value === null) return true;
  if (!record(value) || !record(value.state)) return false;
  switch (key) {
    case "skillforge-app-v1":
      return value.version === 1 && profileData(value.state);
    case "skillforge-review-v1":
      return value.version === 1 && reviewData(value.state);
    case "skillforge-resumes-v1":
      return value.version === 0 && resumeData(value.state);
    default:
      return false;
  }
}
