import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { workspaceReveals } from "./workspaceReveals";
import "lenis/dist/lenis.css";
gsap.registerPlugin(ScrollTrigger, SplitText);
let scroll: Lenis | undefined;
export function useMotion() {
  useEffect(() => {
    const m = gsap.matchMedia();
    m.add("(prefers-reduced-motion: no-preference)", () => {
      const l = new Lenis({
        duration: 0.85,
        anchors: true,
        prevent: (el) =>
          !!el.closest("dialog,textarea,select,[data-lenis-prevent]"),
      });
      scroll = l;
      l.on("scroll", ScrollTrigger.update);
      const ticker = (t: number) => l.raf(t * 1000);
      gsap.ticker.add(ticker);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(ticker);
        l.destroy();
        scroll = undefined;
      };
    });
    m.add(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        const ring = document.querySelector<HTMLElement>(".cursorRing"),
          dot = document.querySelector<HTMLElement>(".cursorDot");
        if (!ring || !dot) return;
        const x = gsap.quickTo(ring, "x", { duration: 0.2 }),
          y = gsap.quickTo(ring, "y", { duration: 0.2 });
        let last: HTMLElement | null = null;
        function onMove(e: PointerEvent) {
          if (!dot || !ring) return;
          ring.style.display = dot.style.display = "block";
          gsap.set(dot, { x: e.clientX - 2, y: e.clientY - 2 });
          x(e.clientX - 12);
          y(e.clientY - 12);
          const el = (e.target as HTMLElement).closest<HTMLElement>(
            "a,button,input,textarea,select",
          );
          if (last !== el) {
            if (last)
              gsap.to(last, {
                x: 0,
                y: 0,
                rotationX: 0,
                rotationY: 0,
                duration: 0.2,
                overwrite: "auto",
              });
            gsap.to(ring, { scale: el ? 1.35 : 1, duration: 0.18 });
            last = el;
          }
          if (el?.matches(".hero .primary,.domainCard")) {
            const r = el.getBoundingClientRect(),
              dx = (e.clientX - r.left) / r.width - 0.5,
              dy = (e.clientY - r.top) / r.height - 0.5;
            if (el.matches(".domainCard")) {
              el.style.setProperty("--mx", (dx + 0.5) * 100 + "%");
              el.style.setProperty("--my", (dy + 0.5) * 100 + "%");
              gsap.to(el, {
                rotationX: -2 * dy,
                rotationY: 3 * dx,
                transformPerspective: 700,
                duration: 0.2,
                overwrite: "auto",
              });
            } else
              gsap.to(el, {
                x: dx * 5,
                y: dy * 4,
                duration: 0.2,
                overwrite: "auto",
              });
          }
        }
        function leave() {
          if (ring && dot) ring.style.display = dot.style.display = "none";
        }
        window.addEventListener("pointermove", onMove);
        document.documentElement.addEventListener("pointerleave", leave);
        return () => {
          window.removeEventListener("pointermove", onMove);
          document.documentElement.removeEventListener("pointerleave", leave);
          leave();
        };
      },
    );
    return () => m.revert();
  }, []);
}
export function RouteMotion({ path }: { path: string }) {
  useLayoutEffect(() => {
    scroll?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
    const mm = gsap.matchMedia(),
      main = document.querySelector("main");
    if (!main) return;
    if (path !== "/") {
      mm.add("(prefers-reduced-motion: no-preference)", () => workspaceReveals(main));
    }
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const hero = main.querySelector(".hero");
        const intro = gsap.timeline({
          delay: hero && document.querySelector(".boot") ? 0.4 : 0,
          defaults: { ease: "power3.out" },
        });
        if (hero) {
          intro.from(".heroLabel", { x: -12, opacity: 0.25, duration: 0.35, clearProps: "transform,opacity" }, 0);
        }
        const heading = main.querySelector("h1");
        if (heading) {
          const split = SplitText.create(heading, {
            type: "words",
            wordsClass: "sf-word",
            mask: "words",
            aria: "auto",
          });
          intro.from(split.words, {
            yPercent: 105,
            stagger: 0.045,
            duration: 0.58,
            ease: "power3.out",
          }, hero ? 0.09 : 0);
        }
        const graph = main.querySelector(".graph");
        if (graph)
          intro.from(graph, {
            clipPath: "inset(0 0 0 13%)",
            opacity: 0.3,
            duration: 0.65,
          }, 0.24);
        if (hero) {
          intro.from(".heroText > p, .heroText .actions, .heroText .privacy", {
            y: 10, opacity: 0.3, stagger: 0.08, duration: 0.38, clearProps: "transform,opacity",
          }, 0.32);
          gsap.to(heading, {
            y: -10, scale: 0.965, transformOrigin: "left center", ease: "none",
            scrollTrigger: { trigger: hero, start: 0, end: "center top", scrub: 0.2 },
          });
          const atlasTitle = main.querySelector(".atlas h2");
          if (atlasTitle) {
            gsap.timeline({
              defaults: {ease: "power2.out"},
              scrollTrigger: { trigger: atlasTitle, start: "clamp(top 98%)", end: "clamp(top 64%)", scrub: 0.22 },
            })
              .fromTo(".atlas .eyebrow i", {scaleX: 0.2, transformOrigin: "left"}, {scaleX: 1, duration: 0.4})
              .fromTo(atlasTitle.querySelector("em"), {x: 12, opacity: 0.58}, {x: 0, opacity: 1, duration: 0.65}, 0.08);
          }
        }
        const heatmap = main.querySelector(".heatmap");
        if (heatmap)
          gsap.from(heatmap.children, {
            opacity: 0.35,
            scale: 0.55,
            duration: 0.32,
            ease: "power2.out",
            stagger: { grid: [4, 14], from: "start", amount: 0.4 },
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: heatmap, start: "top 94%", once: true },
          });
        const radar = main.querySelector(".radar");
        if (radar) {
          gsap
            .timeline({
              scrollTrigger: { trigger: radar, start: "top 94%", once: true },
            })
            .fromTo(
              radar.querySelectorAll("polygon[fill='none']"),
              { attr: { "stroke-dasharray": "1 1", "stroke-dashoffset": 1 } },
              {
                attr: { "stroke-dashoffset": 0 },
                stagger: 0.09,
                duration: 0.6,
                ease: "power2.inOut",
              },
            )
            .from(
              radar.querySelector("polygon:last-of-type"),
              {
                scale: 0.1,
                svgOrigin: "150 90",
                opacity: 0.4,
                duration: 0.45,
                ease: "power2.out",
              },
              0.2,
            );
        }
        if (hero) main.querySelectorAll("section").forEach((section, i) => {
          // ScrollTrigger owns the outer transform of pinned sections, including after release.
          const content = section.querySelector(":scope > .sectionHead, :scope > .process") ?? section;
          gsap.fromTo(
            content,
            { opacity: 0.8, y: i % 2 ? 12 : 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.5,
              scrollTrigger: { trigger: section, start: "top 96%", once: true },
              clearProps: "transform,opacity",
            },
          );
        });
        main.querySelectorAll(".barRow i").forEach((el) => {
          if (el.closest(".market")) return;
          gsap.from(el, {
            scaleX: 0.1,
            duration: 0.7,
            scrollTrigger: { trigger: el, start: "top 96%" },
          });
        });
        const quote = main.querySelector(".market h2 em");
        if (quote)
          gsap.to(quote, {
            color: "var(--text)",
            scrollTrigger: {
              trigger: quote,
              start: "top 95%",
              end: "center 55%",
              scrub: true,
            },
          });
        const marquee = main.querySelector<HTMLElement>(".tickerRail");
        if (marquee)
          ScrollTrigger.create({
            onUpdate: (t) => {
              for (const a of marquee.getAnimations())
                a.updatePlaybackRate(
                  1 + Math.min(4, Math.abs(t.getVelocity()) / 1200),
                );
            },
            onScrubComplete: () =>
              marquee.getAnimations().forEach((a) => a.updatePlaybackRate(1)),
          });
      }, main);
      gsap.fromTo(
        ".wipe",
        { scaleX: 1 },
        { scaleX: 0, duration: 0.28, ease: "power3.out" },
      );
      return () => ctx.revert();
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      gsap.fromTo(main, { opacity: 0.92 }, { opacity: 1, duration: 0.1 });
    });
    let mounted = true;
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (document.fonts.status === "loading") {
        void document.fonts.ready.then(() => {
          if (mounted) ScrollTrigger.refresh();
        });
      }
    });
    const ro = new ResizeObserver(() => ScrollTrigger.refresh(true));
    ro.observe(main);
    return () => {
      mounted = false;
      cancelAnimationFrame(id);
      ro.disconnect();
      mm.revert();
    };
  }, [path]);
  return null;
}
