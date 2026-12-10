import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { Link, NavLink } from "react-router-dom";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Check,
  Copy,
  Download,
  FileText,
  Fingerprint,
  ListChecks,
  Plus,
  Printer,
  ScanText,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import { roles, type Role } from "../data";
import { useApp } from "../store";
import { skillMatcher } from "../engine/learning";
import {
  parseResume,
  sectionNames,
  type SourceDetails,
} from "../engine/resumeParser";
import {
  scoreResume,
  smartChecks,
  type ResumeScore,
} from "../engine/resumeScorer";
import {
  boostBullet,
  coverLetterGen,
  emptyFacts,
  jdAnalyzer,
  linkedInGen,
  profileSkillText,
  resumeSections,
  resumeText,
  summaryDraft,
  templates,
  type ResumeFacts,
  type Template,
} from "../engine/resumeTools";
import {
  downloadDocx,
  downloadText,
  printDocument,
  readResumeFile,
} from "../engine/resumeFiles";
import "../styles/resume.css";

type Draft = {
  id: string;
  label: string;
  facts: ResumeFacts;
  template: Template;
  roleId: string;
  years: number;
};
const newDraft = (id: string, label: string, roleId: string): Draft => ({
  id,
  label,
  roleId,
  facts: { ...emptyFacts },
  template: "Studio",
  years: 0,
});
type Vault = {
  versions: Draft[];
  selected: string;
  save: (id: string, patch: Partial<Draft>) => void;
  select: (id: string) => void;
  add: (draft: Draft) => void;
};
const useVault = create<Vault>()(
  persist(
    (set) => ({
      versions: [newDraft("first", "First draft", "")],
      selected: "first",
      save: (id, patch) =>
        set((state) => ({
          versions: state.versions.map((d) =>
            d.id === id ? { ...d, ...patch } : d,
          ),
        })),
      select: (selected) => set({ selected }),
      add: (d) =>
        set((state) => ({ versions: [...state.versions, d], selected: d.id })),
    }),
    { name: "skillforge-resumes-v1" },
  ),
);
const getRole = (id: string) => roles.find((r) => r.id === id) || roles[0];
const roleOptions = () =>
  roles.map((r) => (
    <option key={r.id} value={r.id}>
      {r.name}
    </option>
  ));

