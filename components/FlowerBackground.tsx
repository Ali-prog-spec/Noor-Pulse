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
  hueShift: number;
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

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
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
    };

    resize();
    onScroll();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    // Build a 3D sculptural lily/orchid flower with 3 petal rings + stamens
    const petals: PetalSpec[] = [];
    // Outer dramatic obsidian-plum & amber-tipped petals
    for (let i = 0; i < 6; i++) {
      petals.push({
        layer: 0,
        angle: (i / 6) * Math.PI * 2 + 0.18,
        tilt: 0.72,
        len: 1.0,
        width: 0.44,
        curl: 0.36,
        twist: (i % 2 === 0 ? 1 : -1) * 0.16,
        hueShift: i * 0.08,
      });
    }
    // Mid saffron-fire petals
    for (let i = 0; i < 5; i++) {
      petals.push({
        layer: 1,
        angle: (i / 5) * Math.PI * 2 + 0.52,
        tilt: 0.52,
        len: 0.82,
        width: 0.36,
        curl: 0.48,
        twist: (i % 2 === 0 ? -1 : 1) * 0.14,
        hueShift: i * 0.1,
      });
    }
    // Inner glowing core petals
    for (let i = 0; i < 5; i++) {
      petals.push({
        layer: 2,
        angle: (i / 5) * Math.PI * 2 + 0.1,
        tilt: 0.32,
        len: 0.56,
        width: 0.25,
        curl: 0.58,
        twist: 0.1,
        hueShift: 0,
      });
    }

    // Floating warm pollen / light motes
    const motes = Array.from({ length: 24 }, (_, idx) => ({
      x: (Math.sin(idx * 19.3) * 0.5 + 0.5),
      y: (Math.cos(idx * 31.7) * 0.5 + 0.5),
      r: 1.2 + (idx % 4) * 0.9,
      speed: 0.15 + (idx % 5) * 0.08,
      phase: idx * 1.1,
    }));

    const buildPetalMesh = (spec: PetalSpec, bloom: number, scale: number) => {
      const steps = 10;
      const leftPts: Vec3[] = [];
      const rightPts: Vec3[] = [];
      const centerPts: Vec3[] = [];

      const openTilt = spec.tilt + bloom * (spec.layer === 0 ? 0.28 : 0.22);
      const len = spec.len * scale;
      const wid = spec.width * scale;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // Organic teardrop / lily petal silhouette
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
      return { leftPts, rightPts, centerPts, tip: centerPts[steps] };
    };

    const project = (p: Vec3, cx: number, cy: number, fov: number) => {
      const z = p[2] + fov;
      const factor = fov / Math.max(80, z);
      return {
        x: cx + p[0] * factor,
        y: cy + p[1] * factor,
        z: p[2],
        s: factor,
      };
    };

    const drawFrame = (timeMs: number) => {
      const t = prefersReduced ? 0 : timeMs * 0.001;
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;

      ctx.clearRect(0, 0, w, h);

      // Subtle warm amber atmospheric aura behind flower
      const baseScale = Math.min(w, h) * (w < 640 ? 0.34 : 0.31);
      const cx = w * (w < 640 ? 0.68 : 0.66) + mx * 18;
      const cy = h * (0.44 - scrollProgress * 0.1) + my * 14;

      const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, baseScale * 1.9);
      aura.addColorStop(0, "rgba(255, 148, 28, 0.28)");
      aura.addColorStop(0.45, "rgba(245, 110, 15, 0.11)");
      aura.addColorStop(1, "rgba(244, 239, 230, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Secondary lower-left subtle bloom accent (echoes the second flower in reference)
      const cx2 = w * 0.22 - mx * 12;
      const cy2 = h * 0.88 - scrollProgress * 45;
      const aura2 = ctx.createRadialGradient(cx2, cy2, 6, cx2, cy2, baseScale * 1.25);
      aura2.addColorStop(0, "rgba(255, 140, 20, 0.16)");
      aura2.addColorStop(0.5, "rgba(38, 26, 48, 0.06)");
      aura2.addColorStop(1, "rgba(244, 239, 230, 0)");
      ctx.fillStyle = aura2;
      ctx.fillRect(0, 0, w, h);

      const rotX = -0.35 + my * 0.22 + scrollProgress * 0.35;
      const rotY = 0.28 + mx * 0.28 + Math.sin(t * 0.32) * 0.12 + scrollProgress * 0.65;
      const rotZ = -0.24 + Math.cos(t * 0.24) * 0.06;
      const bloom = 0.12 + Math.sin(t * 0.55) * 0.06 + scrollProgress * 0.42;
      const fov = 780;

      // Subtle diagonal stem
      const stemStart = project(rotateZ(rotateY(rotateX([0, 0, 0], rotX), rotY), rotZ), cx, cy, fov);
      const stemEnd = project(rotateZ(rotateY(rotateX([-baseScale * 0.45, baseScale * 1.45, -80], rotX), rotY), rotZ), cx, cy, fov);
      const stemGrad = ctx.createLinearGradient(stemStart.x, stemStart.y, stemEnd.x, stemEnd.y);
      stemGrad.addColorStop(0, "rgba(28, 19, 36, 0.55)");
      stemGrad.addColorStop(1, "rgba(28, 19, 36, 0.08)");
      ctx.beginPath();
      ctx.moveTo(stemStart.x, stemStart.y);
      ctx.quadraticCurveTo(stemStart.x - 40, (stemStart.y + stemEnd.y) * 0.5, stemEnd.x, stemEnd.y);
      ctx.strokeStyle = stemGrad;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Build & depth-sort all 3D petals
      const rendered = petals.map((spec) => {
        const mesh = buildPetalMesh(spec, bloom, baseScale);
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
          // Deep obsidian-plum outer petals with fiery saffron rim
          grad.addColorStop(0, "rgba(245, 130, 13, 0.72)");
          grad.addColorStop(0.28, "rgba(42, 29, 54, 0.72)");
          grad.addColorStop(0.75, "rgba(22, 16, 29, 0.80)");
          grad.addColorStop(1, "rgba(180, 165, 185, 0.34)");
        } else if (spec.layer === 1) {
          // Luminous amber-orange mid petals with dark ink tips
          grad.addColorStop(0, "rgba(255, 174, 43, 0.86)");
          grad.addColorStop(0.55, "rgba(245, 118, 12, 0.76)");
          grad.addColorStop(0.88, "rgba(45, 31, 56, 0.68)");
          grad.addColorStop(1, "rgba(28, 20, 36, 0.45)");
        } else {
          // Radiant saffron inner core
          grad.addColorStop(0, "rgba(255, 224, 130, 0.90)");
          grad.addColorStop(0.5, "rgba(255, 154, 24, 0.82)");
          grad.addColorStop(1, "rgba(224, 90, 0, 0.42)");
        }

        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp editorial edge + central vein
        ctx.strokeStyle = spec.layer === 2 ? "rgba(255, 210, 120, 0.45)" : "rgba(255, 162, 46, 0.25)";
        ctx.lineWidth = 0.9;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(center[0].x, center[0].y);
        for (let i = 1; i < center.length; i++) ctx.lineTo(center[i].x, center[i].y);
        ctx.strokeStyle = "rgba(255, 225, 170, 0.22)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Delicate 3D glowing stamens
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const tip3D = rotateZ(
          rotateY(
            rotateX(
              [Math.cos(a) * baseScale * 0.22, Math.sin(a) * baseScale * 0.22 - baseScale * 0.16, baseScale * 0.34],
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
        ctx.quadraticCurveTo((p0.x + p1.x) * 0.5, p0.y - 12, p1.x, p1.y);
        ctx.strokeStyle = "rgba(255, 188, 66, 0.65)";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = "#FFB733";
        ctx.fill();
      }

      // Floating warm light motes
      for (const m of motes) {
        const px = (m.x * w + Math.sin(t * m.speed + m.phase) * 24 + mx * 16) % w;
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
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="flower-canvas"
    />
  );
}
