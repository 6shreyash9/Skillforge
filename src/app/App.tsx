import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  Activity,
  AudioLines,
  LayoutDashboard,
  Menu,
  Search,
} from "lucide-react";
import gsap from "gsap";
import { useApp } from "../store";
import { RouteMotion, useMotion } from "../hooks/useMotion";
const Home = lazy(() => import("../sections/Home")),
  Overlay = lazy(() => import("../components/Overlay"));
const learning = (n: keyof typeof import("../pages/Learning")) =>
  lazy(() => import("../pages/Learning").then((m) => ({ default: m[n] })));
const resume = (n: keyof typeof import("../pages/Resume")) =>
  lazy(() => import("../pages/Resume").then((m) => ({ default: m[n] })));
const work = (
  n: "Dashboard" | "Interview" | "Projects" | "Insights" | "About",
) => lazy(() => import("../pages/Workbench").then((m) => ({ default: m[n] })));
const pages = [
  ["/", Home],
  ["/careers", learning("Careers")],
  ["/careers/:id", learning("Career")],
  ["/skills", learning("Skills")],
  ["/skills/:id", learning("Skill")],
  ["/courses", learning("Courses")],
  ["/roadmap", learning("Roadmap")],
  ["/onboarding", learning("Onboarding")],
  ["/resume/builder", resume("ResumeBuilder")],
  ["/resume/analyzer", resume("ResumeAnalyzer")],
  ["/job-match", resume("JobMatch")],
  ["/interview-prep", work("Interview")],
  ["/projects", work("Projects")],
  ["/insights", work("Insights")],
  ["/dashboard", work("Dashboard")],
  ["/about", work("About")],
  ["/guides", lazy(() => import("../pages/Guides"))],
] as const;
export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="SkillForge home">
      <svg viewBox="0 0 42 39" fill="currentColor" aria-hidden="true">
        <path d="M0 25 17 2h10L10 25zm11 12 17-24h11L22 37z" />
      </svg>
      SkillForge
    </Link>
  );
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="wrap shellPage">
        <h1>The workspace couldn’t open.</h1>
        <p>Reload this page to retry. Your browser keeps your saved work.</p>
        <button onClick={() => location.reload()}>Reload workspace</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function Boot() {
  const ref = useRef<HTMLDivElement>(null),
    number = useRef<HTMLElement>(null),
    [done, set] = useState(
      () =>
        sessionStorage.getItem("sf-intro") === "1" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  useEffect(() => {
    if (done) return;
    sessionStorage.setItem("sf-intro", "1");
    const count = { value: 0 },
      ctx = gsap.context(() => {
        gsap
          .timeline({ onComplete: () => set(true) })
          .from(".bootInner b", { y: 6, opacity: 0.2, duration: 0.25 }, 0)
          .from(".bootLine", { scaleX: 0, duration: 0.38, ease: "power2.inOut" }, 0)
          .fromTo(
            "svg",
            { clipPath: "inset(100% 0 0)" },
            { clipPath: "inset(0% 0 0)", duration: 0.23 },
            0,
          )
          .to(
            count,
            {
              value: 100,
              duration: 0.38,
              onUpdate: () => {
                if (number.current)
                  number.current.textContent = String(
                    Math.round(count.value),
                  ).padStart(3, "0");
              },
            },
            0,
          )
          .to(ref.current, {
            clipPath:
              "polygon(0 0, 50% 0, 50% 100%, 50% 100%, 50% 0, 100% 0, 100% 0, 50% 0, 50% 0, 0 0)",
            opacity: 0,
            duration: 0.18,
          });
      }, ref);
    return () => ctx.revert();
  }, [done]);
  return done ? null : (
    <div ref={ref} className="boot" aria-hidden="true">
      <div className="bootInner">
        <Activity />
        <b>SkillForge</b>
        <span ref={number}>000</span>
        <i className="bootLine" />
      </div>
    </div>
  );
}
function Missing() {
  return (
    <div className="wrap shellPage">
      <div className="eyebrow">404 / UNMAPPED</div>
      <h1 style={{ fontSize: "clamp(4rem,9vw,9rem)" }}>
        Off the <em>map.</em>
      </h1>
      <p>This address doesn’t point to a page in the atlas.</p>
      <div className="actions">
        <Link className="btn primary" to="/careers">
          Explore careers
        </Link>
      </div>
    </div>
  );
}
function Shell() {
  const loc = useLocation(),
    [mode, setMode] = useState<"search" | "mentor" | "nav" | null>(null),
    s = useApp(),
    hi = s.lang === "hi";
  useMotion();
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
    document.documentElement.lang = "en";
  }, [s.theme]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMode((m) => (m === "search" ? null : "search"));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    setMode(null);
    const path = loc.pathname
      .slice(1)
      .replaceAll("/", " · ")
      .replaceAll("-", " ");
    document.title = path
      ? path.charAt(0).toUpperCase() + path.slice(1) + " — SkillForge"
      : "SkillForge — Career intelligence";
  }, [loc.pathname]);
  return (
    <>
      <a href="#content" className="skip">
        Skip to content
      </a>
      <header className="siteHead">
        <div className="topbar">
          <Brand />
          <nav aria-label="Main navigation">
            {[
              ["/careers", hi ? "करियर एटलस" : "Career atlas"],
              ["/skills", hi ? "कौशल लाइब्रेरी" : "Skill library"],
              ["/resume/builder", hi ? "रिज़्यूमे स्टूडियो" : "Résumé studio"],
              ["/insights", hi ? "बाज़ार संकेत" : "Insights"],
            ].map(([to, label]) => (
              <NavLink to={to} key={to}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="navControls">
            <button
              className="navSearch"
              aria-label="Search workspace (⌘ K or Ctrl K)"
              onClick={() => setMode("search")}
            >
              <Search size={16} />
              <kbd>⌘ K</kbd>
            </button>
            <Link className="btn primary navCta" to="/dashboard">
              <LayoutDashboard size={14} />
              {hi ? "मेरा डैशबोर्ड" : "My dashboard"}
            </Link>
            <button
              className="iconBtn mobileMenu"
              aria-label="Open navigation"
              onClick={() => setMode("nav")}
            >
              <Menu size={17} />
            </button>
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        <Boundary key={loc.pathname}>
          <Suspense
            fallback={<div className="loading">Opening workspace…</div>}
          >
            <Routes>
              {pages.map(([p, P]) => (
                <Route key={p} path={p} element={<P />} />
              ))}
              <Route path="*" element={<Missing />} />
            </Routes>
            <RouteMotion path={loc.pathname} />
          </Suspense>
        </Boundary>
      </main>
      <footer className="foot">
        <div className="footInner">
          <Brand />
          <Link to="/about">About</Link>
          <Link to="/courses">Courses</Link>
          <Link to="/projects">Projects</Link>
          <Link to="/interview-prep">Interview prep</Link>
          <Link to="/guides">Field guides</Link>
          <button onClick={s.toggleLang}>{hi ? "English" : "हिंदी"}</button>
          <button onClick={s.toggleTheme}>
            {s.theme === "dark" ? "Light theme" : "Dark theme"}
          </button>
        </div>
      </footer>
      <button className="mentorFab" onClick={() => setMode("mentor")}>
        <AudioLines size={17} />
        {hi ? "मेंटर से पूछें" : "Ask mentor"}
      </button>
      {mode && (
        <Suspense fallback={null}>
          <Overlay key={mode} mode={mode} close={() => setMode(null)} />
        </Suspense>
      )}
      <div className="cursorRing" />
      <div className="cursorDot" />
      <div className="wipe" />
      <Boot />
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Boundary>
        <Shell />
      </Boundary>
    </BrowserRouter>
  );
}
