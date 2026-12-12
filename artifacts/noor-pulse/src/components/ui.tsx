"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "./LocaleContext";
import { cityById, fmtClock, timesFor } from "@/lib/prayer";

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M21.5 18.6A8.5 8.5 0 1 1 11.4 5.8a6.8 6.8 0 0 0 10.1 12.8Z"
        fill="#ff9e1b"
      />
      <path
        d="M3 15.5h6l2-4.5 2.6 8 2.2-5.2 1.6 1.7H25"
        stroke="#fffaf2"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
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
  ask: P(<><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" /><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" /></>),
  log: P(<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>),
  grocery: P(<><path d="M3 4h2l2.4 11h10.2L20 7H6" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></>),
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

export function MultiRing({
  calPct,
  proPct,
  hydPct,
  size = 152,
  children,
}: {
  calPct: number;
  proPct: number;
  hydPct: number;
  size?: number;
  children?: ReactNode;
}) {
  const rings = [
    { pct: calPct, r: 64, stroke: 10, color: "#ff9e1b", track: "rgba(255,158,27,0.16)" },
    { pct: proPct, r: 50, stroke: 8.5, color: "#ffe6b8", track: "rgba(255,230,184,0.14)" },
    { pct: hydPct, r: 38, stroke: 7.5, color: "#60c5ff", track: "rgba(96,197,255,0.14)" },
  ];
  const half = size / 2;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        {rings.map((rg, idx) => {
          const c = 2 * Math.PI * rg.r;
          const v = Math.min(100, Math.max(0, rg.pct));
          return (
            <g key={idx}>
              <circle cx={half} cy={half} r={rg.r} fill="none" stroke={rg.track} strokeWidth={rg.stroke} />
              <circle
                cx={half}
                cy={half}
                r={rg.r}
                fill="none"
                stroke={rg.color}
                strokeWidth={rg.stroke}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c - (v / 100) * c}
                style={{ transition: "stroke-dashoffset .7s cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
            </g>
          );
        })}
      </svg>
      <div className="c">{children}</div>
    </div>
  );
}

export function MacroArc({
  label,
  v,
  max,
  color,
  active,
  onSelect,
}: {
  label: string;
  v: number;
  max: number;
  color: string;
  active: boolean;
  onSelect: () => void;
}) {
  const pct = Math.min(100, Math.round((v / Math.max(1, max)) * 100));
  const size = 68, stroke = 6.5, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`macro-arc ${active ? "is-hot" : ""}`}
    >
      <div className="ma-ring">
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c - (pct / 100) * c}
            style={{ transition: "stroke-dashoffset .65s cubic-bezier(0.22, 1, 0.36, 1)" }}
          />
        </svg>
        <span className="ma-pct">{pct}%</span>
      </div>
      <b className="ma-lbl">{label}</b>
      <span className="ma-val">{v}/{max}g</span>
    </button>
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

