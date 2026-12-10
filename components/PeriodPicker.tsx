"use client";
import { useState } from "react";
import { rangeDays } from "@/lib/period";
import { useT } from "./LocaleContext";
import type { Ctx } from "./store";

/** Tap days to mark them as period days, or mark a start day + length in one go. Stored on this device / your account only. */
export default function PeriodPicker({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT();
  const [start, setStart] = useState(Math.min(30, Math.max(1, s.day)));
  const [len, setLen] = useState(5);
  const set = new Set(s.period);
  const toggle = (d: number) => d >= s.day && update({ period: (set.has(d) ? s.period.filter((x) => x !== d) : [...s.period, d]).sort((a, b) => a - b) });
  const markRange = () => update({ period: Array.from(new Set([...s.period, ...rangeDays(start, len).filter((d) => d >= s.day)])).sort((a, b) => a - b) });

  return (
    <div>
      <div className="row" style={{ gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div>
          <label>{t("Starts on day")}</label>
          <input type="number" min={1} max={30} value={start} onChange={(e) => setStart(Math.min(30, Math.max(1, Number(e.target.value) || 1)))} style={{ width: 90 }} />
        </div>
        <div>
          <label>{t("For how many days")}</label>
          <input type="number" min={2} max={10} value={len} onChange={(e) => setLen(Math.min(10, Math.max(2, Number(e.target.value) || 5)))} style={{ width: 90 }} />
        </div>
        <button type="button" className="small" onClick={markRange}>{t("Mark these days")}</button>
        {s.period.length > 0 && <button type="button" className="ghost small" onClick={() => update({ period: [] })}>{t("Clear")}</button>}
      </div>
      <p className="muted" style={{ margin: "10px 0 6px" }}>{t("Or tap days directly. Marked days are shown in rose. Days that have passed are locked.")}</p>
      <div className="cal">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
          <div key={d} role="button" tabIndex={0} aria-pressed={set.has(d)} className={`period-day ${set.has(d) ? "on" : ""} ${d === s.day ? "cur" : ""} ${d < s.day ? "locked" : ""}`}
            aria-disabled={d < s.day} title={d < s.day ? t("Past days are locked") : undefined}
            onClick={() => toggle(d)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(d))} style={{ cursor: d < s.day ? "not-allowed" : "pointer" }}>{d}</div>
        ))}
      </div>
    </div>
  );
}
