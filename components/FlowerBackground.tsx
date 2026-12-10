"use client";
import { useEffect, useRef } from "react";

type Vec3 = [number, number, number];

function rotateX(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
}
function rotateY(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}
function rotateZ(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
}

interface PetalSpec {
  layer: number;
  angle: number;
  tilt: number;
  len: number;
  width: number;
  curl: number;
  twist: number;
}

function createFlowerPetals(): PetalSpec[] {
  const petals: PetalSpec[] = [];
  for (let i = 0; i < 6; i++) {
    petals.push({
      layer: 0,
      angle: (i / 6) * Math.PI * 2 + 0.18,
      tilt: 0.72,
      len: 1.0,
      width: 0.44,
      curl: 0.36,
      twist: (i % 2 === 0 ? 1 : -1) * 0.16,
    });
  }
  for (let i = 0; i < 5; i++) {
    petals.push({
      layer: 1,
      angle: (i / 5) * Math.PI * 2 + 0.52,
      tilt: 0.52,
      len: 0.82,
      width: 0.36,
      curl: 0.48,
      twist: (i % 2 === 0 ? -1 : 1) * 0.14,
    });
  }
  for (let i = 0; i < 5; i++) {
    petals.push({
      layer: 2,
      angle: (i / 5) * Math.PI * 2 + 0.1,
      tilt: 0.32,
      len: 0.56,
      width: 0.25,
      curl: 0.58,
      twist: 0.1,
    });
  }
  return petals;
}

