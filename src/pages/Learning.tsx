import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  Clock3,
  Cloud,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  GraduationCap,
  Layers3,
  Network,
  Play,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  domains,
  resources,
  roleById,
  roles,
  skillById,
  skills,
  type Domain,
  type Resource,
  type Skill as SkillData,
} from "../data";
import {
  calendarText,
  dateKey,
  generateRoadmap,
  nextQuestion,
  phaseNames,
  quizDifficulty,
  recommendNext,
  searchSkills,
  skillMatcher,
  weeklyPlan,
} from "../engine/learning";
import { useApp, type Status } from "../store";
import "../styles/learning.css";

gsap.registerPlugin(ScrollTrigger);

const hues: Record<Domain, string> = {
  Software: "var(--acid)",
  Cloud: "var(--cyan)",
  Data: "var(--violet-ash)",
  "AI/ML": "var(--cyan)",
  Security: "var(--ember)",
  "Other CS": "var(--acid)",
};
const marks = {
  Software: Code2,
  Cloud,
  Data: Database,
  "AI/ML": Network,
  Security: ShieldCheck,
  "Other CS": Cpu,
};
const hue = (d: Domain) => ({ "--course-accent": hues[d] }) as CSSProperties;
const levels = ["Beginner", "Intermediate", "Advanced"];

interface ReviewCard {
  due: string;
  interval: number;
}
interface ReviewState {
  scheduleStart: Record<string, string>;
  mastery: Record<string, { score: number; level: string; date: string }>;
  cards: Record<string, ReviewCard>;
  start: (role: string, day: string) => void;
  assess: (skill: string, score: number, level: string) => void;
  review: (key: string, remembered: boolean) => void;
}
const useLearning = create<ReviewState>()(
  persist(
    (set) => ({
      scheduleStart: {},
      mastery: {},
      cards: {},
      start: (role, day) =>
        set((s) => ({ scheduleStart: { ...s.scheduleStart, [role]: day } })),
      assess: (skill, score, level) =>
        set((s) => ({
          mastery: {
            ...s.mastery,
            [skill]: { score, level, date: dateKey(new Date()) },
          },
        })),
      review: (key, remembered) =>
        set((s) => {
          const last = s.cards[key]?.interval || 0;
          const interval = remembered ? Math.min(90, last ? last * 2 : 2) : 1;
          const due = new Date();
          due.setDate(due.getDate() + interval);
          return {
            cards: { ...s.cards, [key]: { interval, due: dateKey(due) } },
          };
        }),
    }),
    { name: "skillforge-review-v1", version: 1 },
  ),
);

