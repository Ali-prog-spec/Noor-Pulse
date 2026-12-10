"use client";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import FlowerBackground from "./FlowerBackground";
import { Logo } from "./ui";

// Shared, zero-re-render ScrollFlow registry
type FlowEntry = { el: HTMLDivElement; focused: boolean };
const flowEntries = new Set<FlowEntry>();
let flowScheduled = false;

function runFlowFrame() {
  flowScheduled = false;
  const vh = window.innerHeight || 800;
  flowEntries.forEach((entry) => {
    const { el } = entry;
    const rect = el.getBoundingClientRect();
    // Skip work for cards far outside viewport
    if (rect.bottom < -180 || rect.top > vh + 180) return;
    const center = rect.top + rect.height * 0.5;
    const dist = (center - vh * 0.5) / (vh * 0.68);
    const absD = Math.min(1.2, Math.abs(dist));
    const focus = Math.max(0, 1 - Math.pow(absD, 1.55));
    const scale = 0.986 + focus * 0.014;
    const y = dist > 0 ? Math.min(14, dist * 12) : Math.max(-5, dist * 4);
    const opacity = 0.84 + focus * 0.16;

    el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    el.style.opacity = opacity.toFixed(3);

    const isFocused = focus > 0.45;
    if (isFocused !== entry.focused) {
      entry.focused = isFocused;
      el.classList.toggle("is-expanded", isFocused);
      el.classList.toggle("is-contracted", !isFocused);
    }
  });
}

function scheduleFlow() {
  if (flowScheduled) return;
  flowScheduled = true;
  requestAnimationFrame(runFlowFrame);
}

let listenersAttached = false;
function ensureFlowListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;
  window.addEventListener("scroll", scheduleFlow, { passive: true });
  window.addEventListener("resize", scheduleFlow, { passive: true });
}

export function EditorialBackdrop({ indexLabel }: { indexLabel?: string }) {
  const fillRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    // Update rail without React re-renders
    const updateRail = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.round((window.scrollY / max) * 100);
      if (fillRef.current) fillRef.current.style.height = `${Math.max(12, pct)}%`;
      if (pctRef.current) pctRef.current.textContent = `${String(pct).padStart(2, "0")}%`;
    };
    updateRail();
    window.addEventListener("scroll", updateRail, { passive: true });

    // Silky momentum wheel smoother for desktop mouse wheels
    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let wheelRaf = 0;
    let animating = false;

    const tickWheel = () => {
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.4) {
        currentY = targetY;
        window.scrollTo(0, currentY);
        animating = false;
        return;
      }
      currentY += diff * 0.14;
      window.scrollTo(0, currentY);
      wheelRaf = requestAnimationFrame(tickWheel);
    };

    const onWheel = (e: WheelEvent) => {
      if (prefersReduced || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("textarea, select, input")) return;
      // Only smooth-lerp vertical wheel on coarse/stepped mouse wheels; let native trackpad momentum stay crisp
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      if (!animating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetY = Math.min(max, Math.max(0, targetY + e.deltaY * 1.05));
      if (!animating) {
        animating = true;
        wheelRaf = requestAnimationFrame(tickWheel);
      }
    };

    const onNativeScroll = () => {
      if (!animating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onNativeScroll, { passive: true });

    return () => {
      cancelAnimationFrame(wheelRaf);
      window.removeEventListener("scroll", updateRail);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onNativeScroll);
    };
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
            <div ref={fillRef} className="rail-fill" style={{ height: "12%" }} />
          </div>
          <span ref={pctRef} className="rail-pct">00%</span>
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

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      el.style.transform = "none";
      el.style.opacity = "1";
      el.classList.add("is-expanded");
      return;
    }

    ensureFlowListeners();
    const entry: FlowEntry = { el, focused: false };
    flowEntries.add(entry);
    scheduleFlow();

    return () => {
      flowEntries.delete(entry);
    };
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
