import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  X,
  CornerDownLeft,
  AudioLines,
  Send,
  Command,
} from "lucide-react";
import Fuse from "fuse.js";
import { roles, skills } from "../data";
import { links } from "../app/links";
import { mentorReply } from "../engine/mentor";
import { useApp } from "../store";
const entries = [
  ...links.map(([name, url]) => ({ name, url, group: "WORKSPACE" })),
  ...roles.map((r) => ({
    name: r.name,
    url: "/careers/" + r.id,
    group: "CAREER",
  })),
  ...skills.map((s) => ({
    name: s.name,
    url: "/skills/" + s.id,
    group: "SKILL",
  })),
];
const index = new Fuse(entries, { keys: ["name"], threshold: 0.35 });
export default function Overlay({
  mode,
  close,
}: {
  mode: "search" | "mentor" | "nav";
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    nav = useNavigate(),
    [q, setQ] = useState(""),
    [selected, setSelected] = useState(0),
    [dialog, setDialog] = useState<
      { q: string; a: string; url?: string; label?: string }[]
    >([]),
    [visible, setVisible] = useState(0);
  const profile = useApp((s) => s.profile),
    end = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.showModal();
    const media = gsap.matchMedia(el);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(el, {
        y: mode === "mentor" ? 20 : -9,
        scale: 0.985,
        opacity: 0.5,
        duration: 0.27,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    });
    return () => {
      media.revert();
      el.close();
    };
  }, [mode]);
  useEffect(() => {
    if (!dialog.length) return;
    const length = dialog[dialog.length - 1].a.length;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(length);
      return;
    }
    let count = 0;
    const id = setInterval(() => {
      count += 10;
      setVisible(Math.min(count, length));
      if (count >= length) clearInterval(id);
    }, 18);
    return () => clearInterval(id);
  }, [dialog]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [visible]);
  const list = (q ? index.search(q).map((r) => r.item) : entries).slice(
    0,
    mode === "nav" ? links.length : 9,
  );
  function go(url: string) {
    close();
    nav(url);
  }
  function ask(value: string) {
    if (!value.trim()) return;
    const answer = mentorReply(value.trim(), profile);
    setDialog((d) => [...d, { q: value, ...answer }]);
    setQ("");
    setVisible(0);
  }
  return (
    <dialog
      data-lenis-prevent
      ref={ref}
      className={"overlay " + mode}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
      aria-labelledby="overlayTitle"
    >
      <div className="overlayHead">
        <span>
          {mode === "mentor" ? (
            <AudioLines />
          ) : mode === "search" ? (
            <Command />
          ) : (
            <Search />
          )}
          <strong id="overlayTitle">
            {mode === "mentor"
              ? "SkillForge Mentor"
              : mode === "search"
                ? "Command palette"
                : "Workspace"}
          </strong>
        </span>
        <button className="iconBtn" onClick={close} aria-label="Close panel">
          <X size={18} />
        </button>
      </div>
      {mode === "mentor" ? (
        <>
          <p className="engineLabel">
            SkillForge Engine (rule-based, runs on your device)
          </p>
          <div className="chatLog">
            {!dialog.length && (
              <>
                <h3>What are you working toward?</h3>
                <p>Ask about a career, your next skill, or a résumé bullet.</p>
                <div className="chips">
                  {[
                    "What comes after Python for ML?",
                    "Compare Data Scientist vs ML Engineer",
                    "Roadmap for backend in 6 months",
                  ].map((s) => (
                    <button onClick={() => ask(s)} key={s}>
                      {s}
                    </button>
                  ))}
                </div>
              </>
            )}
            {dialog.map((m, i) => (
              <div key={i}>
                <p className="userMsg">{m.q}</p>
                <p>{i === dialog.length - 1 ? m.a.slice(0, visible) : m.a}</p>
                {m.url && (
                  <Link className="textlink" to={m.url} onClick={close}>
                    {m.label}
                  </Link>
                )}
              </div>
            ))}
            <div ref={end} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(q);
            }}
          >
            <input
              aria-label="Message the mentor"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ask your mentor…"
            />
            <button aria-label="Send message" disabled={!q.trim()}>
              <Send size={17} />
            </button>
          </form>
        </>
      ) : (
        <>
          {mode === "search" && (
            <div className="cmdInput">
              <Search size={18} />
              <input
                autoFocus
                placeholder="Search pages, careers, or skills…"
                aria-label="Search workspace"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSelected(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelected(
                      (s) =>
                        (s + (e.key === "ArrowDown" ? 1 : -1) + list.length) %
                        Math.max(1, list.length),
                    );
                  }
                  if (e.key === "Enter" && list[selected])
                    go(list[selected].url);
                }}
              />
            </div>
          )}
          <div className="cmdList">
            {list.map((r, i) => (
              <button
                className={mode === "search" && i === selected ? "chosen" : ""}
                onClick={() => go(r.url)}
                key={r.url}
              >
                <span>{r.name}</span>
                <small>{r.group}</small>
              </button>
            ))}
            {!list.length && <p>No matches. Try a role such as “frontend”.</p>}
          </div>
          {mode === "search" && (
            <div className="cmdFoot">
              ↑ ↓ Navigate{" "}
              <span>
                <CornerDownLeft size={12} /> Open
              </span>{" "}
              Esc Close
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
