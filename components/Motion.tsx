"use client";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import FlowerBackground from "./FlowerBackground";
import { Logo } from "./ui";

export function EditorialBackdrop({ indexLabel }: { indexLabel?: string }) {
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.round((window.scrollY / max) * 100));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <FlowerBackground />
      <div className="editorial-grid" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="editorial-col" />
        ))}
      </div>
      {indexLabel && (
        <div className="editorial-rail" aria-hidden="true">
          <span className="rail-num">{indexLabel}</span>
          <div className="rail-track">
            <div className="rail-fill" style={{ height: `${Math.max(12, scrollPct)}%` }} />
          </div>
          <span className="rail-pct">{String(scrollPct).padStart(2, "0")}%</span>
        </div>
      )}
    </>
  );
}

export function PageSplash({ active, label }: { active: boolean; label?: string }) {
  return (
    <div className={`page-splash ${active ? "is-active" : ""}`} aria-hidden={!active}>
      <div className="splash-core">
        <div className="splash-ring" />
        <div className="splash-logo">
          <Logo size={28} />
        </div>
        <span className="splash-brand">Noor Pulse</span>
        {label && <span className="splash-sub">{label}</span>}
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
  const [hover, setHover] = useState({ mx: 50, my: 50, active: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    setHover({ mx: x, my: y, active: true });
  };

  const handleLeave = () => {
    setHover((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`card3d ${dark ? "card3d-dark" : ""} ${hover.active ? "is-tilting" : ""} ${className}`}
      style={{
        ...style,
        ["--mx" as string]: `${hover.mx}%`,
        ["--my" as string]: `${hover.my}%`,
      }}
    >
      <div className="card3d-sheen" aria-hidden="true" />
      <div className="card3d-inner">{children}</div>
    </div>
  );
}

export function ScrollFlow({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState({ scale: 0.99, y: 12, opacity: 0.94, focused: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setState({ scale: 1, y: 0, opacity: 1, focused: true });
      return;
    }

    let raf = 0;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const center = rect.top + rect.height * 0.5;
      const dist = (center - vh * 0.5) / (vh * 0.65);
      const absD = Math.min(1.2, Math.abs(dist));
      const focus = Math.max(0, 1 - Math.pow(absD, 1.55));
      const scale = 0.986 + focus * 0.014;
      const y = dist > 0 ? Math.min(16, dist * 14) : Math.max(-6, dist * 5);
      const opacity = 0.82 + focus * 0.18;
      setState({
        scale: Number(scale.toFixed(4)),
        y: Number(y.toFixed(2)),
        opacity: Number(opacity.toFixed(3)),
        focused: focus > 0.45,
      });
    };

    const scheduleUpdate = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`scroll-flow ${state.focused ? "is-expanded" : "is-contracted"} ${className}`}
      style={{
        transform: `translate3d(0, ${state.y}px, 0) scale(${state.scale})`,
        opacity: state.opacity,
        transitionDelay: `${delay}ms`,
      }}
    >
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
