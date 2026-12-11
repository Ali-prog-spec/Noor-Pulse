"use client";
import { useT } from "./LocaleContext";
import type { Ctx } from "./store";

/** Tap upcoming days to mark or unmark them (today and later; past days are locked). Stored on this device / your account only. */
export default function PeriodPicker({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT();
  const set = new Set(s.period);
  const toggle = (d: number) => d >= s.day && update({ period: (set.has(d) ? s.period.filter((x) => x !== d) : [...s.period, d]).sort((a, b) => a - b) });
  return (
    <div>
      <p className="muted" style={{ margin: "0 0 6px" }}>{t("Tap a day to mark or unmark it. Marked days are shown in rose. Days that have passed are locked.")}</p>
      <div className="cal">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
          <div key={d} role="button" tabIndex={0} aria-pressed={set.has(d)} className={`period-day ${set.has(d) ? "on" : ""} ${d === s.day ? "cur" : ""} ${d < s.day ? "locked" : ""}`}
            aria-disabled={d < s.day} title={d < s.day ? t("Past days are locked") : undefined}
            onClick={() => toggle(d)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(d))} style={{ cursor: d < s.day ? "not-allowed" : "pointer" }}>{d}</div>
        ))}
      </div>
      {s.period.some((d) => d >= s.day) && <button type="button" className="ghost small" style={{ marginTop: 10 }} onClick={() => update({ period: s.period.filter((d) => d < s.day) })}>{t("Clear upcoming days")}</button>}
    </div>
  );
}
