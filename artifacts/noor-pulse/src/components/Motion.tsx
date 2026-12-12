"use client";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import FlowerBackground from "./FlowerBackground";
import { Logo } from "./ui";
import { useT } from "./LocaleContext";

export function CustomScroller() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; startY: number; startScroll: number }>({
    active: false,
    startY: 0,
    startScroll: 0,
  });

  useEffect(() => {
    let raf = 0;
    let hideTimer = 0;
    // Cached: reading scrollHeight on every scroll frame forces a synchronous layout (jank).
    let docHRef = document.documentElement.scrollHeight;
    const measure = () => { docHRef = document.documentElement.scrollHeight; };

    const sync = () => {
      raf = 0;
      const wrap = wrapRef.current;
      const track = trackRef.current;
      const thumb = thumbRef.current;
      if (!wrap || !track || !thumb) return;

      const docH = docHRef;
      const winH = window.innerHeight;
      const maxScroll = docH - winH;

      if (maxScroll <= 4) {
        wrap.classList.remove("is-visible");
        return;
      }

      wrap.classList.add("is-visible");
      const trackH = track.clientHeight;
      const thumbH = 28; // the light
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const y = ratio * (trackH - thumbH);

      thumb.style.height = `${thumbH.toFixed(1)}px`;
      thumb.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };

    // The thumb is a light: scrolling makes it glow brighter (faster = brighter), and it dims smoothly when you stop.
    let glow = 0, lastY = window.scrollY, lastT = performance.now(), glowRaf = 0;
    const paint = () => {
      glow *= 0.93;
      if (glow < 0.02) glow = 0;
      wrapRef.current?.style.setProperty("--glow", glow.toFixed(3));
      glowRaf = glow > 0 ? requestAnimationFrame(paint) : 0;
    };
    const kick = () => {
      const now = performance.now(), y = window.scrollY;
      const v = Math.abs(y - lastY) / Math.max(8, now - lastT); // px per ms
      lastY = y; lastT = now;
      glow = Math.min(1, Math.max(glow, 0.35 + v * 0.5));
      if (!glowRaf) glowRaf = requestAnimationFrame(paint);
    };
    const onScroll = () => {
      kick();
      wrapRef.current?.classList.add("is-active");
      clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        if (!dragRef.current.active) wrapRef.current?.classList.remove("is-active");
      }, 900);
      schedule();
    };

    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    const onResize = () => { measure(); schedule(); };
    window.addEventListener("resize", onResize, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { measure(); schedule(); }) : null;
    ro?.observe(document.documentElement);
    ro?.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(glowRaf);
      clearTimeout(hideTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, []);

  const onTrackClick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target === thumbRef.current) return;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const rect = track.getBoundingClientRect();
    const clickY = e.clientY - rect.top - thumb.clientHeight / 2;
    const maxY = Math.max(1, rect.height - thumb.clientHeight);
    const ratio = Math.min(1, Math.max(0, clickY / maxY));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * maxScroll, behavior: "smooth" });
  };

  const onThumbDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const thumb = thumbRef.current;
    if (!thumb) return;
    thumb.setPointerCapture(e.pointerId);
    dragRef.current = { active: true, startY: e.clientY, startScroll: window.scrollY };
    wrapRef.current?.classList.add("is-dragging", "is-active");
    document.body.style.userSelect = "none";
  };

  const onThumbMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const maxY = Math.max(1, track.clientHeight - thumb.clientHeight);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const dy = e.clientY - dragRef.current.startY;
    const targetScroll = dragRef.current.startScroll + (dy / maxY) * maxScroll;
    window.scrollTo(0, Math.min(maxScroll, Math.max(0, targetScroll)));
  };

  const onThumbUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    thumbRef.current?.releasePointerCapture(e.pointerId);
    wrapRef.current?.classList.remove("is-dragging");
    document.body.style.userSelect = "";
  };

  return (
    <div ref={wrapRef} className="noor-scroller" aria-hidden="true">
      <div ref={trackRef} className="noor-scroller-track" onPointerDown={onTrackClick}>
        <div
          ref={thumbRef}
          className="noor-scroller-thumb"
          onPointerDown={onThumbDown}
          onPointerMove={onThumbMove}
          onPointerUp={onThumbUp}
          onPointerCancel={onThumbUp}
        >
          <span className="noor-scroller-notch" />
        </div>
      </div>
    </div>
  );
}

