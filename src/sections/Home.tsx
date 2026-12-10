import { useRef, useState, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Route,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  FileScan,
  AudioLines,
  Map as MapIcon,
  Network,
  Activity,
  Command,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Graph, Glyph } from "../components/Graph";
import { roles, skills } from "../data";
const atlas = [
  ["Software", "Software engineering", "#cbe7a0"],
  ["AI/ML", "Artificial intelligence", "#74d9d4"],
  ["Data", "Data & analytics", "#baacf2"],
  ["Security", "Cybersecurity", "#ff9474"],
  ["Cloud", "Cloud & DevOps", "#98cdee"],
  ["Other CS", "Advanced computing", "#e9cb84"],
];
const steps = [
  [
    "Choose a destination",
    "Pick a role and tell the engine what you already know. Your experience, preferred learning style, and available hours shape the plan.",
  ],
  [
    "Map the gaps",
    "See the skills your target role needs and where your existing knowledge fits. Prerequisites decide what comes first.",
  ],
  [
    "Build the evidence",
    "Work through a course, test your understanding, and turn a skill into a portfolio project.",
  ],
  [
    "Prepare for the role",
    "Match your résumé to a job description and practice explaining your decisions in a timed interview.",
  ],
];
const faq = [
  [
    "How does the mentor build my plan?",
    "It compares your skills with a weighted role taxonomy, follows skill prerequisites, and schedules practice around your weekly hours. You can update your profile at any time.",
  ],
  [
    "Where does my résumé go?",
    "Your browser reads the file locally. Extracted text and saved résumé versions stay on this device. Export a JSON backup from your dashboard to move your data.",
  ],
  [
    "Can I use SkillForge offline?",
    "After the production app finishes its initial download, the atlas, learning tools, and résumé studio work offline. Opening an external course requires an internet connection.",
  ],
  [
    "Is this suitable for a career switch?",
    "Yes. Choose the career-switch track during onboarding. Add transferable skills and a realistic weekly study budget to build your starting roadmap.",
  ],
];
export default function Home() {
  const rail = useRef<HTMLDivElement>(null),
    how = useRef<HTMLElement>(null),
    [step, setStep] = useState(0),
    [open, setOpen] = useState(-1);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const glyphs = rail.current?.querySelectorAll<SVGSVGElement>(".glyph");
      if (!glyphs?.length) return;
      // Observe the actual clipped rail so later cards draw when they slide into view.
      const drawings = new Map<SVGSVGElement, gsap.core.Tween>();
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            drawings.get(entry.target as SVGSVGElement)?.play();
            observer.unobserve(entry.target);
          }
        },
        { threshold: 0.28 },
      );
      glyphs.forEach((glyph) => {
        drawings.set(
          glyph,
          gsap.fromTo(
            glyph,
            {
              attr: { "stroke-dasharray": "1 1", "stroke-dashoffset": 0.96 },
            },
            {
              attr: { "stroke-dashoffset": 0 },
              duration: 0.92,
              ease: "power2.inOut",
              paused: true,
            },
          ),
        );
        observer.observe(glyph);
      });
      return () => observer.disconnect();
    });
    mm.add(
      "(min-width: 1000px) and (prefers-reduced-motion: no-preference)",
      () => {
        const el = how.current;
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 80px",
          end: "+=720",
          pin: true,
          onUpdate: (s) => setStep(Math.min(3, Math.floor(s.progress * 4))),
        });
        const strip = rail.current;
        if (strip)
          gsap.to(strip, {
            scrollLeft: () => strip.scrollWidth - strip.clientWidth,
            ease: "none",
            scrollTrigger: {
              trigger: strip.closest("section")!,
              start: "top 18%",
              end: "+=420",
              scrub: 0.5,
              pin: true,
              invalidateOnRefresh: true,
            },
          });
      },
    );
    return () => mm.revert();
  }, []);
  return (
    <>
      <div className="wrap hero">
        <div className="heroText">
          <div className="eyebrow heroLabel">
            <span className="signal" />
            CAREER INTELLIGENCE PLATFORM
          </div>
          <h1>
            Engineer your
            <br />
            <em>next chapter.</em>
          </h1>
          <p>
            A personal skill mentor for the tech world. Find your path, close
            the gaps, and build the skills your next role demands.
          </p>
          <div className="actions">
            <Link className="btn primary" to="/onboarding">
              <Route size={17} />
              Build my roadmap
            </Link>
            <Link className="btn quiet" to="/careers">
              Explore careers <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="privacy">
            <LockKeyhole size={12} /> On-device engine <b>·</b> No account
            needed
          </div>
        </div>
        <Graph />
      </div>
      <div className="ticker" aria-label="Featured career paths">
        <div className="tickerRail">
          {Array.from({ length: 4 }, (_, i) => (
            <div aria-hidden={i > 0} key={i}>
              {[
                "Machine Learning Engineer",
                "Frontend Engineer",
                "Cloud Architect",
                "Data Scientist",
                "Security Analyst",
                "Platform Engineer",
              ].map((n) => (
                <span key={n}>
                  <b>✳</b>
                  {n}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <section className="wrap atlas">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">
              <i />
              01 / CAREER ATLAS
            </div>
            <h2>
              Explore the <em>domains.</em>
            </h2>
          </div>
          <Link className="textlink" to="/careers">
            View all careers <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="cardsRail" ref={rail}>
          {atlas.map(([id, title, color], i) => (
            <Link
              to={"/careers?domain=" + encodeURIComponent(id)}
              key={id}
              className="domainCard"
              style={{ "--tone": color } as React.CSSProperties}
            >
              <div className="cardMeta">
                DOMAIN / 0{i + 1}
                <ArrowUpRight size={16} />
              </div>
              <Glyph kind={i} />
              <h3>{title}</h3>
              <p>{roles.filter((r) => r.domain === id).length} career paths</p>
            </Link>
          ))}
        </div>
        <div className="railFoot">
          <span className="mono">
            {roles.length} ROLES <b>/</b> {skills.length} SKILLS
          </span>
          <div>
            {[-1, 1].map((v) => (
              <button
                className="iconBtn"
                key={v}
                aria-label={v < 0 ? "Previous domains" : "Next domains"}
                onClick={() =>
                  rail.current?.scrollBy({
                    left: v * (rail.current.clientWidth * 0.7),
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  })
                }
              >
                {v < 0 ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="processBand" ref={how}>
        <div className="wrap process">
          <div>
            <div className="eyebrow">
              <i />
              02 / THE METHOD
            </div>
            <h2>
              A path with
              <br />
              <em>purpose.</em>
            </h2>
            <span className="stepNumeral">
              <span className="stepDigit" key={step}>
                0{step + 1}
              </span>
              <small> / 04</small>
            </span>
            <div className="methodTrack" aria-hidden="true">
              <i
                style={{ transform: `scaleX(${(step + 1) / steps.length})` }}
              />
            </div>
          </div>
          <div className="stepList">
            {steps.map(([s, d], i) => (
              <div className={step === i ? "active" : ""} key={s}>
                <button onClick={() => setStep(i)} aria-expanded={step === i}>
                  <small>0{i + 1}</small>
                  {s}
                  {step === i ? <Minus /> : <Plus />}
                </button>
                {step === i && <p>{d}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap section">
        <div className="eyebrow">
          <i />
          03 / WORKBENCH
        </div>
        <h2>
          Your career <em>toolkit.</em>
        </h2>
        <div className="bento">
          <Link to="/resume/analyzer" className="toolCard resumeDemo">
            <div className="demoRing">
              <b>76</b>
              <small>/ 100</small>
            </div>
            <span className="mono">SAMPLE SCORE</span>
            <h3>Résumé intelligence</h3>
            <p>
              Inspect the evidence behind every point, down to the individual
              bullet.
            </p>
            <FileScan />
          </Link>
          {[
            [
              MapIcon,
              "Personal roadmap",
              "A phased plan built around your time and target role.",
              "/roadmap",
            ],
            [
              AudioLines,
              "Interview room",
              "Practice role-specific questions and track weak topics.",
              "/interview-prep",
            ],
            [
              Network,
              "Project studio",
              "Build a portfolio piece with a defined scope and milestones.",
              "/projects",
            ],
            [
              Activity,
              "Job match",
              "Measure the gap between your skills and a real opening.",
              "/job-match",
            ],
          ].map(([Icon, title, copy, url]) => {
            const I = Icon as typeof MapIcon;
            return (
              <Link className="toolCard" key={String(url)} to={String(url)}>
                <I />
                <h3>{String(title)}</h3>
                <p>{String(copy)}</p>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="wrap market section">
        <div>
          <div className="eyebrow">
            <i />
            04 / MARKET SIGNALS
          </div>
          <h2>
            Read the <em>market.</em>
          </h2>
          <p>Explore the editorial demand snapshot across the career atlas.</p>
          <Link className="textlink" to="/insights">
            Open market insights <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="chartBox">
          <span className="mono">ROLE DEMAND INDEX / 100</span>
          {[...roles]
            .sort((a, b) => b.demand - a.demand)
            .slice(0, 4)
            .map((r) => (
              <div className="barRow" key={r.id}>
                <label>
                  {r.name}
                  <b>{r.demand}</b>
                </label>
                <div>
                  <i style={{ width: r.demand + "%" }} />
                </div>
              </div>
            ))}
        </div>
      </section>
      <section className="wrap section faq">
        <div className="eyebrow">
          <i />
          05 / FIELD NOTES
        </div>
        <h2>
          Common <em>questions.</em>
        </h2>
        {faq.map(([q, a], i) => (
          <div className="faqItem" key={q}>
            <button
              aria-expanded={open === i}
              onClick={() => setOpen(open === i ? -1 : i)}
            >
              {q}
              {open === i ? <Minus size={19} /> : <Plus size={19} />}
            </button>
            {open === i && <p>{a}</p>}
          </div>
        ))}
      </section>
      <section className="wrap endCta">
        <Command size={28} />
        <h2>
          Find your <em>next move.</em>
        </h2>
        <Link className="btn primary" to="/onboarding">
          Build my roadmap
        </Link>
      </section>
    </>
  );
}