/** Username pill that opens a small menu (hover, focus or click) with Sign out and Delete account. */
export function UserMenu({ name, google, guest, onSignOut, onCreate, onDelete }: { name: string; google?: boolean; guest?: boolean; onSignOut: () => void; onCreate?: () => void; onDelete: (secret: string) => Promise<string | null> }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [exitGuest, setExitGuest] = useState(false);
  const [secret, setSecret] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const timer = useRef(0);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const enter = () => { window.clearTimeout(timer.current); setOpen(true); };
  const leave = () => { timer.current = window.setTimeout(() => setOpen(false), 160); }; // small grace so the menu doesn't vanish between pill and menu
  const close = () => { setConfirm(false); setSecret(""); setErr(""); };
  async function remove() {
    setBusy(true); setErr("");
    const e = await onDelete(secret);
    setBusy(false);
    if (e) setErr(t(e));
  }
  return (
    <div ref={ref} className="user-menu" onMouseEnter={enter} onMouseLeave={leave}>
      <button type="button" className="pill topbar-user user-menu-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        👤 {name} <span className="user-caret" aria-hidden="true">▾</span>
      </button>
      <div className={`user-menu-pop ${open ? "open" : ""}`} role="menu">
        {guest ? (
          <>
            <button type="button" role="menuitem" tabIndex={open ? 0 : -1} onClick={() => { setOpen(false); onCreate?.(); }}>{t("Create account (keep my data)")}</button>
            <button type="button" role="menuitem" tabIndex={open ? 0 : -1} className="danger" onClick={() => { setOpen(false); setExitGuest(true); }}>{t("Exit guest & clear data")}</button>
          </>
        ) : (
          <>
            <button type="button" role="menuitem" tabIndex={open ? 0 : -1} onClick={() => { setOpen(false); onSignOut(); }}>{t("Sign out")}</button>
            <button type="button" role="menuitem" tabIndex={open ? 0 : -1} className="danger" onClick={() => { setOpen(false); setConfirm(true); }}>{t("Delete account")}</button>
          </>
        )}
      </div>
      {exitGuest && (
        <div className="cam-modal" role="dialog" aria-modal="true" aria-label={t("Exit guest & clear data")} onClick={(e) => e.target === e.currentTarget && setExitGuest(false)}>
          <div className="cam-box" style={{ width: "min(420px, 100%)" }}>
            <h3 style={{ marginTop: 0 }}>{t("Exit guest mode?")}</h3>
            <p className="muted">{t("Your plan, meals, check-ins and everything else from this guest session will be erased from this device. This can't be undone. To keep them, create an account instead.")}</p>
            <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: "wrap" }}>
              <button className="small" style={{ background: "var(--red)", boxShadow: "none" }} onClick={() => { setExitGuest(false); onSignOut(); }}>{t("Erase & exit")}</button>
              <button className="gold small" onClick={() => { setExitGuest(false); onCreate?.(); }}>{t("Create account instead")}</button>
              <button className="ghost small" onClick={() => setExitGuest(false)}>{t("Cancel")}</button>
            </div>
          </div>
        </div>
      )}
      {confirm && (
        <div className="cam-modal" role="dialog" aria-modal="true" aria-label={t("Delete account")} onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="cam-box" style={{ width: "min(440px, 100%)" }}>
            <h3 style={{ marginTop: 0, color: "var(--red)" }}>{t("Delete account")}</h3>
            <p className="muted">{t("Deleting your account permanently removes your login and all saved data from the database. This can't be undone.")}</p>
            <label>{google ? t("Type your email to confirm") : t("Enter your password to confirm")}</label>
            <input type={google ? "text" : "password"} value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="current-password" autoFocus />
            {err && <p className="err">{err}</p>}
            <div className="row" style={{ marginTop: 12, gap: 8 }}>
              <button className="small" style={{ background: "var(--red)", boxShadow: "none" }} disabled={!secret || busy} onClick={remove}>{busy ? t("Please wait…") : t("Permanently delete")}</button>
              <button className="ghost small" onClick={close}>{t("Cancel")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


/** Round button that steps a value; keep it pressed to repeat. */
export function StepBtn({ dir, onStep, label, disabled }: { dir: 1 | -1; onStep: (dir: 1 | -1) => void; label: string; disabled?: boolean }) {
  const cb = useRef(onStep);
  cb.current = onStep;
  const timer = useRef(0);
  const stop = () => { window.clearTimeout(timer.current); window.clearInterval(timer.current); };
  useEffect(() => stop, []);
  const start = (e: React.PointerEvent) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    stop();
    cb.current(dir);
    timer.current = window.setTimeout(() => { timer.current = window.setInterval(() => cb.current(dir), 70); }, 420);
  };
  return (
    <button
      type="button"
      className="step-btn"
      aria-label={label}
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cb.current(dir); } }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {dir === 1 ? "+" : "−"}
    </button>
  );
}

export const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

/** Number box with − / + buttons in the app's own style (replaces the browser's native spinner). */
export function NumField({ value, onChange, min = -Infinity, max = Infinity, step = 1, width = 96, label }: {
  value: string | number; onChange: (v: string) => void; min?: number; max?: number; step?: number; width?: number; label?: string;
}) {
  const t = useT();
  const bump = (dir: 1 | -1) => {
    const cur = parseFloat(String(value).replace(",", "."));
    const base = Number.isFinite(cur) ? cur : Number.isFinite(min) ? min - (dir === 1 ? step : 0) : 0;
    const d = Math.max(decimals(step), decimals(base));
    const next = Math.min(max, Math.max(min, Number((base + dir * step).toFixed(d))));
    onChange(String(next));
  };
  return (
    <div className="numfield">
      <StepBtn dir={-1} onStep={bump} label={t("Decrease")} />
      <input type="number" inputMode="decimal" aria-label={label} value={value} min={Number.isFinite(min) ? min : undefined} max={Number.isFinite(max) ? max : undefined} step={step} onChange={(e) => onChange(e.target.value)} style={{ width }} />
      <StepBtn dir={1} onStep={bump} label={t("Increase")} />
    </div>
  );
}


