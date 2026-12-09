import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Profile = {
  roleId: string;
  level: string;
  known: string[];
  hours: number;
  style: string;
  track: string;
};
export type Status = "todo" | "learning" | "done";
export const localDate = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
interface State {
  profile: Profile;
  configured: boolean;
  status: Record<string, Status>;
  watched: string[];
  saved: string[];
  activity: Record<string, number>;
  ledger: Record<string, number>;
  xp: number;
  theme: "dark" | "light";
  lang: "en" | "hi";
  checks: string[];
  weak: string[];
  focusUntil: number;
  focusSkill: string;
  setProfile: (p: Profile) => void;
  setStatus: (id: string, s: Status) => void;
  toggleWatched: (id: string) => void;
  toggleSaved: (id: string) => void;
  record: (key: string, xp: number) => void;
  toggleTheme: () => void;
  toggleLang: () => void;
  check: (id: string) => void;
  setWeak: (id: string, weak: boolean) => void;
  focus: (until: number, skill: string) => void;
}
const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
export const useApp = create<State>()(
  persist(
    (set, get) => ({
      profile: {
        roleId: "frontend-engineer",
        level: "Beginner",
        known: [],
        hours: 6,
        style: "Project-based",
        track: "Fresher",
      },
      configured: false,
      status: {},
      watched: [],
      saved: [],
      activity: {},
      ledger: {},
      xp: 0,
      theme: "dark",
      lang: "en",
      checks: [],
      weak: [],
      focusUntil: 0,
      focusSkill: "",
      setProfile: (profile) => set({ profile, configured: true }),
      setStatus: (id, s) => {
        set((state) => ({ status: { ...state.status, [id]: s } }));
        if (s === "done") get().record("skill:" + id, 50);
      },
      toggleWatched: (id) => {
        set((s) => ({ watched: toggle(s.watched, id) }));
        if (get().watched.includes(id)) get().record("course:" + id, 15);
      },
      toggleSaved: (id) => set((s) => ({ saved: toggle(s.saved, id) })),
      record: (key, points) => {
        if (get().ledger[key] || points <= 0) return;
        const day = localDate();
        set((s) => ({
          ledger: { ...s.ledger, [key]: points },
          xp: s.xp + points,
          activity: { ...s.activity, [day]: (s.activity[day] || 0) + points },
        }));
      },
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
      toggleLang: () => set((s) => ({ lang: s.lang === "en" ? "hi" : "en" })),
      check: (id) => set((s) => ({ checks: toggle(s.checks, id) })),
      setWeak: (id, weak) =>
        set((s) => ({
          weak: weak
            ? [...new Set([...s.weak, id])]
            : s.weak.filter((x) => x !== id),
        })),
      focus: (focusUntil, focusSkill) => set({ focusUntil, focusSkill }),
    }),
    { name: "skillforge-app-v1", version: 1 },
  ),
);