function Assessment({ skill }: { skill: SkillData }) {
  const [running, setRunning] = useState(false),
    [seen, setSeen] = useState<number[]>([]),
    [answer, setAnswer] = useState<number | null>(null),
    [difficulty, setDifficulty] = useState(1),
    [streak, setStreak] = useState(0),
    [correct, setCorrect] = useState(0);
  const latest = useLearning((s) => s.mastery[skill.id]),
    assess = useLearning((s) => s.assess),
    record = useApp((s) => s.record);
  const limit = Math.min(5, skill.quiz.length),
    index = nextQuestion(skill, seen, difficulty),
    q = index === undefined ? undefined : skill.quiz[index];
  const start = () => {
    setSeen([]);
    setAnswer(null);
    setDifficulty(1);
    setStreak(0);
    setCorrect(0);
    setRunning(true);
  };
  const advance = () => {
    if (answer === null || !q || index === undefined) return;
    const hit = answer === q.answer,
      total = correct + Number(hit),
      newSeen = [...seen, index];
    if (newSeen.length === limit) {
      const score = Math.round((100 * total) / limit);
      assess(
        skill.id,
        score,
        score >= 80 ? "Advanced" : score >= 50 ? "Intermediate" : "Foundation",
      );
      record(
        "quiz:" + skill.id + ":" + Math.floor(score / 20),
        Math.max(1, total) * 5,
      );
      setRunning(false);
      return;
    }
    const next = quizDifficulty(difficulty, streak, hit);
    setSeen(newSeen);
    setAnswer(null);
    setDifficulty(next.difficulty);
    setStreak(next.streak);
    setCorrect(total);
  };
  return (
    <div className="learn-panel">
      {!running ? (
        <>
          <GraduationCap size={26} />
          <h3>
            {latest
              ? latest.level + " · " + latest.score + "%"
              : "Check your understanding"}
          </h3>
          <p>
            {latest
              ? "Last assessment " + latest.date
              : limit +
                " questions. The next question adapts after each answer."}
          </p>
          <button className="learn-secondary" onClick={start}>
            {latest ? "Retake assessment" : "Start assessment"}
          </button>
        </>
      ) : q ? (
        <>
          <span className="learn-meta">
            Question {seen.length + 1} / {limit} · Level {q.difficulty}
          </span>
          <h3>{q.question}</h3>
          <div className="learn-options">
            {q.options.map((opt, i) => (
              <button
                key={i}
                disabled={answer !== null}
                className={
                  answer !== null && i === q.answer
                    ? "correct"
                    : answer === i
                      ? "incorrect"
                      : ""
                }
                onClick={() => setAnswer(i)}
              >
                {opt}
              </button>
            ))}
          </div>
          {answer !== null && (
            <div aria-live="polite" className="learn-feedback">
              <b>{answer === q.answer ? "Correct" : "Review the answer"}</b>
              <p>{q.explanation}</p>
              <button className="learn-secondary" onClick={advance}>
                {seen.length + 1 === limit ? "View result" : "Next question"}
              </button>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
function Flashcards({ skill }: { skill: SkillData }) {
  const cards = useLearning((s) => s.cards),
    review = useLearning((s) => s.review),
    record = useApp((s) => s.record);
  const [flipped, setFlipped] = useState(false);
  const today = dateKey(new Date()),
    deck = skill.quiz
      .map((q, i) => ({
        q,
        key: skill.id + ":" + i,
        due: cards[skill.id + ":" + i]?.due || today,
      }))
      .sort((a, b) => a.due.localeCompare(b.due));
  const due = deck.filter((item) => item.due <= today),
    item = due[0];
  const grade = (remembered: boolean) => {
    if (!item) return;
    review(item.key, remembered);
    record("recall:" + item.key + ":" + today, 3);
    setFlipped(false);
  };
  return (
    <div className="learn-panel">
      <Layers3 size={25} />
      <span className="learn-meta">{due.length} due today</span>
      {item ? (
        <>
          <h3>{item.q.question}</h3>
          {flipped ? (
            <>
              <p>
                {item.q.options[item.q.answer]} · {item.q.explanation}
              </p>
              <div className="learn-chips">
                <button
                  className="learn-secondary"
                  onClick={() => grade(false)}
                >
                  Review tomorrow
                </button>
                <button className="learn-action" onClick={() => grade(true)}>
                  Remembered
                </button>
              </div>
            </>
          ) : (
            <button
              className="learn-secondary"
              onClick={() => setFlipped(true)}
            >
              Reveal answer
            </button>
          )}
        </>
      ) : (
        <p>Your next review is due {deck[0]?.due}.</p>
      )}
    </div>
  );
}
export function Skill() {
  const { id = "" } = useParams(),
    skill = skillById[id];
  const status = useApp((s) => s.status[id] || "todo"),
    setStatus = useApp((s) => s.setStatus);
  if (!skill) return <NoItem kind="skills" />;
  return (
    <Frame
      label={skill.category + " / Skill guide"}
      title={skill.name}
      intro={skill.why}
      aside={
        <div className="learn-stat">
          <strong>
            {skill.hours}
            <small>h</small>
          </strong>
          <span>study estimate</span>
        </div>
      }
    >
      <div className="learn-utility">
        <Select
          label="Your status"
          value={status}
          onChange={(v) => setStatus(id, v as Status)}
          options={["todo", "learning", "done"]}
        />
        {skill.prerequisites.length > 0 && (
          <div className="learn-chips">
            <span className="learn-note">Prerequisites</span>
            {skill.prerequisites.map((p) => (
              <Link className="learn-chip" key={p} to={"/skills/" + p}>
                {skillById[p]?.name || p}
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="learn-columns">
        <Section title="Learning ladder">
          <ol className="learn-steps">
            {skill.ladder.map((line, i) => (
              <li key={line}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                <div>
                  <span className="learn-meta">{levels[Math.min(i, 2)]}</span>
                  <p>{line}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>
        <Section title="Practice tasks">
          <ul className="learn-bullets">
            {skill.tasks.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Section>
      </div>
      <div className="learn-columns">
        <Section title="Skill assessment">
          <Assessment key={id} skill={skill} />
        </Section>
        <Section title="Spaced recall">
          <Flashcards key={id} skill={skill} />
        </Section>
      </div>
      <Section title="Courses">
        <div className="learn-grid">
          {resources
            .filter((r) => r.skillId === id)
            .map((r) => (
              <CourseCard key={r.id} resource={r} />
            ))}
        </div>
      </Section>
    </Frame>
  );
}

function Choice({
  title,
  body,
  selected,
  onClick,
}: {
  title: string;
  body?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={"learn-choice " + (selected ? "active" : "")}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span>
        <strong>{title}</strong>
        {body && <small>{body}</small>}
      </span>
      <i>{selected && <Check size={15} />}</i>
    </button>
  );
}
const steps = [
  "Starting point",
  "Career path",
  "Known skills",
  "Weekly pace",
  "Learning style",
];
const questions = [
  "Where are you starting?",
  "Which role are you aiming for?",
  "What can you already do?",
  "How much time can you set aside?",
  "How do you learn best?",
];
export function Onboarding() {
  const profile = useApp((s) => s.profile),
    setProfile = useApp((s) => s.setProfile),
    start = useLearning((s) => s.start);
  const [params] = useSearchParams(),
    navigate = useNavigate();
  const [draft, setDraft] = useState(() => ({
      ...profile,
      roleId: roleById[params.get("role") || ""]?.id || profile.roleId,
    })),
    [step, setStep] = useState(0),
    [query, setQuery] = useState("");
  const role = roleById[draft.roleId] || roles[0],
    matches = searchSkills(query);
  const conversation = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);
  useLayoutEffect(() => {
    const direction = step < previousStep.current ? -1 : 1;
    previousStep.current = step;
    const media = gsap.matchMedia(conversation);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const content = conversation.current?.querySelectorAll(
        ":scope > :not(.learn-wizard-nav):not(.learn-meta)",
      );
      if (content?.length)
        gsap.from(content, {
          x: direction * 16,
          opacity: 0.45,
          duration: 0.32,
          stagger: 0.035,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
    });
    return () => media.revert();
  }, [step]);
  const finish = () => {
    setProfile(draft);
    start(draft.roleId, dateKey(new Date()));
    navigate("/roadmap");
  };
  const toggleKnown = (id: string) =>
    setDraft((s) => ({
      ...s,
      known: s.known.includes(id)
        ? s.known.filter((x) => x !== id)
        : [...s.known, id],
    }));
  return (
    <Frame label="Personalize your roadmap" title="Your starting point.">
      <section className="learn-setup">
        <aside>
          <div className="learn-meta">Study profile</div>
          <ol>
            {steps.map((x, i) => (
              <li
                key={x}
                className={step === i ? "current" : i < step ? "past" : ""}
              >
                <span>
                  {i < step ? (
                    <Check size={13} />
                  ) : (
                    String(i + 1).padStart(2, "0")
                  )}
                </span>
                {x}
              </li>
            ))}
          </ol>
        </aside>
        <div className="learn-conversation" ref={conversation}>
          <span className="learn-meta">Step {step + 1} of 5</span>
          <h2>{questions[step]}</h2>
          {step === 0 && (
            <>
              <div className="learn-options">
                {[
                  ["Beginner", "I’m building my first technical skills."],
                  [
                    "Intermediate",
                    "I have shipped coursework or small projects.",
                  ],
                  ["Experienced", "I use these skills in production."],
                ].map(([title, body]) => (
                  <Choice
                    key={title}
                    title={title}
                    body={body}
                    selected={draft.level === title}
                    onClick={() => setDraft({ ...draft, level: title })}
                  />
                ))}
              </div>
              <Select
                label="Career track"
                value={draft.track}
                onChange={(v) => setDraft({ ...draft, track: v })}
                options={[
                  "Fresher",
                  "Internship",
                  "Experienced",
                  "Career switch · non-CS",
                  "Career switch · another tech role",
                ]}
              />
            </>
          )}
          {step === 1 && (
            <>
              <label className="learn-field">
                Target role
                <select
                  value={draft.roleId}
                  onChange={(e) =>
                    setDraft({ ...draft, roleId: e.target.value })
                  }
                >
                  {domains.map((d) => (
                    <optgroup key={d} label={d}>
                      {roles
                        .filter((r) => r.domain === d)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <div className="learn-role-summary" style={hue(role.domain)}>
                <DomainIcon domain={role.domain} />
                <h3>{role.name}</h3>
                <p>{role.overview}</p>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <p>
                Choose skills you can use independently. Your plan will skip
                those lessons.
              </p>
              <SearchBox
                label="Search for a skill or abbreviation"
                value={query}
                onChange={setQuery}
              />
              <div className="learn-chips learn-picker">
                {(query
                  ? matches
                  : role.skills.map((s) => skillById[s.skillId]).filter(Boolean)
                )
                  .slice(0, 32)
                  .map((s) => (
                    <button
                      className={draft.known.includes(s.id) ? "active" : ""}
                      aria-pressed={draft.known.includes(s.id)}
                      key={s.id}
                      onClick={() => toggleKnown(s.id)}
                    >
                      {draft.known.includes(s.id) && <Check size={12} />}{" "}
                      {s.name}
                    </button>
                  ))}
              </div>
              {query && !matches.length && <p>No matching skills.</p>}
              <p>{draft.known.length} selected</p>
              {draft.known.length > 0 && (
                <div className="learn-chips">
                  {draft.known.map((id) => (
                    <button
                      className="learn-chip"
                      aria-label={"Remove " + skillById[id]?.name}
                      key={id}
                      onClick={() => toggleKnown(id)}
                    >
                      {skillById[id]?.name} ×
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <div className="learn-hours">
                <strong>{draft.hours}</strong> hours / week
              </div>
              <input
                className="learn-range"
                type="range"
                min="1"
                max="40"
                aria-label="Weekly study hours"
                value={draft.hours}
                onChange={(e) =>
                  setDraft({ ...draft, hours: Number(e.target.value) })
                }
              />
              <p>
                {draft.hours > 20
                  ? "Protect at least one rest day each week. Split long sessions into focused blocks."
                  : "Choose hours you can repeat on a busy week. You can adjust this later."}
              </p>
            </>
          )}
          {step === 4 && (
            <div className="learn-options">
              {[
                [
                  "Project-based",
                  "Build a small deliverable for each milestone.",
                ],
                [
                  "Guided courses",
                  "Follow structured lessons and a phase playlist.",
                ],
                [
                  "Reading & practice",
                  "Read the concept and verify it with practice tasks.",
                ],
              ].map(([title, body]) => (
                <Choice
                  key={title}
                  title={title}
                  body={body}
                  selected={draft.style === title}
                  onClick={() => setDraft({ ...draft, style: title })}
                />
              ))}
            </div>
          )}
          <div className="learn-wizard-nav">
            {step > 0 && (
              <button
                className="learn-secondary"
                onClick={() => setStep(step - 1)}
              >
                Back
              </button>
            )}
            <button
              className="learn-action"
              onClick={() => (step === 4 ? finish() : setStep(step + 1))}
            >
              {step === 4 ? "Create my roadmap" : "Continue"}
            </button>
          </div>
        </div>
      </section>
    </Frame>
  );
}

function downloadCalendar(text: string) {
  const url = URL.createObjectURL(
      new Blob([text], { type: "text/calendar;charset=utf-8" }),
    ),
    link = document.createElement("a");
  link.href = url;
  link.download = "skillforge-roadmap.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Roadmap() {
  const profile = useApp((s) => s.profile),
    status = useApp((s) => s.status),
    configured = useApp((s) => s.configured),
    setStatus = useApp((s) => s.setStatus);
  const start = useLearning((s) => s.scheduleStart[profile.roleId]),
    [view, setView] = useState("Skill timeline");
  const nodes = useMemo(
      () =>
        generateRoadmap(
          profile,
          start ? new Date(start + "T12:00:00") : new Date(),
        ),
      [profile, start],
    ),
    weeks = useMemo(
      () => weeklyPlan(nodes, profile.hours),
      [nodes, profile.hours],
    );
  const best = useMemo(() => recommendNext(profile, status), [profile, status]),
    done = nodes.filter((n) => status[n.skill.id] === "done").length,
    role = roleById[profile.roleId];
  if (!role) return <NoItem kind="careers" />;
  const guidance = profile.track.includes("non-CS")
    ? "Use the foundation phase to build a glossary and a small working example before moving on."
    : profile.track.includes("another tech")
      ? "Connect each new concept to a system you already know and document the differences."
      : /Fresher|Internship/i.test(profile.track)
        ? "Keep a short project journal. Save one example from each phase for your internship or first-role portfolio."
        : "Document the trade-offs you make and how you validate each result.";
  return (
    <Frame
      label={configured ? "Personal learning plan" : "Roadmap preview"}
      title={role.name + " roadmap"}
      intro={
        configured
          ? profile.track +
            " track · " +
            profile.style +
            " · " +
            profile.hours +
            " hours a week"
          : "Explore a starter plan or personalize it for your experience and schedule."
      }
      aside={
        <Link to="/onboarding" className="learn-secondary">
          <SlidersHorizontal size={16} />
          {configured ? "Edit profile" : "Personalize plan"}
        </Link>
      }
    >
      <div className="learn-metrics">
        <div>
          <span className="learn-meta">Skill progress</span>
          <strong>
            {done}
            <small> / {nodes.length}</small>
          </strong>
        </div>
        <div>
          <span className="learn-meta">Study plan</span>
          <strong>
            {weeks.length}
            <small> weeks</small>
          </strong>
        </div>
        <div>
          <span className="learn-meta">Estimated effort</span>
          <strong>
            {nodes.reduce((s, n) => s + n.hours, 0)}
            <small> hours</small>
          </strong>
        </div>
        {best && (
          <Link className="learn-next" to={"/skills/" + best.id}>
            <Target size={20} />
            <span>
              <small>Next best action</small>
              {best.name}
            </span>
          </Link>
        )}
      </div>
      <p className="learn-note">{guidance}</p>
      <div className="learn-toolrow">
        <div className="learn-tabs">
          {["Skill timeline", "Weekly plan", "Playlist"].map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              className={view === v ? "active" : ""}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </div>
        {nodes.length > 0 && (
          <button
            className="learn-secondary"
            onClick={() => downloadCalendar(calendarText(nodes))}
          >
            <CalendarDays size={16} />
            Export calendar
          </button>
        )}
      </div>
      {!nodes.length ? (
        <Empty text="You already know every skill in this plan. Try an assessment or choose another role.">
          <Link to="/skills" className="learn-action">
            Browse skills
          </Link>
        </Empty>
      ) : view === "Playlist" ? (
        <Playlist />
      ) : view === "Weekly plan" ? (
        <Section title="Week by week">
          {weeks.map((w) => (
            <details className="learn-details" key={w.week} open={w.week === 1}>
              <summary>
                <span>Week {w.week}</span>
                <small>{w.hours}h</small>
              </summary>
              {w.tasks.map((t) => (
                <Link to={"/skills/" + t.skill.id} key={t.skill.id}>
                  <span>{t.skill.name}</span>
                  <span>{t.hours}h</span>
                </Link>
              ))}
            </details>
          ))}
        </Section>
      ) : (
        phaseNames.map((phase, i) => {
          const list = nodes.filter((n) => n.phase === phase);
          return (
            list.length > 0 && (
              <Section
                title={phase}
                key={phase}
                extra={<span className="learn-meta">Phase 0{i + 1}</span>}
              >
                <div className="learn-timeline">
                  <span aria-hidden className="learn-trace" />
                  {list.map((n) => (
                    <article
                      key={n.skill.id}
                      className={"learn-node " + (status[n.skill.id] || "todo")}
                    >
                      <i>
                        {status[n.skill.id] === "done" && <Check size={12} />}
                      </i>
                      <div>
                        <span className="learn-meta">
                          Week {n.week} · {n.hours}h · {n.start} – {n.end}
                        </span>
                        <h3>
                          <Link to={"/skills/" + n.skill.id}>
                            {n.skill.name}
                          </Link>
                        </h3>
                        <p>
                          {n.skill.prerequisites.length
                            ? "Prerequisites: " +
                              n.skill.prerequisites
                                .map((id) => skillById[id]?.name || id)
                                .join(", ")
                            : "No prerequisites"}
                        </p>
                      </div>
                      <Select
                        label={"Status for " + n.skill.name}
                        value={status[n.skill.id] || "todo"}
                        onChange={(v) => setStatus(n.skill.id, v as Status)}
                        options={["todo", "learning", "done"]}
                      />
                    </article>
                  ))}
                </div>
              </Section>
            )
          );
        })
      )}
    </Frame>
  );
}

const formatMinutes = (minutes: number) =>
  minutes >= 60
    ? Math.floor(minutes / 60) +
      "h" +
      (minutes % 60 ? " " + (minutes % 60) + "m" : "")
    : minutes + "m";

function DomainIcon({ domain }: { domain: Domain }) {
  const Icon = marks[domain] || Code2;
  return <Icon size={23} strokeWidth={1.4} aria-hidden />;
}
function Frame({
  label,
  title,
  intro,
  aside,
  children,
}: {
  label: string;
  title: string;
  intro?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="learn-page">
      <header className="learn-head">
        <div>
          <div className="learn-kicker">
            <span />
            {label}
          </div>
          <h1>{title}</h1>
          {intro && <p>{intro}</p>}
        </div>
        {aside}
      </header>
      {children}
    </div>
  );
}
function Section({
  title,
  children,
  extra,
}: {
  title: string;
  children: ReactNode;
  extra?: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    const ctx = gsap.context(() => {
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const heading = root.current?.querySelector(".learn-section-head");
        if (heading)
          gsap.from(heading, {
            opacity: 0.45,
            y: 12,
            duration: 0.45,
            clearProps: "opacity,transform",
            scrollTrigger: { trigger: heading, start: "top 97%", once: true },
          });
        const trace = root.current?.querySelector(".learn-trace");
        if (trace)
          gsap.fromTo(
            trace,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: {
                trigger: root.current,
                start: "top 76%",
                end: "bottom 54%",
                scrub: true,
              },
            },
          );
      });
    }, root);
    return () => {
      media.revert();
      ctx.revert();
    };
  }, [title]);
  return (
    <section className="learn-section" ref={root}>
      <div className="learn-section-head">
        <h2>{title}</h2>
        {extra}
      </div>
      {children}
    </section>
  );
}
function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <label className="learn-search">
      <Search size={17} />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
      />
    </label>
  );
}
function Select({
  label,
  value,
  onChange,
  options,
  all,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  all?: string;
}) {
  return (
    <label className="learn-select">
      <span>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {all && <option value="">{all}</option>}
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown size={14} aria-hidden />
    </label>
  );
}
function Empty({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="learn-empty">
      <BookOpen size={24} />
      <p>{text}</p>
      {children}
    </div>
  );
}
function Count({ count, unit }: { count: number; unit: string }) {
  return (
    <p className="learn-count" aria-live="polite">
      {count} {unit}
      {count === 1 ? "" : "s"}
    </p>
  );
}
function More({
  total,
  count,
  increase,
}: {
  total: number;
  count: number;
  increase: () => void;
}) {
  return total > count ? (
    <button className="learn-secondary learn-more" onClick={increase}>
      Show more ({total - count})
    </button>
  ) : null;
}
function Chip({ children }: { children: ReactNode }) {
  return <span className="learn-chip">{children}</span>;
}
function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values) - 1,
    max = Math.max(...values) + 1;
  const pts = values
    .map((v, i) =>
      [
        (i * 100) / Math.max(1, values.length - 1),
        36 - ((v - min) / (max - min)) * 32,
      ].join(","),
    )
    .join(" ");
  return (
    <svg
      className="learn-spark"
      role="img"
      aria-label={"Demand index trend: " + values.join(", ")}
      viewBox="0 0 100 40"
    >
      <path d="M0 39.5h100" stroke="currentColor" opacity=".18" />
      <polyline
        points={pts}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function NoItem({ kind }: { kind: "careers" | "skills" }) {
  return (
    <Frame label="Library" title="Entry unavailable">
      <Empty text="This catalog link does not match an entry.">
        <Link className="learn-action" to={"/" + kind}>
          Browse {kind}
        </Link>
      </Empty>
    </Frame>
  );
}

export function Careers() {
  const [params, setParams] = useSearchParams(),
    domain = domains.find((d) => d === params.get("domain")) || "";
  const setDomain = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set("domain", value);
    else next.delete("domain");
    setParams(next, { replace: true });
  };
  const [query, setQuery] = useState(""),
    [level, setLevel] = useState(""),
    [demand, setDemand] = useState("");
  const result = roles.filter(
    (r) =>
      (!domain || r.domain === domain) &&
      (!level || r.levels.includes(level)) &&
      (!demand ||
        (demand === "80 and above" ? r.demand >= 80 : r.demand < 80)) &&
      [
        r.name,
        r.domain,
        ...r.tools,
        ...r.skills.map((s) => skillById[s.skillId]?.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const clear = () => {
    setQuery("");
    setDomain("");
    setLevel("");
    setDemand("");
  };
  return (
    <Frame
      label="Career atlas"
      title="Find your field."
      intro="Explore the work, skills, and projects behind each career path."
      aside={
        <div className="learn-stat">
          <strong>{roles.length}</strong>
          <span>career paths</span>
        </div>
      }
    >
      <section aria-label="Career filters">
        <div className="learn-filter">
          <SearchBox
            value={query}
            onChange={setQuery}
            label="Search roles or tools"
          />
          <Select
            label="Domain"
            value={domain}
            onChange={setDomain}
            options={domains}
            all="All domains"
          />
          <Select
            label="Level"
            value={level}
            onChange={setLevel}
            options={[...new Set(roles.flatMap((r) => r.levels))]}
            all="All levels"
          />
          <Select
            label="Demand index"
            value={demand}
            onChange={setDemand}
            options={["80 and above", "Below 80"]}
            all="All scores"
          />
        </div>
        <Count count={result.length} unit="career" />
      </section>
      <section className="learn-grid" aria-label="Career paths">
        {result.map((role) => (
          <Link
            className="learn-role"
            style={hue(role.domain)}
            to={"/careers/" + role.id}
            key={role.id}
          >
            <div className="learn-role-top">
              <span className="learn-mark">
                <DomainIcon domain={role.domain} />
              </span>
              <span className="learn-meta">{role.domain}</span>
            </div>
            <h2>{role.name}</h2>
            <p>{role.overview}</p>
            <div className="learn-role-foot">
              <span>{role.skills.length} skills</span>
              <span>{role.demand}/100 demand</span>
            </div>
          </Link>
        ))}
      </section>
      {!result.length && (
        <Empty text="No roles match these filters.">
          <button className="learn-secondary" onClick={clear}>
            Clear filters
          </button>
        </Empty>
      )}
    </Frame>
  );
}

export function Career() {
  const { id = "" } = useParams(),
    role = roleById[id];
  const known = useApp((s) => s.profile.known),
    status = useApp((s) => s.status),
    configured = useApp((s) => s.configured);
  if (!role) return <NoItem kind="careers" />;
  const covered = new Set([
    ...known,
    ...Object.keys(status).filter((skillId) => status[skillId] === "done"),
  ]);
  const fit = skillMatcher(
    [...covered]
      .map((id) => skillById[id]?.name)
      .filter(Boolean)
      .join(", "),
    role,
  );
  const salary = (pair: [number, number], usd = false) =>
    pair
      .map((v) =>
        usd
          ? "$" +
            new Intl.NumberFormat("en-US", { notation: "compact" }).format(v)
          : "₹" +
            (v / 100000).toLocaleString("en-IN", { maximumFractionDigits: 1 }) +
            " lakh",
      )
      .join(" – ");
  return (
    <Frame
      label={role.domain + " / Career profile"}
      title={role.name}
      intro={role.overview}
      aside={
        <Link className="learn-action" to={"/onboarding?role=" + role.id}>
          Build my roadmap
        </Link>
      }
    >
      <div className="learn-columns">
        <Section title="A day in the role">
          <ol className="learn-steps">
            {role.dayInLife.map((x, i) => (
              <li key={x}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                <span>{x}</span>
              </li>
            ))}
          </ol>
        </Section>
        <Section title="Market snapshot">
          <div className="learn-market" style={hue(role.domain)}>
            <div>
              <span className="learn-meta">Demand index</span>
              <strong>
                {role.demand}
                <small>/100</small>
              </strong>
            </div>
            <Sparkline values={role.trend} />
          </div>
          <div className="learn-salaries">
            <p>
              India <b>{salary(role.salary.inr)}</b>
            </p>
            <p>
              United States <b>{salary(role.salary.usd, true)}</b>
            </p>
          </div>
          <p className="learn-note">
            Annual pay · approximate, 2025–26 snapshot.{" "}
            <Link to="/insights">Source notes</Link>
          </p>
        </Section>
      </div>
      <Section
        title="Skill coverage"
        extra={
          configured && (
            <span className="learn-meta">
              {fit.score}% weighted profile match
            </span>
          )
        }
      >
        {configured && (
          <p className="learn-fit-note">
            {fit.missingCritical.length
              ? "Highest-priority gaps: " +
                fit.missingCritical
                  .slice(0, 3)
                  .map((s) => s.name)
                  .join(", ") +
                "."
              : "Your profile covers the required skills."}
          </p>
        )}
        <div className="learn-columns">
          {[true, false].map((req) => (
            <div className="learn-list" key={String(req)}>
              <h3>{req ? "Required skills" : "Nice to have"}</h3>
              {role.skills
                .filter((ref) => ref.required === req)
                .map((ref) => (
                  <Link key={ref.skillId} to={"/skills/" + ref.skillId}>
                    <span>
                      {skillById[ref.skillId]?.name}
                      {covered.has(ref.skillId) && (
                        <small className="learn-known">Known</small>
                      )}
                    </span>
                    <span
                      className="learn-weight"
                      aria-label={"Weight " + ref.weight + " out of 5"}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <i key={n} className={n <= ref.weight ? "lit" : ""} />
                      ))}
                    </span>
                  </Link>
                ))}
            </div>
          ))}
        </div>
      </Section>
      <div className="learn-columns">
        <Section title="Portfolio projects">
          <ul className="learn-bullets">
            {role.projects.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Section>
        <Section title="Prepare for interviews">
          <ul className="learn-bullets">
            {role.interviewTopics.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Section>
      </div>
      <Section title="Tools">
        <div className="learn-chips">
          {role.tools.map((x) => (
            <Chip key={x}>{x}</Chip>
          ))}
        </div>
      </Section>
      <Section title="Related paths">
        <div className="learn-chips">
          {role.relatedRoles
            .filter((x) => roleById[x])
            .map((x) => (
              <Link key={x} className="learn-secondary" to={"/careers/" + x}>
                {roleById[x].name}
              </Link>
            ))}
        </div>
      </Section>
    </Frame>
  );
}

export function Skills() {
  const [query, setQuery] = useState(""),
    [domain, setDomain] = useState(""),
    [limit, setLimit] = useState(36);
  const result = useMemo(
    () => searchSkills(query).filter((s) => !domain || s.category === domain),
    [query, domain],
  );
  return (
    <Frame
      label="Skill library"
      title="Build your expertise."
      intro="Find a skill, test your understanding, and put it into practice."
      aside={
        <div className="learn-stat">
          <strong>{skills.length}</strong>
          <span>skills indexed</span>
        </div>
      }
    >
      <div className="learn-filter">
        <SearchBox
          label="Search skills and aliases"
          value={query}
          onChange={setQuery}
        />
        <Select
          label="Domain"
          value={domain}
          onChange={setDomain}
          options={domains}
          all="All domains"
        />
      </div>
      <Count count={result.length} unit="skill" />
      <section className="learn-skill-grid" aria-label="Skills">
        {result.slice(0, limit).map((s) => (
          <Link
            className="learn-skill"
            key={s.id}
            to={"/skills/" + s.id}
            style={hue(s.category)}
          >
            <DomainIcon domain={s.category} />
            <div>
              <span className="learn-meta">{s.category}</span>
              <h2>{s.name}</h2>
              <span>{s.hours}h study estimate</span>
            </div>
          </Link>
        ))}
      </section>
      {!result.length && (
        <Empty text="No matching skills. Try a shorter search or another domain." />
      )}
      <More
        total={result.length}
        count={limit}
        increase={() => setLimit((v) => v + 36)}
      />
    </Frame>
  );
}

function CourseCard({ resource: r }: { resource: Resource }) {
  const isSaved = useApp((s) => s.saved.includes(r.id)),
    watched = useApp((s) => s.watched.includes(r.id)),
    toggleSaved = useApp((s) => s.toggleSaved),
    toggleWatched = useApp((s) => s.toggleWatched);
  const skill = skillById[r.skillId],
    isYoutube = /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(r.url);
  return (
    <article className="learn-course" style={hue(skill.category)}>
      <div className="learn-art" aria-hidden>
        <div className="learn-art-ring" />
        <DomainIcon domain={skill.category} />
        <span>{skill.name}</span>
        <i>{r.type}</i>
      </div>
      <div className="learn-course-body">
        <div className="learn-courseline">
          <span>
            {r.level} · {r.language}
          </span>
          <span>
            <Clock3 size={13} /> {formatMinutes(r.duration)}
          </span>
        </div>
        <h3>{r.title}</h3>
        <p>
          {r.creator}
          {!r.verified && <span className="learn-source-tag">Search link</span>}
        </p>
        <div className="learn-course-actions">
          <a href={r.url} target="_blank" rel="noopener noreferrer">
            {isYoutube ? "Open on YouTube" : "Open resource"}
            <ExternalLink size={14} />
          </a>
          <button
            aria-pressed={isSaved}
            title={isSaved ? "Remove from saved" : "Save for later"}
            aria-label={
              (isSaved ? "Remove saved course " : "Save for later: ") + r.title
            }
            onClick={() => toggleSaved(r.id)}
          >
            <Bookmark size={17} fill={isSaved ? "currentColor" : "none"} />
          </button>
        </div>
        <button
          className="learn-watch"
          aria-pressed={watched}
          onClick={() => toggleWatched(r.id)}
        >
          {watched ? <CheckCheck size={15} /> : <Play size={14} />}{" "}
          {watched ? "Watched" : "Mark as watched"}
        </button>
      </div>
    </article>
  );
}

function Playlist() {
  const profile = useApp((s) => s.profile),
    nodes = useMemo(() => generateRoadmap(profile), [profile]);
  const list = nodes
    .map((node) => ({
      node,
      resource: resources.find((r) => r.skillId === node.skill.id),
    }))
    .filter((x) => x.resource);
  const total = list.reduce((sum, x) => sum + x.resource!.duration, 0);
  return (
    <Section
      title="Learning path playlist"
      extra={<span className="learn-meta">{formatMinutes(total)} total</span>}
    >
      <p className="learn-note">
        One starting resource per skill in your {roleById[profile.roleId]?.name}{" "}
        roadmap. Search-link durations are study budgets.
      </p>
      {!list.length && (
        <Empty text="Your selected skills cover this roadmap. Choose another role to build a new playlist." />
      )}
      {phaseNames.map((phase) => {
        const entries = list.filter((x) => x.node.phase === phase);
        return (
          entries.length > 0 && (
            <details
              className="learn-details"
              key={phase}
              open={phase === "Foundation"}
            >
              <summary>
                <span>{phase}</span>
                <small>
                  {formatMinutes(
                    entries.reduce((sum, x) => sum + x.resource!.duration, 0),
                  )}
                </small>
              </summary>
              {entries.map(({ resource: r }, i) => (
                <a
                  key={r!.id}
                  href={r!.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <span>
                    {String(i + 1).padStart(2, "0")} · {r!.title}
                  </span>
                  <ExternalLink size={14} />
                </a>
              ))}
            </details>
          )
        );
      })}
    </Section>
  );
}

export function Courses() {
  const [tab, setTab] = useState("All resources"),
    [query, setQuery] = useState(""),
    [domain, setDomain] = useState(""),
    [skill, setSkill] = useState(""),
    [level, setLevel] = useState(""),
    [language, setLanguage] = useState(""),
    [order, setOrder] = useState("Catalog order"),
    [count, setCount] = useState(15);
  const saved = useApp((s) => s.saved);
  const filtered = useMemo(() => {
    const result = resources.filter(
      (r) =>
        (tab !== "Saved" || saved.includes(r.id)) &&
        (!domain || skillById[r.skillId].category === domain) &&
        (!skill || skillById[r.skillId].name === skill) &&
        (!level || r.level === level) &&
        (!language || r.language === language) &&
        [r.title, r.creator, skillById[r.skillId].name]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
    if (order !== "Catalog order")
      result.sort((a, b) =>
        order === "Shortest first"
          ? a.duration - b.duration
          : b.duration - a.duration,
      );
    return result;
  }, [query, domain, skill, level, language, order, saved, tab]);
  return (
    <Frame
      label="Resource library"
      title="The course shelf."
      intro="Choose a study session, save resources, or follow the sequence in your roadmap."
    >
      <div className="learn-tabs">
        {["All resources", "Saved", "My playlist"].map((x) => (
          <button
            className={x === tab ? "active" : ""}
            aria-pressed={x === tab}
            onClick={() => setTab(x)}
            key={x}
          >
            {x}
          </button>
        ))}
      </div>
      {tab === "My playlist" ? (
        <Playlist />
      ) : (
        <>
          <div className="learn-filter">
            <SearchBox
              label="Search resources"
              value={query}
              onChange={setQuery}
            />
            <Select
              label="Domain"
              value={domain}
              onChange={(v) => {
                setDomain(v);
                setSkill("");
              }}
              options={domains}
              all="All domains"
            />
            <Select
              label="Skill"
              value={skill}
              onChange={setSkill}
              options={skills
                .filter((s) => !domain || s.category === domain)
                .map((s) => s.name)
                .sort()}
              all="All skills"
            />
            <Select
              label="Level"
              value={level}
              onChange={setLevel}
              options={[...new Set(resources.map((r) => r.level))]}
              all="All levels"
            />
            <Select
              label="Language"
              value={language}
              onChange={setLanguage}
              options={[...new Set(resources.map((r) => r.language))]}
              all="All languages"
            />
            <Select
              label="Order"
              value={order}
              onChange={setOrder}
              options={["Catalog order", "Shortest first", "Longest first"]}
            />
          </div>
          <Count count={filtered.length} unit="resource" />
          <section className="learn-grid" aria-label="Course results">
            {filtered.slice(0, count).map((r) => (
              <CourseCard resource={r} key={r.id} />
            ))}
          </section>
          {!filtered.length && (
            <Empty
              text={
                tab === "Saved" && !saved.length
                  ? "Save a course with the bookmark button to find it here."
                  : "No resources match this selection."
              }
            />
          )}
          <More
            total={filtered.length}
            count={count}
            increase={() => setCount((v) => v + 15)}
          />
        </>
      )}
    </Frame>
  );
}
