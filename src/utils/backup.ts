import { validBackupRecord } from "./validateBackup";
const keys = [
  "skillforge-app-v1",
  "skillforge-review-v1",
  "skillforge-resumes-v1",
] as const;
export function download(name: string, data: string, type = "text/plain") {
  const u = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1500);
}
export function backup() {
  download(
    "skillforge-backup.json",
    JSON.stringify(
      {
        format: "skillforge/1",
        data: Object.fromEntries(
          keys.map((k) => [k, JSON.parse(localStorage.getItem(k) || "null")]),
        ),
      },
      null,
      2,
    ),
    "application/json",
  );
}
export async function readBackup(file: File) {
  if (file.size > 20_000_000) throw Error("Backup exceeds 20 MB.");
  const data = JSON.parse(await file.text());
  if (
    data?.format !== "skillforge/1" ||
    !data.data ||
    !keys.every(
      (key) =>
        Object.hasOwn(data.data, key) && validBackupRecord(key, data.data[key]),
    )
  )
    throw Error("Choose a complete, valid SkillForge backup.");
  return data.data as Record<string, unknown>;
}
export function restore(data: Record<string, unknown>) {
  const prev = keys.map((k) => localStorage.getItem(k));
  try {
    keys.forEach((k) =>
      data[k] === null
        ? localStorage.removeItem(k)
        : localStorage.setItem(k, JSON.stringify(data[k])),
    );
  } catch (err) {
    keys.forEach((k, i) => {
      if (prev[i] === null) localStorage.removeItem(k);
      else localStorage.setItem(k, prev[i]!);
    });
    throw err;
  }
  location.reload();
}
