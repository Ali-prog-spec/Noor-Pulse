"use client";
import { useId, type ReactNode } from "react";
import { useT } from "./LocaleContext";

export function Logo({ size = 24 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  const gradCrescent = `np-crescent-${id}`;
  const gradPulse = `np-pulse-${id}`;
  const gradGlow = `np-glow-${id}`;

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={gradGlow} cx="58%" cy="42%" r="48%">
          <stop offset="0%" stopColor="#ffbe5c" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#f5820d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={gradCrescent} x1="6" y1="5" x2="29" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe6b8" />
          <stop offset="52%" stopColor="#ff9e1b" />
          <stop offset="100%" stopColor="#e05a00" />
        </linearGradient>
        <linearGradient id={gradPulse} x1="4" y1="21" x2="32" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff9e1b" />
          <stop offset="55%" stopColor="#fffaf2" />
          <stop offset="100%" stopColor="#ffe6b8" />
        </linearGradient>
      </defs>

      {/* Soft Noor aura */}
      <circle cx="19.5" cy="15.5" r="13" fill={`url(#${gradGlow})`} />

      {/* Ramadan Crescent (Noor) */}
      <path
        d="M27.6 21.8A11.2 11.2 0 1 1 14.2 6.4a9.2 9.2 0 0 0 13.4 15.4Z"
        fill={`url(#${gradCrescent})`}
      />

      {/* Vital Pulse waveform cutting through with a luminous peak */}
      <path
        d="M3.5 20.5H11l2.4-4.8 3.1 9.1 3.6-12.1 2.7 7.8H32.5"
        stroke="#16111d"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.45"
      />
      <path
        d="M3.5 20.5H11l2.4-4.8 3.1 9.1 3.6-12.1 2.7 7.8H32.5"
        stroke={`url(#${gradPulse})`}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 4-point Noor star */}
      <path
        d="M25.5 6.8l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3Z"
        fill="#fffaf2"
      />
    </svg>
  );
}

const P = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

export const ICONS: Record<string, ReactNode> = {
  home: P(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>),
  log: P(<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>),
  checkin: P(<><path d="M20 6 9 17l-5-5" /></>),
  health: P(<><path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8a5.2 5.2 0 0 0 0-7.4Z" /></>),
  settings: P(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>),
  progress: P(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>),
};

export function Ring({ pct, size = 132, stroke = 11, children }: { pct: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.min(100, Math.max(0, pct));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id="noorRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff9e1b" />
            <stop offset="100%" stopColor="#ffe6b8" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#noorRingGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{ transition: "stroke-dashoffset .6s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="c">{children}</div>
    </div>
  );
}

export function ThemeToggle({ theme, onToggle }: { theme: "light" | "dark"; onToggle: () => void }) {
  const t = useT();
  const isDark = theme === "dark";
  const lbl = isDark ? t("Switch to light mode") : t("Switch to dark mode");
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={lbl}
      title={lbl}
      className={`theme-toggle ${isDark ? "is-dark" : "is-light"}`}
    >
      <span className="tt-track">
        <span className="tt-stars" aria-hidden="true">✦ ·</span>
        <span className="tt-thumb">
          <svg className="tt-icon" width="15" height="15" viewBox="0 0 24 24" fill="none">
            {isDark ? (
              <path
                d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"
                fill="#ffe6b8"
              />
            ) : (
              <>
                <circle cx="12" cy="12" r="4.5" fill="#fffaf2" />
                <g stroke="#fffaf2" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
                </g>
              </>
            )}
          </svg>
        </span>
      </span>
    </button>
  );
}

export function LocaleToggle({ locale, onChange }: { locale: "en" | "ur"; onChange: (next: "en" | "ur") => void }) {
  const isUr = locale === "ur";
  return (
    <button
      type="button"
      onClick={() => onChange(isUr ? "en" : "ur")}
      aria-label={isUr ? "Switch to English" : "Switch to Urdu"}
      title={isUr ? "Switch to English" : "اردو میں تبدیل کریں"}
      className={`locale-toggle ${isUr ? "is-ur" : "is-en"}`}
    >
      <span className="lt-pill" aria-hidden="true" />
      <span className={`lt-opt ${!isUr ? "on" : ""}`}>EN</span>
      <span className={`lt-opt lt-ur ${isUr ? "on" : ""}`}>اردو</span>
    </button>
  );
}
