"use client";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import FlowerBackground from "./FlowerBackground";
import { Logo } from "./ui";
import { useT } from "./LocaleContext";

export function EditorialBackdrop({ indexLabel }: { indexLabel?: string }) {
  const fillRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    // Update rail without React re-renders
    const updateRail = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.round((window.scrollY / max) * 100);
      if (fillRef.current) fillRef.current.style.height = `${Math.max(12, pct)}%`;
      if (pctRef.current) pctRef.current.textContent = `${String(pct).padStart(2, "0")}%`;
    };
    updateRail();
    let railRaf = 0;
    const onRailScroll = () => {
      if (railRaf) return;
      railRaf = requestAnimationFrame(() => { railRaf = 0; updateRail(); });
    };
    window.addEventListener("scroll", onRailScroll, { passive: true });

    return () => {
      cancelAnimationFrame(railRaf);
      window.removeEventListener("scroll", onRailScroll);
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
  const t = useT();
  return (
    <div className={`page-splash ${active ? "is-active" : ""}`} aria-hidden={!active}>
      <div className="splash-core">
        <div className="splash-ring" />
        <div className="splash-logo">
          <Logo size={28} />
        </div>
        <span className="splash-brand">{t("Noor Pulse")}</span>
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

  // One-time reveal: no per-frame work while scrolling.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add("in");
          io.disconnect();
        }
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
