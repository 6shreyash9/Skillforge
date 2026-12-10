import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Clock3,
  Download,
  Upload,
  Flame,
  Target,
  BookOpen,
  AudioLines,
  Check,
  Layers3,
} from "lucide-react";
import {
  domains,
  roles,
  skills,
  roleById,
  skillById,
  type Role,
} from "../data";
import { generateRoadmap, recommendNext } from "../engine/learning";
import { interviewBank, projectBrief } from "../engine/interviewEngine";
import { useApp, localDate } from "../store";
import { backup, readBackup, restore, download } from "../utils/backup";
export function Intro({
  tag,
  title,
  accent,
  copy,
}: {
  tag: string;
  title: string;
  accent: string;
  copy: string;
}) {
  return (
    <header className="pageIntro">
      <div className="eyebrow">
        <i />
        {tag}
      </div>
      <h1>
        {title} <em>{accent}</em>
      </h1>
      <p>{copy}</p>
    </header>
  );
}
function RoleSelect({
  id,
  onChange,
}: {
  id: string;
  onChange: (v: string) => void;
}) {
  return (
    <label>
      Target career
      <select value={id} onChange={(e) => onChange(e.target.value)}>
        {roles.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
    </label>
  );
}
function useNow() {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}
function Focus() {
  const s = useApp(),
    now = useNow(),
    [minutes, setMin] = useState(25),
    [skill, setSkill] = useState(s.focusSkill || skills[0].id);
  const left = Math.max(0, Math.ceil((s.focusUntil - now) / 1000));
  useEffect(() => {
    if (s.focusUntil && left === 0) {
      s.record("focus:" + s.focusUntil, 20);
      s.focus(0, skill);
    }
  }, [left, s.focusUntil, skill, s.record, s.focus]);
  return (
    <div className="panel">
      <Clock3 />
      <h2>Focus session</h2>
      <label>
        Practice skill
        <select
          value={s.focusUntil ? s.focusSkill : skill}
          disabled={!!s.focusUntil}
          onChange={(e) => setSkill(e.target.value)}
        >
          {skills.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Session length
        <select
          disabled={!!s.focusUntil}
          value={minutes}
          onChange={(e) => setMin(+e.target.value)}
        >
          {[5, 15, 25, 45].map((n) => (
            <option key={n} value={n}>
              {n} minutes
            </option>
          ))}
        </select>
      </label>
      <div className="actions">
        <span className="mono">
          {s.focusUntil
            ? String(Math.floor(left / 60)).padStart(2, "0") +
              ":" +
              String(left % 60).padStart(2, "0")
            : minutes + ":00"}
        </span>
        <button
          onClick={() =>
            s.focus(s.focusUntil ? 0 : Date.now() + minutes * 60000, skill)
          }
        >
          {s.focusUntil ? "End early" : "Start focus"}
        </button>
      </div>
      <p>After each session, take five minutes away from the screen.</p>
    </div>
  );
}
function DataSettings() {
  const s = useApp(),
    f = useRef<HTMLInputElement>(null),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState<Record<string, unknown>>();
  return (
    <div className="panel wide">
      <h2>Workspace settings</h2>
      <div className="actions">
        <button onClick={s.toggleTheme}>
          {s.theme === "dark" ? "Use light theme" : "Use dark theme"}
        </button>
        <button onClick={s.toggleLang}>
          {s.lang === "en" ? "हिंदी नेविगेशन" : "English navigation"}
        </button>
        <button className="btn" onClick={backup}>
          <Download size={15} />
          Export backup
        </button>
        <button className="btn" onClick={() => f.current?.click()}>
          <Upload size={15} />
          Import backup
        </button>
        <input
          ref={f}
          hidden
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              setPending(await readBackup(file));
              setMessage(
                "Restoring will replace learning progress and résumé versions on this device.",
              );
            } catch (err) {
              setPending(undefined);
              setMessage((err as Error).message);
            }
          }}
        />
      </div>
      {message && <p role="status">{message}</p>}
      {pending && (
        <div className="actions">
          <button
            onClick={() => {
              try {
                restore(pending);
              } catch {
                setMessage("Storage is full. Your previous data was retained.");
              }
            }}
          >
            Replace with backup
          </button>
          <button
            onClick={() => {
              setPending(undefined);
              setMessage("Import canceled.");
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
function Radar({ known }: { known: Set<string> }) {
  const pos = (i: number, r: number) => {
    const t = (i * Math.PI) / 3 - Math.PI / 2;
    return [150 + Math.cos(t) * r, 90 + Math.sin(t) * r];
  };
  const values = domains.map((d) => {
    const a = skills.filter((s) => s.category === d);
    return a.filter((s) => known.has(s.id)).length / Math.max(1, a.length);
  });
  return (
    <svg
      className="radar"
      viewBox="0 0 300 180"
      role="img"
      aria-label={domains
        .map((d, i) => d + " " + Math.round(values[i] * 100) + "%")
        .join(", ")}
    >
      {[20, 40, 60].map((r) => (
        <polygon
          key={r}
          pathLength="1"
          points={domains.map((_, i) => pos(i, r).join(",")).join(" ")}
          fill="none"
          stroke="var(--line)"
        />
      ))}
      {domains.map((d, i) => (
        <g key={d}>
          <path stroke="var(--line)" d={"M150 90L" + pos(i, 60).join(" ")} />
          <text x={pos(i, 82)[0]} y={pos(i, 82)[1] + 3} textAnchor="middle">
            {d}
          </text>
        </g>
      ))}
      <polygon
        points={values.map((v, i) => pos(i, 60 * v).join(",")).join(" ")}
        fill="#a1cd3444"
        stroke="var(--acid)"
      />
      <circle cx="150" cy="90" r="2" fill="var(--acid)" />
    </svg>
  );
}
export function Dashboard() {
  const s = useApp(),
    p = s.profile,
    role = roleById[p.roleId] || roles[0],
    plan = useMemo(() => generateRoadmap(p), [p]),
    next = recommendNext(p, s.status),
    known = new Set([
      ...p.known,
      ...Object.keys(s.status).filter((k) => s.status[k] === "done"),
    ]),
    finished = plan.filter((n) => known.has(n.skill.id)).length,
    pct = plan.length ? Math.round((100 * finished) / plan.length) : 100;
  const days = Array.from({ length: 56 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 55 + i);
    return localDate(d);
  });
  let streak = 0;
  {
    const date = new Date();
    if (!s.activity[localDate(date)]) date.setDate(date.getDate() - 1);
    while (s.activity[localDate(date)]) {
      streak++;
      date.setDate(date.getDate() - 1);
    }
  }
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const weekly = Object.keys(s.activity).filter(
      (k) => k >= localDate(monday),
    ).length,
    goal = Math.min(7, Math.max(1, Math.ceil(p.hours / 2)));
  return (
    <div className="wrap shellPage">
      <Intro
        tag="WORKSPACE / DASHBOARD"
        title={s.lang === "hi" ? "आपकी" : "Your learning"}
        accent={s.lang === "hi" ? "प्रगति।" : "dashboard."}
        copy={role.name + " · " + p.hours + " hours per week · " + p.track}
      />
      <div className="panelGrid">
        <section className="panel">
          <Target />
          <h2>{s.configured ? "Next best action" : "Set your destination"}</h2>
          <p>
            {s.configured
              ? next
                ? next.name + " — " + next.why
                : "Your roadmap is complete. Practice a role-specific interview."
              : "Choose a target role and tell us what you already know."}
          </p>
          <div className="actions">
            <Link
              className="btn primary"
              to={
                !s.configured
                  ? "/onboarding"
                  : next
                    ? "/skills/" + next.id
                    : "/interview-prep"
              }
            >
              {s.configured ? "Continue learning" : "Build my roadmap"}
            </Link>
            <Link to="/onboarding">Edit profile</Link>
          </div>
        </section>
        <section className="panel">
          <span className="metricLabel">
            WORKSPACE LEVEL {1 + Math.floor(s.xp / 200)}
          </span>
          <div className="summaryNum">{s.xp} XP</div>
          <p>{200 - (s.xp % 200)} XP to the next level</p>
          <div className="splitLine">
            <span>Roadmap completion</span>
            <Link to="/roadmap">{pct}%</Link>
          </div>
          <div className="splitLine">
            <span>Watched resources</span>
            {s.watched.length}
          </div>
        </section>
        <section className="panel">
          <Flame />
          <h2>{streak}-day streak</h2>
          <p>Activity over the past eight weeks</p>
          <div className="heatmap">
            {days.map((d) => (
              <i
                key={d}
                className={s.activity[d] ? "on" : ""}
                title={d + " · " + (s.activity[d] || 0) + " XP"}
              />
            ))}
          </div>
          <div className="splitLine">
            <span>Weekly study days</span>
            <div
              className="progressRing"
              style={
                {
                  "--percent": Math.min(100, (100 * weekly) / goal) + "%",
                  width: 64,
                  fontSize: "14px",
                } as React.CSSProperties
              }
            >
              {weekly}/{goal}
            </div>
          </div>
        </section>
        <section className="panel">
          <h2>Skill coverage</h2>
          <Radar known={known} />
          <p>Share of each domain’s library you know or have completed.</p>
        </section>
        <Focus />
        <section className="panel">
          <Layers3 />
          <h2>Achievement badges</h2>
          {[
            ["First steps", s.xp > 0],
            ["Course regular", s.watched.length >= 5],
            ["Weekly rhythm", streak >= 7],
            [
              "Skill builder",
              Object.values(s.status).filter((v) => v === "done").length >= 3,
            ],
          ].map(([n, on]) => (
            <div className="splitLine" key={String(n)}>
              {n}
              <span>{on ? "Earned" : "Locked"}</span>
            </div>
          ))}
          <p>
            Earn badges with your first XP, five courses, seven consecutive
            days, and three completed skills.
          </p>
        </section>
        <DataSettings />
      </div>
    </div>
  );
}
const topics = [
  "Arrays",
  "Hash maps",
  "Two pointers",
  "Binary search",
  "Stacks",
  "Trees",
  "Graphs",
  "Dynamic programming",
];
export function Interview() {
  const s = useApp(),
    [role, setRole] = useState(s.profile.roleId),
    [idx, setIdx] = useState(0),
    [timed, setTimed] = useState(0),
    [draft, setDraft] = useState(""),
    [show, setShow] = useState(false),
    [tag, setTag] = useState("All topics"),
    [result, setResult] = useState(""),
    now = useNow(),
    r = roleById[role] || roles[0],
    bank = useMemo(() => interviewBank(r), [r]),
    cards = tag === "All topics" ? bank : bank.filter((c) => c.topic === tag),
    card = cards[idx % cards.length] || bank[0],
    remaining = Math.max(0, Math.ceil((timed - now) / 1000));
  function reset() {
    setTimed(0);
    setDraft("");
    setShow(false);
  }
  return (
    <div className="wrap shellPage">
      <Intro
        tag="PRACTICE / INTERVIEW ROOM"
        title="Interview"
        accent="practice."
        copy="Rehearse the decisions behind your work, compare your answer with an outline, and log the topics that need another pass."
      />
      <div className="panelGrid">
        <section className="panel">
          <RoleSelect
            id={r.id}
            onChange={(v) => {
              setRole(v);
              setTag("All topics");
              setIdx(0);
              reset();
            }}
          />
          <label>
            Question topic
            <select
              value={tag}
              onChange={(e) => {
                setTag(e.target.value);
                setIdx(0);
                reset();
              }}
            >
              {["All topics", ...new Set(bank.map((c) => c.topic))].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <h3>{card.prompt}</h3>
          <label>
            Your answer
            <textarea
              rows={5}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <div className="actions">
            <button
              disabled={!!timed}
              onClick={() => setTimed(Date.now() + 120000)}
            >
              {timed
                ? remaining
                  ? remaining + "s remaining"
                  : "Time complete"
                : "Start 2-minute mock"}
            </button>
            <button onClick={() => setShow(!show)}>
              {show ? "Hide outline" : "Reveal outline"}
            </button>
          </div>
          {(show || (timed > 0 && !remaining)) && (
            <>
              <ul>
                {card.outline.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p>How did your answer compare?</p>
              <div className="actions">
                {["Needs practice", "Confident"].map((t, i) => (
                  <button
                    key={t}
                    onClick={() => {
                      s.setWeak(card.topic, i === 0);
                      s.record(
                        "interview:" +
                          r.id +
                          ":" +
                          card.topic +
                          ":" +
                          localDate(),
                        8,
                      );
                      setResult(card.topic + " · " + t);
                      setIdx(idx + 1);
                      reset();
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            style={{ marginTop: 14 }}
            onClick={() => {
              setIdx(idx + 1);
              reset();
            }}
          >
            Next question
          </button>
          <p role="status">{result}</p>
        </section>
        <section className="panel">
          <AudioLines />
          <h2>Review queue</h2>
          {s.weak.length ? (
            <ul>
              {s.weak.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          ) : (
            <p>Topics you self-rate as needing practice will appear here.</p>
          )}
          <h3>Behavioral practice</h3>
          <p>
            Choose one story with a concrete result. Keep the situation brief
            and reserve most of the answer for your decisions.
          </p>
          <button
            onClick={() => {
              setTag("Behavioral / STAR");
              setIdx(0);
              reset();
            }}
          >
            Practice a STAR answer
          </button>
        </section>
        <section className="panel wide">
          <h2>DSA practice tracker</h2>
          {topics.map((t) => (
            <div className="splitLine" key={t}>
              <label>
                <input
                  type="checkbox"
                  checked={s.checks.includes("dsa:" + t)}
                  onChange={() => s.check("dsa:" + t)}
                  style={{ display: "inline", width: "auto", marginRight: 8 }}
                />
                {t}
              </label>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={
                  "https://leetcode.com/problemset/?search=" +
                  encodeURIComponent(t)
                }
              >
                Practice on LeetCode
              </a>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
export function Projects() {
  const s = useApp(),
    [role, setRole] = useState(s.profile.roleId),
    [level, setLevel] = useState("Beginner"),
    [selected, setSelected] = useState<string[]>([]),
    [v, setV] = useState(0),
    r: Role = roleById[role] || roles[0],
    p = projectBrief(r, level, selected, v),
    checks = [
      "Explain the problem and target user",
      "Add installation and run commands",
      "Include a small, reproducible example",
      "Show evaluation results and trade-offs",
      "Credit datasets and dependencies",
    ];
  return (
    <div className="wrap shellPage">
      <Intro
        tag="LAB / PORTFOLIO"
        title="Project"
        accent="studio."
        copy="Turn role requirements into a scoped project, a reproducible README, and a résumé bullet backed by your own results."
      />
      <div className="panelGrid">
        <section className="panel">
          <RoleSelect
            id={r.id}
            onChange={(id) => {
              setRole(id);
              setV(0);
              setSelected([]);
            }}
          />
          <label>
            Scope
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              {["Beginner", "Intermediate", "Advanced"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <h3>Skills to demonstrate</h3>
          <div className="chips">
            {r.skills.map((x) => (
              <button
                key={x.skillId}
                aria-pressed={selected.includes(x.skillId)}
                onClick={() =>
                  setSelected(
                    selected.includes(x.skillId)
                      ? selected.filter((t) => t !== x.skillId)
                      : [...selected, x.skillId],
                  )
                }
              >
                {selected.includes(x.skillId) && <Check size={12} />}{" "}
                {skillById[x.skillId].name}
              </button>
            ))}
          </div>
          <div className="actions">
            <button className="btn primary" onClick={() => setV(v + 1)}>
              Generate another idea
            </button>
          </div>
        </section>
        <section className="panel">
          <small className="metricLabel">PROJECT BRIEF</small>
          <h2>{p.name}</h2>
          <p>{p.scope}</p>
          <div className="splitLine">
            <span>Stack</span>
            {p.stack.join(" · ")}
          </div>
          <h3>Milestones</h3>
          <ol>
            {p.milestones.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ol>
          <h3>Résumé bullet template</h3>
          <p>{p.bullet}</p>
          <button
            onClick={() =>
              download(
                "project-brief.txt",
                [
                  p.name,
                  p.scope,
                  p.stack.join(", "),
                  ...p.milestones,
                  p.bullet,
                ].join("\n\n"),
              )
            }
          >
            Export brief
          </button>
        </section>
        <section className="panel wide">
          <h2>GitHub README checklist</h2>
          <div className="checkList">
            {checks.map((t) => (
              <label key={t}>
                <input
                  type="checkbox"
                  checked={s.checks.includes("readme:" + r.id + p.name + t)}
                  onChange={() => s.check("readme:" + r.id + p.name + t)}
                />
                {t}
              </label>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
export function Insights() {
  const [domain, setD] = useState<string>("AI/ML"),
    [level, setL] = useState("All"),
    group = roles.filter(
      (r) =>
        r.domain === domain &&
        (level === "All" ||
          r.levels.some((x) => x.toLowerCase().includes(level))),
    ),
    tally = new Map<string, number>();
  group.forEach((r) =>
    r.skills.forEach((s) =>
      tally.set(s.skillId, (tally.get(s.skillId) || 0) + s.weight),
    ),
  );
  const top = [...tally].sort((a, b) => b[1] - a[1]).slice(0, 8);
  return (
    <div className="wrap shellPage">
      <Intro
        tag="RESEARCH / 2025–26 SNAPSHOT"
        title="Market"
        accent="signals."
        copy="Explore the skills emphasized in the SkillForge career taxonomy. Demand indices and salary bands are approximate editorial estimates."
      />
      <div className="panelGrid">
        <section className="panel">
          <label>
            Domain
            <select value={domain} onChange={(e) => setD(e.target.value)}>
              {domains.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label>
            Career level
            <select value={level} onChange={(e) => setL(e.target.value)}>
              <option value="All">All levels</option>
              {[...new Set(roles.flatMap((r) => r.levels))].map((l) => (
                <option value={l.toLowerCase()} key={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <h3>Skills by role weight</h3>
          {top.length ? (
            top.map(([id, n]) => (
              <div className="barRow" key={id}>
                <label>
                  <Link to={"/skills/" + id}>{skillById[id].name}</Link>
                  <b>{n}</b>
                </label>
                <div>
                  <i style={{ width: (100 * n) / top[0][1] + "%" }} />
                </div>
              </div>
            ))
          ) : (
            <p>No roles in this selection.</p>
          )}
        </section>
        <section className="panel">
          <h2>Role signals</h2>
          {group.map((r) => (
            <div className="splitLine" key={r.id}>
              <Link to={"/careers/" + r.id}>{r.name}</Link>
              <span>
                {r.demand}/100 ·{" "}
                {r.trend.at(-1)! > r.trend[0]
                  ? "Rising"
                  : r.trend.at(-1)! < r.trend[0]
                    ? "Declining"
                    : "Steady"}
              </span>
            </div>
          ))}
          <h3>Reading the snapshot</h3>
          <p>
            Skill rankings sum role-specific weights within your selection.
            Trends represent editorial scenarios. The 2025–26 edition uses broad
            occupational context from the US Bureau of Labor Statistics and the
            Adecco India Salary Guide 2025. These indices are SkillForge
            estimates, refreshed December 2026.
          </p>
          <a
            href="https://www.bls.gov/ooh/computer-and-information-technology/"
            target="_blank"
            rel="noopener noreferrer"
          >
            US occupational context · BLS
          </a>
          <br />
          <a
            href="https://www.adecco.com/en-in/-/jssmedia/project/adecco/adeccoin/pdf/india_salary_guide2025.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            India Salary Guide 2025 · Adecco
          </a>
        </section>
      </div>
    </div>
  );
}
export function About() {
  return (
    <div className="wrap shellPage">
      <Intro
        tag="FIELD NOTES / ABOUT"
        title="Inside"
        accent="SkillForge."
        copy="A private career workbench for people building a future in computing."
      />
      <div className="panelGrid">
        <section className="panel">
          <BookOpen />
          <h2>SkillForge Engine (rule-based, runs on your device)</h2>
          <p>
            The engine resolves skill aliases, compares weighted role
            requirements, and orders your learning plan by prerequisites. Each
            résumé score exposes its component rubrics. The mentor chooses
            responses from the same taxonomy.
          </p>
        </section>
        <section className="panel">
          <h2>Your workspace</h2>
          <p>
            Progress and saved résumé versions live in browser storage. Export a
            backup from the dashboard before clearing site data. External
            learning links open their respective providers.
          </p>
          <div className="actions">
            <Link className="btn quiet" to="/dashboard">
              Workspace settings
            </Link>
            <Link to="/guides">Field guides</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