function Frame({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  children: ReactNode;
}) {
  return (
    <div className="sf-resume">
      <header className="sf-rhead">
        <div className="sf-rkicker">
          <span className="sf-rline" />
          Career toolkit
        </div>
        <h1>
          {title} <em>{accent}</em>
        </h1>
        <nav className="sf-rtabs" aria-label="Résumé tools">
          <NavLink to="/resume/builder">
            <FileText size={16} />
            Builder
          </NavLink>
          <NavLink to="/resume/analyzer">
            <ScanText size={16} />
            Analyzer
          </NavLink>
          <NavLink to="/job-match">
            <ListChecks size={16} />
            Job match
          </NavLink>
        </nav>
      </header>
      {children}
      <footer className="sf-rprivacy">
        <Fingerprint size={20} />
        <span>
          SkillForge Engine (rule-based, runs on your device). Résumé data never
          leaves this browser.
        </span>
      </footer>
    </div>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="sf-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Paper({
  draft,
  printRef,
}: {
  draft: Draft;
  printRef: React.RefObject<HTMLDivElement>;
}) {
  const f = draft.facts,
    sections = resumeSections(f, draft.template);
  return (
    <div className="sf-paperwrap">
      <div
        className={"sf-paper " + draft.template.toLowerCase()}
        ref={printRef}
        data-print-title={(f.name || "SkillForge") + " — résumé"}
      >
        <h2>{f.name || "Your name"}</h2>
        {f.title && <p className="sf-paper-title">{f.title}</p>}
        <p className="sf-paper-contact">
          {[f.email, f.phone, f.city].filter(Boolean).join("  |  ")}
        </p>
        <p className="sf-paper-contact">{f.links}</p>
        {sections.map(({ heading, text }) => (
          <section key={heading}>
            <h3>{heading}</h3>
            {text.split("\n").map((l, i) => (
              <p className="sf-paper-line" key={i}>
                {l || "\u00a0"}
              </p>
            ))}
          </section>
        ))}
        {!sections.length && !f.name && (
          <div className="sf-paper-empty">
            <span />
            <span />
            <span />
            <p>Your details will appear here as you write.</p>
          </div>
        )}
      </div>
    </div>
  );
}
const steps = [
  "Contact",
  "Summary",
  "Experience",
  "Projects",
  "Education",
  "Skills",
  "Credentials",
  "Links",
  "Export",
];
const fieldMeta: Record<string, [keyof ResumeFacts, string, string][]> = {
  Contact: [
    ["name", "Full name", ""],
    ["title", "Professional title", ""],
    ["email", "Email", ""],
    ["phone", "Phone", ""],
    ["city", "Location", ""],
  ],
  Summary: [
    [
      "summary",
      "Professional summary",
      "Highlight your focus, relevant work, and the role you want.",
    ],
  ],
  Experience: [
    [
      "experience",
      "Experience",
      "Role | Employer | Jan 2024 – Present\n- Describe your contribution, technique, and result.",
    ],
  ],
  Projects: [
    [
      "projects",
      "Selected projects",
      "Project name\n- What did you build, how did you build it, and who used it?",
    ],
  ],
  Education: [
    ["education", "Education", "Degree | Institution | Graduation year"],
    ["gpa", "CGPA (optional)", ""],
  ],
  Skills: [
    [
      "skills",
      "Grouped technical skills",
      "Languages: …\nFrameworks: …\nTools: …",
    ],
  ],
  Credentials: [
    ["certifications", "Certifications", "Credential | Issuer | Year"],
    [
      "achievements",
      "Achievements",
      "Award or recognition | Organization | Year",
    ],
    ["publications", "Publications", "Title | Venue | Year | DOI or link"],
  ],
  Links: [
    [
      "links",
      "GitHub, LinkedIn, and portfolio",
      "Add one complete URL per line.",
    ],
  ],
};
function Booster({ append }: { append: (v: string) => void }) {
  const [line, setLine] = useState(""),
    [tech, setTech] = useState(""),
    [metric, setMetric] = useState(""),
    [category, setCategory] = useState<
      "build" | "lead" | "analyze" | "operate"
    >("build");
  const result = boostBullet(line, tech, metric, category);
  return (
    <details className="sf-details">
      <summary>Bullet booster</summary>
      <div className="sf-detailbody">
        <Field label="Rough bullet">
          <textarea
            value={line}
            onChange={(e) => setLine(e.target.value)}
            placeholder="Worked on the reporting dashboard"
          />
        </Field>
        <Field label="Contribution">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
          >
            {["build", "lead", "analyze", "operate"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Technology or method">
          <input value={tech} onChange={(e) => setTech(e.target.value)} />
        </Field>
        <Field label="Verified outcome">
          <input
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
            placeholder="e.g. saving four hours per report"
          />
        </Field>
        {result.prompts.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {result.variants.map((s, i) => (
          <div className="sf-suggestion" key={s}>
            <p>{s}</p>
            <button className="sf-subtle" onClick={() => append(s)}>
              Use draft {i + 1}
            </button>
          </div>
        ))}
      </div>
    </details>
  );
}
function Extras({ draft, role }: { draft: Draft; role: Role }) {
  const [company, setCompany] = useState(""),
    [tone, setTone] = useState<"Direct" | "Formal" | "Warm">("Direct"),
    [out, setOut] = useState("");
  return (
    <details className="sf-details">
      <summary>Cover letter & LinkedIn copy</summary>
      <div className="sf-detailbody">
        <Field label="Organization">
          <input value={company} onChange={(e) => setCompany(e.target.value)} />
        </Field>
        <Field label="Letter tone">
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as typeof tone)}
          >
            {["Direct", "Formal", "Warm"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <div className="sf-actions">
          <button
            onClick={() =>
              setOut(coverLetterGen(draft.facts, role, company, tone))
            }
          >
            Generate letter
          </button>
          <button onClick={() => setOut(linkedInGen(draft.facts, role))}>
            Generate LinkedIn copy
          </button>
        </div>
        {out && (
          <>
            <Field label="Edit generated text">
              <textarea
                rows={9}
                value={out}
                onChange={(e) => setOut(e.target.value)}
              />
            </Field>
            <button
              className="sf-subtle"
              onClick={() => downloadText("career-copy.txt", out)}
            >
              Download text
            </button>
          </>
        )}
      </div>
    </details>
  );
}
export function ResumeBuilder() {
  const profileRole = useApp((s) => s.profile.roleId);
  const { versions, selected, save, select, add } = useVault();
  const draft = versions.find((d) => d.id === selected) || versions[0];
  const role = getRole(draft.roleId || profileRole),
    f = draft.facts;
  const [step, setStep] = useState(0),
    [paper, setPaper] = useState<"A4" | "Letter">("A4"),
    [tab, setTab] = useState<"Edit" | "Preview">("Edit");
  const printRef = useRef<HTMLDivElement>(null);
  const saveFact = (key: keyof ResumeFacts, value: string | boolean) =>
    save(draft.id, { facts: { ...f, [key]: value } });
  const full = resumeText(f, draft.template);
  const gaps = useMemo(() => skillMatcher(full, role), [full, role]);
  const current = steps[step];
  const checks = useMemo(
    () =>
      smartChecks(
        full,
        draft.years,
        String(f[fieldMeta[current]?.[0]?.[0] || "summary"]),
      ),
    [full, draft.years, f, current],
  );
  const [exportStatus, setExportStatus] = useState("");
  const exportDocx = async () => {
    try {
      await downloadDocx(f, draft.template, paper);
      setExportStatus("DOCX downloaded.");
    } catch {
      setExportStatus(
        "DOCX export could not finish. Try again or use ATS text.",
      );
    }
  };
  const valid = !!full.trim();
  const saveVersion = () =>
    add({
      ...draft,
      id: crypto.randomUUID(),
      roleId: role.id,
      label: role.name + " · " + (versions.length + 1),
      facts: { ...f },
    });
  const targetTemplate = /research|scientist/i.test(role.name)
    ? "Research"
    : /manager|architect|principal/i.test(role.name)
      ? "Principal"
      : draft.years < 2
        ? "Graduate"
        : "Studio";
  const sectionOrder = resumeSections(
    {
      ...emptyFacts,
      summary: "x",
      projects: "x",
      experience: "x",
      skills: "x",
      education: "x",
      achievements: "x",
      publications: "x",
      certifications: "x",
    },
    targetTemplate,
  ).map((s) => s.heading);
  return (
    <Frame title="Résumé" accent="builder.">
      <div className="sf-rintro">
        <p>
          Shape your experience into a targeted, text-first résumé. Every edit
          saves on this device.
        </p>
      </div>
      <section className="sf-rtoolbar">
        <Field label="Version">
          <select value={draft.id} onChange={(e) => select(e.target.value)}>
            {versions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </Field>
        <button onClick={saveVersion}>
          <Plus size={16} /> Save as new version
        </button>
        <Field label="Target role">
          <select
            value={role.id}
            onChange={(e) => save(draft.id, { roleId: e.target.value })}
          >
            {roleOptions()}
          </select>
        </Field>
      </section>
      <div className="sf-mobiletabs">
        {(["Edit", "Preview"] as const).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <div
        className={"sf-editgrid " + (tab === "Preview" ? "show-preview" : "")}
      >
        <section className="sf-pane sf-editor">
          <div className="sf-panemeta">
            Document editor{" "}
            <span>
              Step {step + 1} / {steps.length}
            </span>
          </div>
          <div className="sf-stepnav" aria-label="Résumé sections">
            {steps.map((s, i) => (
              <button
                key={s}
                aria-current={step === i ? "step" : undefined}
                onClick={() => setStep(i)}
              >
                {s}
              </button>
            ))}
          </div>
          <h2>{current}</h2>
          {fieldMeta[current]?.map(([key, label, hint]) => (
            <Field key={key} label={label}>
              {current === "Contact" || key === "gpa" ? (
                <input
                  type={
                    key === "email" ? "email" : key === "phone" ? "tel" : "text"
                  }
                  value={String(f[key])}
                  onChange={(e) => saveFact(key, e.target.value)}
                />
              ) : (
                <textarea
                  rows={current === "Credentials" ? 3 : 7}
                  value={String(f[key])}
                  placeholder={hint}
                  onChange={(e) => saveFact(key, e.target.value)}
                />
              )}
            </Field>
          ))}
          {current === "Contact" && (
            <Field label="Years of experience">
              <input
                type="number"
                min={0}
                max={65}
                value={draft.years}
                onChange={(e) =>
                  save(draft.id, {
                    years: Math.min(65, Math.max(0, Number(e.target.value))),
                  })
                }
              />
            </Field>
          )}
          {current === "Education" && (
            <label className="sf-check">
              <input
                type="checkbox"
                checked={f.showGpa}
                onChange={(e) => saveFact("showGpa", e.target.checked)}
              />
              Include CGPA in exported résumé
            </label>
          )}
          {current === "Summary" && (
            <button onClick={() => saveFact("summary", summaryDraft(f, role))}>
              Use a role-targeted summary
            </button>
          )}
          {(current === "Experience" || current === "Projects") && (
            <Booster
              append={(v) => {
                const key =
                  current === "Experience" ? "experience" : "projects";
                saveFact(key, [f[key], "- " + v].filter(Boolean).join("\n"));
              }}
            />
          )}
          {current === "Export" && (
            <>
              <Field label="Version name">
                <input
                  value={draft.label}
                  onChange={(e) => save(draft.id, { label: e.target.value })}
                />
              </Field>
              <Field label="Paper size">
                <select
                  value={paper}
                  onChange={(e) => setPaper(e.target.value as typeof paper)}
                >
                  <option>A4</option>
                  <option>Letter</option>
                </select>
              </Field>
              <p>
                Choose “Save as PDF” in the print dialog to keep the text
                selectable.
              </p>
              <div className="sf-actions">
                <button
                  className="sf-mainbtn"
                  disabled={!valid}
                  onClick={() =>
                    printRef.current && printDocument(printRef.current, paper)
                  }
                >
                  <Printer size={16} />
                  Print / Save PDF
                </button>
                <button disabled={!valid} onClick={() => void exportDocx()}>
                  DOCX
                </button>
                <button
                  disabled={!valid}
                  onClick={() => downloadText("resume.txt", full)}
                >
                  ATS text
                </button>
                <button
                  onClick={() =>
                    downloadText(
                      "resume-version.json",
                      JSON.stringify(draft, null, 2),
                      "application/json",
                    )
                  }
                >
                  Version JSON
                </button>
              </div>
              <p role="status">{exportStatus}</p>
              <Extras draft={draft} role={role} />
            </>
          )}
          {step < steps.length - 1 && (
            <div className="sf-stepfoot">
              <button disabled={!step} onClick={() => setStep((i) => i - 1)}>
                Back
              </button>
              <button
                className="sf-mainbtn"
                onClick={() => setStep((i) => i + 1)}
              >
                Continue
              </button>
            </div>
          )}
          <details className="sf-details">
            <summary>Targeting & writing checks</summary>
            <div className="sf-detailbody">
              <p>
                Suggested order for {role.name}: {sectionOrder.join(" · ")}.
              </p>
              <button
                onClick={() => save(draft.id, { template: targetTemplate })}
              >
                Apply {targetTemplate} layout
              </button>
              <h3>Missing role keywords</h3>
              <p>
                {gaps.missingCritical.map((s) => s.name).join(", ") ||
                  "All required keywords are present."}
              </p>
              <p>Include a skill only when you can describe how you used it.</p>
              {checks.map((n, i) => (
                <p key={i}>{n}</p>
              ))}
            </div>
          </details>
        </section>
        <section className="sf-preview">
          <div className="sf-previewhead">
            <div className="sf-panemeta">
              <FileText size={15} /> Live preview
            </div>
            <Field label="Template">
              <select
                value={draft.template}
                onChange={(e) =>
                  save(draft.id, { template: e.target.value as Template })
                }
              >
                {templates.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
          </div>
          <Paper draft={draft} printRef={printRef} />
          <p className="sf-saved">
            <Check size={14} /> Saved on this device
          </p>
        </section>
      </div>
    </Frame>
  );
}
const sample =
  "Mira Sen\nFrontend Developer\nmira@example.com | https://github.com/example\n\nSummary\nFrontend developer building accessible tools for small product teams.\n\nExperience\nFrontend Developer | Sample Studio | Jan 2023 – Present\n- Worked on the customer dashboard.\n- Reduced initial load time by 28% using React route splitting across 12 reporting pages.\n\nProjects\nService status monitor\n- Built a TypeScript dashboard using REST APIs to visualize response times for 8 services.\n\nTechnical Skills\nJavaScript, TypeScript, React, CSS, Git, SQL\n\nEducation\nB.Tech, Computer Science | 2022";
const tags = (items: { id: string; name: string }[], empty: string) =>
  items.length ? (
    <div className="sf-tags">
      {items.map((s) => (
        <Link to={"/skills/" + s.id} key={s.id}>
          {s.name}
        </Link>
      ))}
    </div>
  ) : (
    <p>{empty}</p>
  );
function ScoreRing({ value }: { value: number }) {
  const ring = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ring.current;
    if (!el) return;
    const number = el.querySelector("strong")!;
    const arc = el.querySelector("circle[pathLength]")!;
    const media = gsap.matchMedia(el);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap
        .timeline({
          defaults: { duration: 0.8, ease: "power2.out" },
          scrollTrigger: { trigger: el, start: "top 96%", once: true },
        })
        .fromTo(
          arc,
          { strokeDashoffset: 100 },
          { strokeDashoffset: 100 - value },
          0,
        )
        .fromTo(
          number,
          { textContent: 0 },
          { textContent: value, snap: { textContent: 1 } },
          0,
        );
      return () => {
        number.textContent = String(value);
      };
    });
    return () => media.revert();
  }, [value]);
  return (
    <div
      ref={ring}
      className="sf-score-ring"
      role="img"
      aria-label={"Score " + value + " out of 100"}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r="51"
          fill="none"
          stroke="var(--line)"
          strokeWidth="5"
        />
        <circle
          cx="60"
          cy="60"
          r="51"
          pathLength="100"
          fill="none"
          stroke="var(--acid)"
          strokeWidth="5"
          strokeDasharray="100 100"
          strokeDashoffset={100 - value}
          transform="rotate(-90 60 60)"
          strokeLinecap="round"
        />
      </svg>
      <div>
        <strong data-final-score={value}>{value}</strong>
        <small>/ 100</small>
      </div>
    </div>
  );
}
function Parsed({ raw }: { raw: string }) {
  const p = useMemo(() => parseResume(raw), [raw]);
  const entries: [string, string][] = [
    ["Contact", [p.name, ...p.emails, ...p.phones].filter(Boolean).join(" · ")],
    ["Links", p.links.join(" · ")],
    [
      "Employment",
      p.positions
        .map((x) => [x.role, x.company].filter(Boolean).join(" at "))
        .join("\n"),
    ],
    ["Date ranges", p.dates.map((d) => d.raw).join(" · ")],
    ["Skills", p.skills.map((s) => s.name).join(", ")],
    ["Education", p.sections.education.map((l) => l.text).join("\n")],
    ["Projects", p.sections.projects.map((l) => l.text).join("\n")],
    ["Certifications", p.sections.certifications.map((l) => l.text).join("\n")],
    [
      "Detected sections",
      sectionNames.filter((k) => p.sections[k].length).join(", "),
    ],
    ["Evidence", p.bullets.length + " achievement bullets"],
  ];
  return (
    <details className="sf-details" open>
      <summary>What we parsed</summary>
      <div className="sf-detailbody">
        <p>
          Review these fields before scoring. Correct the source text above and
          the extracted fields update immediately.
        </p>
        <dl className="sf-parsed">
          {entries.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "No match found"}</dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  );
}
function reportText(result: ResumeScore, role: string) {
  return [
    "SkillForge résumé report · " + role,
    "Overall score: " + result.total + "/100",
    "",
    ...result.groups.map((g) => g.name + ": " + g.points + "/" + g.max),
    "",
    "Priority improvements",
    ...result.fixes.map(
      (f, i) =>
        i + 1 + ". " + f.text + " (up to " + f.gain + " category points)",
    ),
    "",
    "Missing critical: " +
      result.keywords.missingCritical.map((s) => s.name).join(", "),
    "Missing optional: " +
      result.keywords.missingNice.map((s) => s.name).join(", "),
    "",
    "Line-level feedback",
    ...result.issues.map(
      (i) =>
        "Line " + i.line + ": " + i.quote + "\n" + i.label + "\n" + i.rewrite,
    ),
    "",
    "Flags",
    ...result.flags,
    "",
    "Strengths",
    ...result.strengths,
  ].join("\n");
}
type Analysis = {
  score: ResumeScore;
  raw: string;
  role: string;
  jd: string;
  previous?: ResumeScore;
};
function Report({ analysis }: { analysis: Analysis }) {
  const { score: r, previous } = analysis;
  const [chosen, setChosen] = useState<string[]>([]),
    [copied, setCopied] = useState("");
  const [simulation, setSimulation] = useState(analysis.raw);
  const projected = useMemo(
    () =>
      simulation === analysis.raw
        ? r
        : scoreResume(
            simulation,
            roles.find((role) => role.name === analysis.role) || roles[0],
            analysis.jd,
            r.source,
          ),
    [simulation, analysis, r],
  );
  const ref = useRef<HTMLDivElement>(null);
  const total =
    r.total +
    r.fixes
      .filter((f) => chosen.includes(f.category))
      .reduce((s, f) => s + f.gain, 0);
  const summary = reportText(r, analysis.role);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied("Summary copied.");
    } catch {
      downloadText("skillforge-summary.txt", summary);
      setCopied("Summary downloaded.");
    }
  };
  return (
    <section className="sf-pane sf-report" aria-label="Résumé analysis">
      <div ref={ref} data-print-title="SkillForge résumé analysis">
        <div className="sf-reporthead">
          <ScoreRing value={r.total} />
          <div>
            <div className="sf-panemeta">Résumé score</div>
            <h2>{analysis.role}</h2>
            <p>
              {r.wordCount} words · {r.estimatedPages}{" "}
              {r.source.pages ? "extracted" : "estimated"} page
              {r.estimatedPages === 1 ? "" : "s"} · {r.source.type}
            </p>
            {previous && (
              <p className="sf-delta">
                Previous {previous.total} · Change{" "}
                {r.total >= previous.total ? "+" : ""}
                {r.total - previous.total}
              </p>
            )}
          </div>
        </div>
        <h3>Score breakdown</h3>
        <p>Overall score = sum of the seven rounded category scores.</p>
        <div className="sf-rubric">
          {r.groups.map((g, i) => (
            <details key={g.name}>
              <summary>
                <span>{g.name}</span>
                <b>
                  {g.points} / {g.max}
                </b>
                {previous && (
                  <small>
                    {g.points - previous.groups[i].points >= 0 ? "+" : ""}
                    {g.points - previous.groups[i].points}
                  </small>
                )}
              </summary>
              <div className="sf-track">
                <span style={{ width: (100 * g.points) / g.max + "%" }} />
              </div>
              <p>{g.formula}</p>
            </details>
          ))}
        </div>
        <h3>Highest-impact fixes</h3>
        <p>
          Model the upper bound by selecting categories you plan to bring to
          full credit. Each gain is the remaining number of points in that
          category.
        </p>
        <ol className="sf-fixes">
          {r.fixes.map((f) => (
            <li key={f.category}>
              <label>
                <input
                  type="checkbox"
                  checked={chosen.includes(f.category)}
                  onChange={(e) =>
                    setChosen((v) =>
                      e.target.checked
                        ? [...v, f.category]
                        : v.filter((x) => x !== f.category),
                    )
                  }
                />
                <span>{f.text}</span>
                <b>+{f.gain}</b>
              </label>
            </li>
          ))}
        </ol>
        <div className="sf-projection">
          <span>Simulated ceiling</span>
          <b>{total} / 100</b>
        </div>
        <details className="sf-details sf-noprint">
          <summary>Test specific edits</summary>
          <div className="sf-detailbody">
            <Field label="Working copy">
              <textarea
                rows={8}
                value={simulation}
                onChange={(e) => setSimulation(e.target.value)}
              />
            </Field>
            <p aria-live="polite">
              Score with these edits: <b>{projected.total} / 100</b> · Change{" "}
              {projected.total >= r.total ? "+" : ""}
              {projected.total - r.total}
            </p>
            <button onClick={() => setSimulation(analysis.raw)}>
              Reset working copy
            </button>
          </div>
        </details>
        <h3>Keyword coverage</h3>
        <h4>Present</h4>
        {tags(r.keywords.present, "No recognized target keywords.")}
        <h4>Missing critical</h4>
        {tags(
          r.keywords.missingCritical,
          "All required role skills are present.",
        )}
        <h4>Missing nice-to-have</h4>
        {tags(r.keywords.missingNice, "No optional gaps detected.")}
        <h3>Line-level feedback</h3>
        {r.issues.length ? (
          r.issues.map((x, i) => (
            <article className="sf-issue" key={i}>
              <div className="sf-panemeta">Line {x.line}</div>
              <blockquote>{x.quote}</blockquote>
              <p>{x.label}</p>
              <strong>Suggested edit</strong>
              <p>{x.rewrite}</p>
            </article>
          ))
        ) : (
          <p>
            {r.portfolioWords
              ? "No issues found in the detected bullets."
              : "Add experience or project bullets to receive line-level feedback."}
          </p>
        )}
        <h3>Consistency flags</h3>
        {r.flags.length ? (
          <ul>
            {r.flags.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        ) : (
          <p>No consistency flags detected.</p>
        )}
        <h3>Strengths</h3>
        {r.strengths.length ? (
          <ul>
            {r.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        ) : (
          <p>
            Add a reachable email and evidence of project work to establish
            these signals.
          </p>
        )}
      </div>
      <div className="sf-actions">
        <button onClick={() => ref.current && printDocument(ref.current)}>
          <Printer size={16} />
          Print report / PDF
        </button>
        <button onClick={() => void share()}>
          <Copy size={16} />
          Copy summary
        </button>
        <button onClick={() => downloadText("skillforge-report.txt", summary)}>
          <Download size={16} />
          Text
        </button>
      </div>
      <p role="status">{copied}</p>
    </section>
  );
}
export function ResumeAnalyzer() {
  const initial = useApp((s) => s.profile.roleId);
  const [roleId, setRoleId] = useState(getRole(initial).id),
    [raw, setRaw] = useState(""),
    [jd, setJd] = useState(""),
    [source, setSource] = useState<SourceDetails>({ type: "Paste" });
  const [analysis, setAnalysis] = useState<Analysis | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [filename, setFilename] = useState("");
  const [run, setRun] = useState(0);
  const ticket = useRef(0);
  const active = useVault((s) => s.versions.find((d) => d.id === s.selected));
  const role = getRole(roleId);
  const loadText = (text: string, label: string) => {
    ticket.current++;
    setBusy(false);
    setRaw(text);
    setSource({ type: "Paste" });
    setFilename(label);
    setError("");
  };
  async function upload(file: File) {
    const token = ++ticket.current;
    setBusy(true);
    setError("");
    try {
      const result = await readResumeFile(file);
      if (token !== ticket.current) return;
      if (!result.text.trim())
        throw new Error(
          "No selectable text was found. Paste the résumé text or upload a text-based document.",
        );
      setRaw(result.text);
      setSource(result.source);
      setFilename(file.name);
    } catch (e) {
      if (token === ticket.current)
        setError(
          e instanceof Error
            ? e.message
            : "Unable to read this file. Paste the extracted text instead.",
        );
    } finally {
      if (token === ticket.current) setBusy(false);
    }
  }
  const analyze = () => {
    if (!raw.trim()) return;
    setAnalysis({
      raw,
      role: role.name,
      jd,
      score: scoreResume(raw, role, jd, source),
      previous:
        analysis?.role === role.name && analysis.jd === jd
          ? analysis.score
          : undefined,
    });
    setRun((n) => n + 1);
  };
  const dirty =
    analysis &&
    (raw !== analysis.raw || jd !== analysis.jd || role.name !== analysis.role);
  return (
    <Frame title="Résumé" accent="analyzer.">
      <div className="sf-rintro">
        <p>
          See how your résumé reads, which skills the role expects, and where
          your evidence can be sharper.
        </p>
      </div>
      <section className="sf-analysisgrid">
        <div className="sf-pane">
          <div className="sf-panemeta">
            <ScanText size={15} /> Source document
          </div>
          <h2>Bring your résumé</h2>
          <label className="sf-upload">
            <Upload size={22} />
            <span>
              {busy
                ? "Reading on this device…"
                : filename || "Choose a résumé file"}
              <small>PDF, DOCX, or TXT · up to 15 MB</small>
            </span>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload(file);
              }}
            />
          </label>
          <div className="sf-actions">
            <button
              className="sf-subtle"
              onClick={() => loadText(sample, "Example résumé")}
            >
              Try an example
            </button>
            {active && resumeText(active.facts, active.template) && (
              <button
                className="sf-subtle"
                onClick={() =>
                  loadText(
                    resumeText(active.facts, active.template),
                    active.label,
                  )
                }
              >
                Use saved draft
              </button>
            )}
          </div>
          <Field label="Paste or correct the extracted text">
            <textarea
              rows={12}
              value={raw}
              onChange={(e) => {
                ticket.current++;
                setBusy(false);
                setRaw(e.target.value);
              }}
              placeholder="Paste your résumé with its section headings and individual bullets."
            />
          </Field>
          <Field label="Target role">
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              {roleOptions()}
            </select>
          </Field>
          <Field label="Job description (optional)">
            <textarea
              rows={3}
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Add the employer’s requirements for a tailored score."
            />
          </Field>
          {raw.trim() && <Parsed raw={raw} />}
          <div className="sf-actions">
            <button
              className="sf-mainbtn"
              disabled={busy || !raw.trim()}
              onClick={analyze}
            >
              <ScanText size={16} />
              {analysis ? "Re-analyze résumé" : "Analyze résumé"}
            </button>
          </div>
          {error && (
            <p role="alert" className="sf-alert">
              {error}
            </p>
          )}
          {dirty && (
            <p role="status">
              The input changed. Re-analyze to update the report.
            </p>
          )}
        </div>
        {analysis ? (
          <Report key={run} analysis={analysis} />
        ) : (
          <div className="sf-pane sf-emptyreport">
            <div className="sf-panemeta">
              <SlidersHorizontal size={15} /> Scoring rubric
            </div>
            <h2>
              Seven signals.
              <br />
              <em>One clear score.</em>
            </h2>
            <div className="sf-rubricpreview">
              {[
                ["ATS compatibility", 15],
                ["Role & keyword match", 25],
                ["Bullet quality", 20],
                ["Relevant experience", 15],
                ["Structure & completeness", 10],
                ["Length & readability", 8],
                ["Credibility & consistency", 7],
              ].map(([label, weight]) => (
                <div key={label}>
                  <span>{label}</span>
                  <b>{weight}</b>
                </div>
              ))}
            </div>
            <p>
              Review the extracted fields, then analyze your résumé for
              line-level suggestions and a breakdown of every point.
            </p>
          </div>
        )}
      </section>
    </Frame>
  );
}
export function JobMatch() {
  const profile = useApp((s) => s.profile);
  const versions = useVault((s) => s.versions),
    selected = useVault((s) => s.selected);
  const [roleId, setRoleId] = useState(getRole(profile.roleId).id),
    [jd, setJd] = useState(""),
    [chosen, setChosen] = useState(selected),
    [includeProfile, setIncludeProfile] = useState(true),
    [extra, setExtra] = useState("");
  const role = getRole(roleId),
    draft = versions.find((v) => v.id === chosen);
  const evidence = [
    extra,
    includeProfile ? profileSkillText(profile.known) : "",
    draft ? resumeText(draft.facts, draft.template) : "",
  ]
    .filter(Boolean)
    .join("\n");
  const result = useMemo(
    () => jdAnalyzer(jd, evidence, role),
    [jd, evidence, role],
  );
  return (
    <Frame title="Job" accent="match.">
      <div className="sf-rintro">
        <p>
          Compare a job description with your experience and find the first
          skill worth learning.
        </p>
      </div>
      <div className="sf-analysisgrid">
        <section className="sf-pane">
          <div className="sf-panemeta">
            <ListChecks size={15} /> Requirements
          </div>
          <h2>The opportunity</h2>
          <Field label="Target role">
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              {roleOptions()}
            </select>
          </Field>
          <Field label="Job description">
            <textarea
              rows={8}
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste responsibilities and required skills."
            />
          </Field>
          <Field label="Résumé version">
            <select value={chosen} onChange={(e) => setChosen(e.target.value)}>
              <option value="">Use pasted evidence only</option>
              {versions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </Field>
          <label className="sf-check">
            <input
              type="checkbox"
              checked={includeProfile}
              onChange={(e) => setIncludeProfile(e.target.checked)}
            />
            Include my {profile.known.length} profile skills
          </label>
          <Field label="Additional résumé text or skills">
            <textarea
              rows={5}
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
            />
          </Field>
        </section>
        <section className="sf-pane sf-jobresult">
          <div className="sf-panemeta">Skill overlap</div>
          {result.score !== null ? (
            <>
              <div className="sf-reporthead">
                <ScoreRing value={result.score} />
                <div>
                  <h2>Match score</h2>
                  <p>
                    {result.present.length} of {result.requested.length} listed
                    skills found in your evidence.
                  </p>
                </div>
              </div>
              <h3>In your toolkit</h3>
              {tags(
                result.present,
                "No matching skills found in the selected evidence.",
              )}
              <h3>Learn this first</h3>
              {result.missing.length ? (
                <ol className="sf-learnlist">
                  {result.missing.map((s) => (
                    <li key={s.id}>
                      <Link to={"/skills/" + s.id}>{s.name}</Link>
                      <span>{s.hours} h</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p>You cover every recognized skill in this description.</p>
              )}
              <p>
                Match = covered requirement weight ÷ total recognized
                requirement weight. Role weights prioritize gaps, then shorter
                estimated study time breaks ties.
              </p>
            </>
          ) : (
            <>
              <h2>
                {jd.trim()
                  ? "No recognized skills yet."
                  : "Your match starts here."}
              </h2>
              <p>
                {jd.trim()
                  ? "Include the job’s named technologies, methods, or technical skills."
                  : "Paste a job description to see its recognized skills and compare them with your profile."}
              </p>
            </>
          )}
        </section>
      </div>
    </Frame>
  );
}