/** A live sky clock: the sun travels from the real sunrise to Iftar (sunset) for the user's city, then a crescent moon takes over until the next sunrise. It follows the device's own clock. */
export function SkyClock({ city, ur = false }: { city?: string; ur?: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 15_000); return () => clearInterval(id); }, []);
  const tm = timesFor(now, cityById(city ?? "karachi"));
  const t = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const sr = tm.sunrise, ss = tm.maghrib;
  const dayP = (t - sr) / (ss - sr);
  const nightP = ((t - ss + 1440) % 1440) / (sr + 1440 - ss);
  const isDay = dayP >= 0 && dayP <= 1;
  const p = isDay ? dayP : nightP;
  const ang = Math.PI * (1 - Math.min(1, Math.max(0, p)));
  const x = 120 + 92 * Math.cos(ang), y = 100 - 82 * Math.sin(ang);
  const hm = (m: number) => fmtClock(m, ur);
  return (
    <div className={`sky-clock ${isDay ? "is-day" : "is-night"}`} role="img" aria-label={isDay ? "Sun" : "Moon"}>
      <svg viewBox="0 0 240 112">
        <defs>
          <linearGradient id="sky-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0ff" /><stop offset="1" stopColor="#ffe3b0" /></linearGradient>
          <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f0b24" /><stop offset="1" stopColor="#3a2a5c" /></linearGradient>
        </defs>
        <rect width="240" height="112" rx="16" fill={isDay ? "url(#sky-day)" : "url(#sky-night)"} />
        {!isDay && [[24, 20], [60, 40], [96, 14], [150, 30], [188, 18], [214, 48], [40, 70], [200, 74]].map(([sx, sy], i) => <circle key={i} className="sk-star" cx={sx} cy={sy} r="1.4" style={{ animationDelay: `${i * 0.5}s` }} />)}
        {isDay && <><ellipse className="sk-cloud" cx="60" cy="34" rx="18" ry="6" /><ellipse className="sk-cloud c2" cx="190" cy="52" rx="22" ry="7" /></>}
        <path d="M28 100 A92 82 0 0 1 212 100" fill="none" stroke={isDay ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.25)"} strokeWidth="1.4" strokeDasharray="3 5" />
        <rect y="100" width="240" height="12" fill={isDay ? "#c98a3a" : "#1a1230"} opacity=".55" />
        <g className="sk-body" style={{ transform: `translate(${x}px, ${y}px)` }}>
          {isDay ? (
            <>
              <circle r="19" className="sk-sun-glow" /><circle r="11" fill="#ffb21e" />
              <g className="sk-rays">{Array.from({ length: 12 }, (_, i) => <line key={i} x1="0" y1="-15" x2="0" y2="-20" transform={`rotate(${i * 30})`} />)}</g>
            </>
          ) : (
            <>
              <circle r="20" className="sk-moon-glow" />
              <path d="M5 -13 A13 13 0 1 0 12 5 A10.5 10.5 0 0 1 5 -13 Z" fill="#fff3c8" />
            </>
          )}
        </g>
      </svg>
      <div className="sky-meta">
        <b>{isDay ? "☀️" : "🌙"} {isDay ? (ur ? "دن" : "Daytime") : ur ? "رات" : "Night"}</b>
        <span>{ur ? "طلوع" : "Sunrise"} {hm(sr)} · {ur ? "غروب" : "Sunset"} {hm(ss)}</span>
      </div>
    </div>
  );
}


/** Cycles the text size: normal → large → extra large. */
export function TextSizeToggle({ size, onChange }: { size: "normal" | "large" | "xlarge"; onChange: (s: "normal" | "large" | "xlarge") => void }) {
  const t = useT();
  const next = size === "normal" ? "large" : size === "large" ? "xlarge" : "normal";
  const lbl = t("Text size: {s}. Tap to change.", { s: t(size === "normal" ? "normal" : size === "large" ? "large" : "extra large") });
  return (
    <button type="button" className={`ts-toggle ts-${size}`} onClick={() => onChange(next)} aria-label={lbl} title={lbl}>
      <span aria-hidden="true">A<small>A</small></span>
    </button>
  );
}