// The side rail (section number + scroll %) was removed; the prop is kept so callers don't change.
export function EditorialBackdrop(_props: { indexLabel?: string }) {
  return (
    <>
      <FlowerBackground />
      <div className="editorial-grid" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="editorial-col" />
        ))}
      </div>
      <CustomScroller />
    </>
  );
}

const STAR8 = "M50 4 L58 28 L80 14 L72 40 L96 50 L72 60 L80 86 L58 72 L50 96 L42 72 L20 86 L28 60 L4 50 L28 40 L20 14 L42 28 Z";

export function PageSplash({ active, label, intro = false }: { active: boolean; label?: string; intro?: boolean }) {
  const t = useT();
  return (
    <div className={`page-splash ${active ? "is-active" : ""} ${intro ? "is-intro" : ""}`} aria-hidden={!active}>
      <div className="splash-stars" />
      <div className="splash-core">
        <div className="splash-emblem">
          <svg className="splash-star s-a" viewBox="0 0 100 100"><path d={STAR8} /></svg>
          <svg className="splash-star s-b" viewBox="0 0 100 100"><path d={STAR8} /></svg>
          <div className="splash-ring" />
          <div className="splash-logo"><Logo size={30} /></div>
          <span className="splash-crescent" />
        </div>
        <span className="splash-brand">{t("Noor Pulse")}</span>
        <svg className="splash-pulse" viewBox="0 0 220 30" aria-hidden="true"><path d="M0 15 H70 L80 15 L88 4 L100 26 L108 15 H125 L131 9 L137 15 H220" pathLength="1" /></svg>
        {label && <span className="splash-sub">{label}</span>}
        {intro && <><span className="splash-tag">{t("Your calm Ramadan companion")}</span><span className="splash-bar"><i /></span></>}
      </div>
    </div>
  );
}

export function Card3D({
  children,
  className = "",
  style,
  dark = false,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  intensity?: number;
  dark?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    el.style.setProperty("--mx", `${x.toFixed(1)}%`);
    el.style.setProperty("--my", `${y.toFixed(1)}%`);
    el.classList.add("is-tilting");
  };

  const handleLeave = () => {
    ref.current?.classList.remove("is-tilting");
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`card3d ${dark ? "card3d-dark" : ""} ${className}`}
      style={style}
    >
      <div className="card3d-sheen" aria-hidden="true" />
      <div className="card3d-inner">{children}</div>
    </div>
  );
}

export function ScrollFlow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  // Reveal every time the card scrolls into view (reset once it is fully off-screen, so the reset is never seen). No per-frame work.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        el.classList.toggle("in", last.isIntersecting);
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`scroll-flow ${className}`}>
      {children}
    </div>
  );
}

export function ExpandTool({
  title,
  eyebrow,
  badge,
  defaultOpen = true,
  children,
  dark = false,
}: {
  title: ReactNode;
  eyebrow?: string;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  dark?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <ScrollFlow>
      <Card3D dark={dark} className={`expand-tool ${open ? "is-open" : "is-closed"}`}>
        <button
          type="button"
          className="expand-head"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <div className="expand-titles">
            {eyebrow && <span className="micro-label">{eyebrow}</span>}
            <div className="expand-title-row">
              <h3>{title}</h3>
              {badge}
            </div>
          </div>
          <span className={`expand-orb ${open ? "open" : ""}`} aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </button>
        <div className={`expand-body ${open ? "open" : ""}`}>
          <div className="expand-inner">{children}</div>
        </div>
      </Card3D>
    </ScrollFlow>
  );
}
