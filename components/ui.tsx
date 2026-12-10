"use client";
import type { ReactNode } from "react";

export function Logo({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" fill="#f3dca0" /><circle cx="18" cy="6" r="1.4" fill="#f3dca0" /></svg>
  );
}

const P = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
export const ICONS: Record<string, ReactNode> = {
  home: P(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>),
  log: P(<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>),
  checkin: P(<><path d="M20 6 9 17l-5-5" /></>),
  health: P(<><path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8a5.2 5.2 0 0 0 0-7.4Z" /></>),
  progress: P(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>),
};

export function Ring({ pct, size = 130, stroke = 11, children }: { pct: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.min(100, Math.max(0, pct));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f3dca0" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      <div className="c">{children}</div>
    </div>
  );
}
