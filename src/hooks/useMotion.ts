import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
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
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const heading = main.querySelector("h1");
        if (heading) {
          const split = SplitText.create(heading, {
            type: "words",
            wordsClass: "sf-word",
            mask: "words",
            aria: "auto",
          });
          gsap.from(split.words, {
            yPercent: 105,
            stagger: 0.045,
            duration: 0.58,
            ease: "power3.out",
          });
        }
        const graph = main.querySelector(".graph");
        if (graph)
          gsap.from(graph, {
            clipPath: "inset(0 0 0 13%)",
            opacity: 0.3,
            duration: 0.65,
          });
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
        main.querySelectorAll("section").forEach((section, i) => {
          gsap.fromTo(
            section,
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
        const cards = main.querySelectorAll(".toolCard");
        if (cards.length)
          ScrollTrigger.batch(cards, {
            start: "top 95%",
            onEnter: (batch) =>
              gsap.from(batch, { y: 15, opacity: 0.6, stagger: 0.06 }),
          });
        main.querySelectorAll(".barRow i").forEach((el) =>
          gsap.from(el, {
            scaleX: 0.1,
            duration: 0.7,
            scrollTrigger: { trigger: el, start: "top 96%" },
          }),
        );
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
