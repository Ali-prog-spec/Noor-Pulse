"use client";
import { useEffect, useRef } from "react";
import { startFlowers, type FlowerState } from "@/lib/flowerRenderer";

export default function FlowerBackground() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // Created here (not in JSX) so React StrictMode's double-mount never reuses a canvas that was already transferred.
    const canvas = document.createElement("canvas");
    canvas.className = "flower-canvas";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const reduced = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const dprOf = () => Math.min(window.devicePixelRatio || 1, 1) * 0.65; // soft background: lower resolution, CSS scales it up
    const st: FlowerState = { w: window.innerWidth, h: window.innerHeight, tx: 0, ty: 0, scrollProgress: 0, hidden: document.hidden };
    // Cached max scroll: reading scrollHeight on every scroll event forces a synchronous layout.
    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const measure = () => { maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(document.documentElement);
    ro?.observe(document.body);
    const progress = () => Math.min(1, Math.max(0, window.scrollY / maxScroll));
    st.scrollProgress = progress();

    let worker: Worker | null = null;
    let stopMain: (() => void) | null = null;
    let patch: Partial<FlowerState> = {};
    let flushRaf = 0;
    const apply = () => { canvas.style.width = `${st.w}px`; canvas.style.height = `${st.h}px`; };
    apply();

    const canOffscreen = typeof (canvas as any).transferControlToOffscreen === "function" && typeof Worker !== "undefined";
    if (canOffscreen) {
      try {
        worker = new Worker(new URL("./flower.worker.ts", import.meta.url), { type: "module" });
        const off = (canvas as any).transferControlToOffscreen();
        worker.postMessage({ type: "init", canvas: off, w: st.w, h: st.h, dpr: dprOf(), reduced, state: st }, [off]);
      } catch { worker = null; }
    }
    let ctx: CanvasRenderingContext2D | null = null;
    if (!worker) {
      ctx = canvas.getContext("2d");
      const dpr = dprOf();
      canvas.width = Math.floor(st.w * dpr); canvas.height = Math.floor(st.h * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (ctx) stopMain = startFlowers(ctx, st, reduced, (cb) => requestAnimationFrame(cb), (id) => cancelAnimationFrame(id), 40);
    }

    // Tell the renderer about pointer / scroll / size, coalesced to one message per frame.
    const send = (p: Partial<FlowerState>) => {
      if (!worker) { Object.assign(st, p); return; }
      Object.assign(patch, p);
      if (!flushRaf) flushRaf = requestAnimationFrame(() => { flushRaf = 0; worker!.postMessage({ type: "state", patch }); patch = {}; });
    };
    const onMove = (e: PointerEvent) => send({ tx: (e.clientX / Math.max(1, st.w) - 0.5) * 2, ty: (e.clientY / Math.max(1, st.h) - 0.5) * 2 });
    const onScroll = () => send({ scrollProgress: progress() });
    const onVis = () => send({ hidden: document.hidden });
    const onResize = () => {
      st.w = window.innerWidth; st.h = window.innerHeight; apply();
      if (worker) worker.postMessage({ type: "size", w: st.w, h: st.h, dpr: dprOf() });
      else if (ctx) { const d = dprOf(); canvas.width = Math.floor(st.w * d); canvas.height = Math.floor(st.h * d); ctx.setTransform(d, 0, 0, d, 0, 0); }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      ro?.disconnect();
      cancelAnimationFrame(flushRaf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      stopMain?.();
      if (worker) { worker.postMessage({ type: "stop" }); worker.terminate(); }
      canvas.remove();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" />;
}
