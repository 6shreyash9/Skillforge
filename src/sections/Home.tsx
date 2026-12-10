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
// Three equal-length spans keep the route's drawing position aligned with each milestone.
const methodRoute = "M8 42 c32 0 32 -10 64 -10 c32 0 32 -10 64 -10 c32 0 32 -10 64 -10";
export default function Home() {
  const rail = useRef<HTMLDivElement>(null),
    how = useRef<HTMLElement>(null),
    [step, setStep] = useState(0),
    [open, setOpen] = useState(-1);
  const previousStep = useRef(0);
  useLayoutEffect(() => {
    const previous = previousStep.current;
    previousStep.current = step;
    const media = gsap.matchMedia(how);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const timeline = gsap.timeline({defaults: {ease: "power3.out"}});
      timeline.fromTo(".methodInk", { attr: { "stroke-dashoffset": 3 - previous } },
        { attr: { "stroke-dashoffset": 3 - step }, duration: 0.55 }, 0)
        .from(".stepDigit", {yPercent: step < previous ? -90 : 90, duration: 0.4, clearProps: "transform"}, 0)
        .from(".stepList .active p", {y: 8, opacity: 0.35, duration: 0.38, clearProps: "transform,opacity"}, 0.08)
        .fromTo(".methodHalo", {attr: {r: 4}, opacity: 0.8},
          {attr: {r: 9}, opacity: 0, duration: 0.5}, 0.32);
    });
    return () => media.revert();
  }, [step]);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ring = document.querySelector<HTMLElement>(".resumeDemo .demoRing")!;
      const score = ring.querySelector("b")!;
      const target = Number(score.textContent);
      const gauge = gsap.timeline({
        scrollTrigger: { trigger: ring, start: "top 94%", end: "top 62%", scrub: 0.25 },
      });
      gauge.fromTo(ring, { "--percent": "0%" }, { "--percent": target + "%", ease: "none" }, 0)
        .fromTo(score, { textContent: 0 }, { textContent: target, snap: { textContent: 1 }, ease: "none" }, 0)
        .from(".gaugeTicks", {rotation: -36, transformOrigin: "50% 50%", ease: "power1.out"}, 0);

      document.querySelectorAll(".bento .toolCard:not(.resumeDemo)").forEach((card) => {
        gsap.timeline({scrollTrigger: {trigger: card, start: "top 92%", once: true}})
          .from(card.querySelector("svg"), {y: 7, scale: 0.78, opacity: 0.35, duration: 0.38, ease: "power2.out", clearProps: "transform,opacity"})
          .from(card.querySelectorAll("h3,p"), {y: 9, opacity: 0.55, duration: 0.42, stagger: 0.06, clearProps: "transform,opacity"}, 0.10);
      });

      const chart = document.querySelector(".market .chartBox")!;
      gsap.from(chart.querySelectorAll(".barRow i"), {
        scaleX: 0, stagger: 0.17, ease: "power1.inOut",
        scrollTrigger: {trigger: chart, start: "top 90%", end: "center 58%", scrub: 0.25},
      });

      const cta = document.querySelector(".endCta")!;
      gsap.timeline({scrollTrigger: {trigger: cta, start: "clamp(top 96%)", end: "clamp(center 66%)", scrub: 0.3}})
        .fromTo(cta.querySelectorAll(".ctaTrace path"), {attr: {"stroke-dashoffset": 1}},
          {attr: {"stroke-dashoffset": 0}, stagger: 0.08, ease: "none"})
        .from(cta.querySelector(".ctaTrace circle"), {opacity: 0, duration: 0.15});

      const glyphs = rail.current?.querySelectorAll<SVGSVGElement>(".glyph");
      if (!glyphs?.length) return;
      // Observe the actual clipped rail so later cards draw when they slide into view.
      const drawings = new Map<SVGSVGElement, gsap.core.Timeline>();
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
      glyphs.forEach((glyph, index) => {
        const card = glyph.closest(".domainCard")!;
        const drawing = gsap.timeline({paused: true, delay: (index % 4) * 0.06});
        drawing.fromTo(glyph,
          {scale: 0.78, y: 10, rotation: -6, attr: {"stroke-dasharray": "1 1", "stroke-dashoffset": 0.96}},
          {scale: 1, y: 0, rotation: 0, attr: {"stroke-dashoffset": 0}, duration: 0.86, ease: "power2.inOut", clearProps: "transform"}, 0)
          .from(card.querySelectorAll("h3, p"), {y: 8, opacity: 0.6, stagger: 0.05, duration: 0.36, ease: "power3.out", clearProps: "transform,opacity"}, 0.22);
        drawings.set(glyph, drawing);
        observer.observe(glyph);
      });
      return () => observer.disconnect();
    });
    mm.add(
      "(min-width: 1000px) and (prefers-reduced-motion: no-preference)",
      () => {
        const el = how.current;
        if (!el) return;
        // Measure pins in document order so the method includes the gallery's scroll distance.
        const strip = rail.current;
        if (strip)
          gsap.fromTo(strip, { scrollLeft: 0 }, {
            scrollLeft: () => strip.scrollWidth - strip.clientWidth,
            ease: "none",
            scrollTrigger: {
              trigger: strip.closest("section")!,
              start: "top 18%",
              end: "+=420",
              scrub: 0.5,
              pin: true,
              refreshPriority: 2,
              invalidateOnRefresh: true,
            },
          });
        ScrollTrigger.create({
          trigger: el,
          start: "top 80px",
          end: "+=720",
          pin: true,
          refreshPriority: 1,
          onUpdate: (s) => setStep(Math.min(3, Math.floor(s.progress * 4))),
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
              <span className="stepWindow"><span className="stepDigit" key={step}>
                0{step + 1}
              </span></span>
              <small> / 04</small>
            </span>
            <svg className="methodMap" viewBox="0 0 210 54" aria-hidden="true" fill="none">
              <path d={methodRoute} stroke="var(--muted)" strokeOpacity=".45" strokeDasharray="2 4" />
              <path className="methodInk" d={methodRoute} pathLength="3" stroke="var(--acid)" strokeWidth="2" strokeDasharray="3 3" strokeDashoffset={3 - step}/>
              {steps.map(([title], i) => <circle key={title} cx={8 + 64 * i} cy={42 - 10 * i} r={i === step ? 4 : 2.5} stroke={i <= step ? "var(--acid)" : "var(--muted)"} fill={i <= step ? "var(--acid)" : "var(--ink-2)"} />)}
              <circle className="methodHalo" cx={8 + 64 * step} cy={42 - 10 * step} r="4" stroke="var(--acid)" opacity="0" />
            </svg>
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
            <div className="demoRing" role="img" aria-label="Sample résumé score: 76 out of 100">
              <svg className="gaugeTicks" viewBox="0 0 120 120" aria-hidden="true">
                {Array.from({length: 40}, (_, i) => <line key={i} x1="60" x2="60" y1="2" y2={i % 5 === 0 ? "8" : "5"} transform={`rotate(${9 * i} 60 60)`}/>)}
              </svg>
              <b aria-hidden="true">76</b>
              <small aria-hidden="true">/ 100</small>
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
        <svg className="ctaTrace" viewBox="0 0 320 112" aria-hidden="true" fill="none">
          {[12,32,52,72,92].map((y,i) => <path key={y} pathLength="1" strokeDasharray="1 1" d={`M0 ${y} H${75 + 13*i} L${115 + 13*i} 56 H294`}/>)}
          <circle cx="294" cy="56" r="3" fill="var(--acid)"/>
        </svg>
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