export default function FlowerBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0, h = 0, dpr = 1;
    let mx = 0, my = 0, tx = 0, ty = 0;
    let scrollProgress = 0;
    let scrolling = false; // the canvas is frozen while the page scrolls, so the main thread is free for scrolling + the nav
    let idleTimer = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1) * 0.75; // soft background: render at lower resolution, CSS scales it up
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / Math.max(1, w) - 0.5) * 2;
      ty = (e.clientY / Math.max(1, h) - 0.5) * 2;
    };

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrolling = true;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => { scrolling = false; }, 160);
    };

    resize();
    onScroll();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    const petals = createFlowerPetals();

    const motes = Array.from({ length: 26 }, (_, idx) => ({
      x: Math.sin(idx * 19.3) * 0.5 + 0.5,
      y: Math.cos(idx * 31.7) * 0.5 + 0.5,
      r: 1.2 + (idx % 4) * 0.85,
      speed: 0.14 + (idx % 5) * 0.07,
      phase: idx * 1.1,
    }));

    const buildPetalMesh = (spec: PetalSpec, bloom: number, scale: number) => {
      const steps = 9;
      const leftPts: Vec3[] = [];
      const rightPts: Vec3[] = [];
      const centerPts: Vec3[] = [];

      const openTilt = spec.tilt + bloom * (spec.layer === 0 ? 0.28 : 0.22);
      const len = spec.len * scale;
      const wid = spec.width * scale;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const wEnv = Math.sin(Math.pow(t, 0.72) * Math.PI) * (1 - 0.18 * t);
        const y = t * len;
        const zArch = Math.sin(t * Math.PI * 0.85) * spec.curl * scale * 0.32 - Math.pow(t, 2.2) * spec.curl * scale * 0.28;
        const xW = wEnv * wid * 0.5;

        const transform = (pt: Vec3): Vec3 => {
          let p: Vec3 = [pt[0], pt[1], pt[2]];
          p = rotateY(p, spec.twist * t);
          p = rotateX(p, openTilt);
          p = rotateZ(p, spec.angle);
          return p;
        };

        centerPts.push(transform([0, y, zArch]));
        leftPts.push(transform([-xW, y, zArch + xW * 0.18]));
        rightPts.push(transform([xW, y, zArch + xW * 0.18]));
      }
      return { leftPts, rightPts, centerPts };
    };

    const project = (p: Vec3, cx: number, cy: number, fov: number) => {
      const z = p[2] + fov;
      const factor = fov / Math.max(80, z);
      return {
        x: cx + p[0] * factor,
        y: cy + p[1] * factor,
        z: p[2],
      };
    };

    const drawFlower = (
      cx: number,
      cy: number,
      scale: number,
      rotX: number,
      rotY: number,
      rotZ: number,
      bloom: number,
      alphaScale: number
    ) => {
      const fov = 780;

      // Ambient glow behind each bloom
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, scale * 1.75);
      aura.addColorStop(0, `rgba(255, 148, 28, ${0.26 * alphaScale})`);
      aura.addColorStop(0.48, `rgba(245, 110, 15, ${0.1 * alphaScale})`);
      aura.addColorStop(1, "rgba(244, 239, 230, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.75, 0, Math.PI * 2);
      ctx.fill();

      const rendered = petals.map((spec) => {
        const mesh = buildPetalMesh(spec, bloom, scale);
        const worldTransform = (p: Vec3) => rotateZ(rotateY(rotateX(p, rotX), rotY), rotZ);
        const left = mesh.leftPts.map((p) => project(worldTransform(p), cx, cy, fov));
        const right = mesh.rightPts.map((p) => project(worldTransform(p), cx, cy, fov));
        const center = mesh.centerPts.map((p) => project(worldTransform(p), cx, cy, fov));
        const avgZ = center.reduce((a, b) => a + b.z, 0) / center.length;
        return { spec, left, right, center, avgZ };
      });

      rendered.sort((a, b) => a.avgZ - b.avgZ);

      for (const item of rendered) {
        const { spec, left, right, center } = item;
        const basePt = center[0];
        const tipPt = center[center.length - 1];

        ctx.beginPath();
        ctx.moveTo(left[0].x, left[0].y);
        for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
        for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
        ctx.closePath();

        const grad = ctx.createLinearGradient(basePt.x, basePt.y, tipPt.x, tipPt.y);
        if (spec.layer === 0) {
          grad.addColorStop(0, `rgba(245, 130, 13, ${0.72 * alphaScale})`);
          grad.addColorStop(0.28, `rgba(42, 29, 54, ${0.72 * alphaScale})`);
          grad.addColorStop(0.76, `rgba(22, 16, 29, ${0.8 * alphaScale})`);
          grad.addColorStop(1, `rgba(180, 165, 185, ${0.32 * alphaScale})`);
        } else if (spec.layer === 1) {
          grad.addColorStop(0, `rgba(255, 174, 43, ${0.85 * alphaScale})`);
          grad.addColorStop(0.55, `rgba(245, 118, 12, ${0.75 * alphaScale})`);
          grad.addColorStop(0.88, `rgba(45, 31, 56, ${0.65 * alphaScale})`);
          grad.addColorStop(1, `rgba(28, 20, 36, ${0.42 * alphaScale})`);
        } else {
          grad.addColorStop(0, `rgba(255, 224, 130, ${0.88 * alphaScale})`);
          grad.addColorStop(0.5, `rgba(255, 154, 24, ${0.8 * alphaScale})`);
          grad.addColorStop(1, `rgba(224, 90, 0, ${0.4 * alphaScale})`);
        }

        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle =
          spec.layer === 2
            ? `rgba(255, 210, 120, ${0.42 * alphaScale})`
            : `rgba(255, 162, 46, ${0.24 * alphaScale})`;
        ctx.lineWidth = 0.85;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(center[0].x, center[0].y);
        for (let i = 1; i < center.length; i++) ctx.lineTo(center[i].x, center[i].y);
        ctx.strokeStyle = `rgba(255, 225, 170, ${0.2 * alphaScale})`;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }

      // Glowing stamens
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const tip3D = rotateZ(
          rotateY(
            rotateX(
              [Math.cos(a) * scale * 0.2, Math.sin(a) * scale * 0.2 - scale * 0.14, scale * 0.32],
              rotX
            ),
            rotY
          ),
          rotZ
        );
        const p0 = project([0, 0, 0], cx, cy, fov);
        const p1 = project(tip3D, cx, cy, fov);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo((p0.x + p1.x) * 0.5, p0.y - 10, p1.x, p1.y);
        ctx.strokeStyle = `rgba(255, 188, 66, ${0.62 * alphaScale})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 183, 51, ${alphaScale})`;
        ctx.fill();
      }
    };

    const drawStem = (x1: number, y1: number, cx1: number, cy1: number, x2: number, y2: number, width: number) => {
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, "rgba(245, 130, 13, 0.35)");
      grad.addColorStop(0.5, "rgba(38, 25, 50, 0.42)");
      grad.addColorStop(1, "rgba(245, 130, 13, 0.28)");
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx1, cy1, x2, y2);
      ctx.strokeStyle = grad;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.stroke();
    };

    let lastDraw = 0;
    const drawFrame = (timeMs: number) => {
      if (!prefersReduced) {
        // Cap at ~30fps and pause entirely while the tab is hidden, so scrolling keeps the main thread free.
        if (document.hidden || scrolling || timeMs - lastDraw < 42) {
          raf = requestAnimationFrame(drawFrame);
          return;
        }
        lastDraw = timeMs;
      }
      const t = prefersReduced ? 0 : timeMs * 0.001;
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;

      ctx.clearRect(0, 0, w, h);

      const baseScale = Math.min(w, h) * (w < 640 ? 0.26 : 0.25);

      // 3 interconnected blooms converging to a shared botanical root
      const rootX = w * 0.5 + mx * 8;
      const rootY = h * 0.98;

      const f1 = {
        x: w * (w < 640 ? 0.76 : 0.78) + mx * 16,
        y: h * (0.28 - scrollProgress * 0.08) + my * 12,
        scale: baseScale * 1.05,
      };
      const f2 = {
        x: w * (w < 640 ? 0.22 : 0.2) - mx * 12,
        y: h * (0.56 - scrollProgress * 0.1) + my * 10,
        scale: baseScale * 0.8,
      };
      const f3 = {
        x: w * (w < 640 ? 0.64 : 0.62) + mx * 10,
        y: h * (0.76 - scrollProgress * 0.06) + my * 8,
        scale: baseScale * 0.64,
      };

      // Draw connecting stems from shared root to all 3 flowers + bridging vine
      drawStem(rootX, rootY, w * 0.56, h * 0.62, f1.x, f1.y, 2.8);
      drawStem(rootX, rootY, w * 0.34, h * 0.78, f2.x, f2.y, 2.4);
      drawStem(rootX, rootY, w * 0.58, h * 0.88, f3.x, f3.y, 2.0);
      // Graceful connecting arch linking f2 -> f3 -> f1
      drawStem(f2.x, f2.y, w * 0.44, h * 0.46, f1.x, f1.y, 1.3);

      const baseBloom = 0.12 + Math.sin(t * 0.55) * 0.06 + scrollProgress * 0.38;

      drawFlower(
        f3.x,
        f3.y,
        f3.scale,
        -0.25 + my * 0.16 + scrollProgress * 0.3,
        -0.3 + mx * 0.2 + Math.cos(t * 0.28) * 0.12,
        0.22,
        baseBloom * 0.9,
        0.78
      );

      drawFlower(
        f2.x,
        f2.y,
        f2.scale,
        -0.4 + my * 0.2 + scrollProgress * 0.28,
        0.45 + mx * 0.22 + Math.sin(t * 0.35 + 1.2) * 0.14,
        -0.35,
        baseBloom * 0.95,
        0.88
      );

      drawFlower(
        f1.x,
        f1.y,
        f1.scale,
        -0.35 + my * 0.22 + scrollProgress * 0.35,
        0.28 + mx * 0.26 + Math.sin(t * 0.32) * 0.12 + scrollProgress * 0.55,
        -0.24 + Math.cos(t * 0.24) * 0.06,
        baseBloom,
        1.0
      );

      // Floating warm light motes
      for (const m of motes) {
        const px = (m.x * w + Math.sin(t * m.speed + m.phase) * 24 + mx * 14) % w;
        const py = (m.y * h + Math.cos(t * m.speed * 0.8 + m.phase) * 20 - scrollProgress * 60) % h;
        ctx.beginPath();
        ctx.arc(px < 0 ? px + w : px, py < 0 ? py + h : py, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 138, 18, ${0.14 + Math.sin(t + m.phase) * 0.08})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    if (prefersReduced) {
      drawFrame(0);
    } else {
      raf = requestAnimationFrame(drawFrame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(idleTimer);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="flower-canvas" />;
}
