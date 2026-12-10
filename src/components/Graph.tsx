import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Link } from "react-router-dom";
import { Box, Rotate3d, ScanLine } from "lucide-react";
type V = [number, number, number];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
function unit(a: V): V {
  const d = Math.hypot(...a);
  return [a[0] / d, a[1] / d, a[2] / d];
}
function path(t: number): V {
  const r = 1 + 0.47 * Math.cos(3 * t);
  return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.77 * Math.sin(3 * t)];
}
const N = 156,
  M = 24;
function surface() {
  return Array.from({ length: N }, (_, i) => {
    const t = (i / N) * Math.PI * 2,
      p = path(t),
      q = path(t + 0.001),
      v = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]),
      u = unit(cross(v, [0, 0, 1])),
      w = cross(v, u);
    return Array.from({ length: M }, (_, j) => {
      const a = (j / M) * Math.PI * 2;
      return p.map(
        (x, k) => x + 0.225 * (u[k] * Math.cos(a) + w[k] * Math.sin(a)),
      ) as V;
    });
  });
}
const mesh = surface();
export function Graph() {
  const ref = useRef<HTMLCanvasElement>(null),
    field = useRef<HTMLDivElement>(null),
    camera = useRef({ travel: 0 }),
    [dots, setDots] = useState(false);
  useLayoutEffect(() => {
    const hero = field.current?.closest(".hero");
    if (!hero) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(camera.current, { travel: 0 }, {
        travel: 1,
        ease: "none",
        scrollTrigger: { trigger: hero, start: 0, end: "bottom top", scrub: 0.24 },
      });
    });
    return () => media.revert();
  }, []);
  useLayoutEffect(() => {
    const media = gsap.matchMedia(field);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap
        .timeline({ defaults: { ease: "power2.out" } })
        .fromTo(
          ".meshScan",
          { xPercent: -100, opacity: 0 },
          { xPercent: 0, opacity: 1, duration: 0.85, ease: "power1.inOut" },
        )
        .to(".meshScan", { opacity: 0, duration: 0.22 })
        .from(
          ".corner",
          {
            scale: 1.8,
            opacity: 0.2,
            duration: 0.48,
            stagger: 0.055,
            clearProps: "transform,opacity",
          },
          0.12,
        )
        .from(
          ".nodeLabel",
          {
            y: 7,
            opacity: 0.25,
            duration: 0.36,
            stagger: 0.12,
            clearProps: "transform,opacity",
          },
          0.32,
        );
    });
    return () => media.revert();
  }, [dots]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let id = 0,
      visible = true,
      last = 0,
      dx = 0,
      dy = 0,
      ax = 0,
      ay = 0,
      time = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function draw(now: number) {
      if (!cv || !ctx) return;
      id = requestAnimationFrame(draw);
      if (!visible || now - last < 16) return;
      time += reduce.matches ? 0 : Math.min(now - last, 50) * 0.000025;
      last = now;
      ax += (dx - ax) * 0.07;
      ay += (dy - ay) * 0.07;
      const W = cv.clientWidth,
        H = cv.clientHeight,
        dpr = Math.min(devicePixelRatio, 2);
      if (
        cv.width !== Math.round(W * dpr) ||
        cv.height !== Math.round(H * dpr)
      ) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const travel = reduce.matches ? 0 : camera.current.travel;
      const a = -0.22 + time + travel * 1.1 + (reduce.matches ? 0 : ax * 0.22),
        b = 0.44 + travel * 0.26 + (reduce.matches ? 0 : ay * 0.14),
        s = Math.min(W * 0.245, H * 0.288);
      const grid = mesh.map((row) =>
        row.map(([x, y, z]) => {
          const xx = x * Math.cos(a) - y * Math.sin(a),
            yy = x * Math.sin(a) + y * Math.cos(a),
            Y = yy * Math.cos(b) - z * Math.sin(b),
            Z = yy * Math.sin(b) + z * Math.cos(b);
          return [
            W * 0.51 + (xx * 0.94 - Y * 0.34) * s,
            H * 0.5 + (xx * 0.34 + Y * 0.94) * s,
            Z,
          ];
        }),
      );
      const idx = grid
        .map((r, i) => ({ i, z: r[0][2] }))
        .sort((p, q) => p.z - q.z);
      ctx.lineWidth = 0.67;
      for (const { i, z } of idx) {
        const light = Math.max(0, Math.min(1, (z + 1.5) / 3));
        ctx.strokeStyle =
          "rgba(" +
          Math.round(120 + 90 * light) +
          "," +
          Math.round(168 + 79 * light) +
          "," +
          Math.round(53 + 45 * light) +
          "," +
          (0.2 + light * 0.72) +
          ")";
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        grid[i].forEach(([x, y], j) => {
          if (dots) {
            ctx.fillRect(x, y, 1.25, 1.25);
            return;
          }
          const q = grid[i][(j + 1) % M],
            r = grid[(i + 1) % N][j];
          ctx.moveTo(q[0], q[1]);
          ctx.lineTo(x, y);
          ctx.lineTo(r[0], r[1]);
        });
        if (!dots) ctx.stroke();
      }
    }
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      dx = (e.clientX - r.left) / r.width - 0.5;
      dy = (e.clientY - r.top) / r.height - 0.5;
    };
    cv.addEventListener("pointermove", move);
    const obs = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    obs.observe(cv);
    id = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(id);
      obs.disconnect();
      cv.removeEventListener("pointermove", move);
    };
  }, [dots]);
  return (
    <div
      className="graph"
      aria-label="Interactive three-dimensional skill graph"
    >
      <div className="graphHead">
        <span>
          <i /> LIVE SKILL GRAPH
        </span>
        <span>FIG. 001</span>
      </div>
      <div className="field" ref={field}>
        <div className="crosshair horizontal" />
        <div className="crosshair vertical" />
        <span className="corner tl" />
        <span className="corner tr" />
        <span className="corner bl" />
        <span className="corner br" />
        <canvas
          ref={ref}
          aria-label="A woven lime torus knot representing interconnected career skills"
        />
        <span aria-hidden="true" className="meshScan" />
        <Link className="nodeLabel nodeA" to="/skills/typescript">
          TypeScript
        </Link>
        <Link className="nodeLabel nodeB" to="/skills/machine-learning">
          Machine learning
        </Link>
        <span className="axis axisY">Y</span>
        <span className="axis axisX">X</span>
      </div>
      <div className="graphFoot">
        <span>
          <Box size={13} /> {dots ? "POINT CLOUD" : "TOPOLOGY MESH"}
        </span>
        <button
          title="Switch graph rendering"
          aria-label="Switch graph rendering"
          onClick={() => setDots(!dots)}
        >
          {dots ? <ScanLine size={15} /> : <Rotate3d size={15} />}
        </button>
      </div>
    </div>
  );
}
export function Glyph({ kind = 0 }: { kind?: number }) {
  const lines: string[] = [];
  const project = (x: number, y: number, z: number) =>
    [(x - y) * 0.86 + 105, (x + y) * 0.35 - z + 64]
      .map((n) => n.toFixed(2))
      .join(",");
  if (kind % 4 === 0) {
    for (let i = 0; i < 5; i++) {
      const z = i * 10 - 22;
      const path = [
        [-38, -25],
        [38, -25],
        [38, 25],
        [-38, 25],
        [-38, -25],
      ].map(([x, y]) => project(x, y, z));
      lines.push("M" + path.join("L"));
      for (let j = 0; j < 6; j++) {
        const x = -38 + j * 15;
        lines.push("M" + project(x, -25, z) + "L" + project(x, 25, z));
      }
    }
  }
  if (kind % 4 === 1) {
    for (let j = 0; j < 18; j++) {
      const pts = Array.from({ length: 55 }, (_, i) => {
        const a = (i / 54) * Math.PI * 2,
          b = (j / 18) * Math.PI * 2;
        return project(
          48 * Math.cos(a) * Math.cos(b),
          48 * Math.cos(a) * Math.sin(b),
          42 * Math.sin(a),
        );
      });
      lines.push("M" + pts.join("L"));
    }
    for (let j = 1; j < 11; j++) {
      const b = (j / 11 - 0.5) * Math.PI;
      lines.push(
        "M" +
          Array.from({ length: 55 }, (_, i) =>
            project(
              48 * Math.cos(b) * Math.cos((i / 54) * 6.283),
              48 * Math.cos(b) * Math.sin((i / 54) * 6.283),
              42 * Math.sin(b),
            ),
          ).join("L"),
      );
    }
  }
  if (kind % 4 === 2) {
    for (let i = 0; i < 19; i++) {
      const a = i / 18;
      lines.push(
        "M" +
          project(-40 + 80 * a, -25, -20) +
          "L" +
          project(12 * a, 0, 50) +
          "L" +
          project(-40 + 80 * a, 26, -20) +
          "Z",
        "M" +
          project(-38, -25 + a * 50, -20) +
          "L" +
          project(0, 0, 50) +
          "L" +
          project(40, -25 + a * 50, -20),
      );
    }
  }
  if (kind % 4 === 3) {
    for (let i = 0; i < 18; i++) {
      const y = -34 + i * 4;
      lines.push(
        "M" +
          Array.from({ length: 30 }, (_, j) => {
            const x = j * 3 - 43;
            return project(
              x,
              y,
              13 * Math.sin(x / 17 + y / 15) + 8 * Math.cos(y / 18),
            );
          }).join("L"),
      );
    }
    for (let i = 0; i < 20; i++) {
      const x = i * 4.5 - 43;
      lines.push(
        "M" +
          Array.from({ length: 24 }, (_, j) => {
            const y = j * 3 - 34;
            return project(
              x,
              y,
              13 * Math.sin(x / 17 + y / 15) + 8 * Math.cos(y / 18),
            );
          }).join("L"),
      );
    }
  }
  return (
    <svg
      className="glyph"
      viewBox="30 4 150 112"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth=".85"
    >
      {lines.map((d, i) => (
        <path key={i} d={d} pathLength="1" />
      ))}
    </svg>
  );
}
