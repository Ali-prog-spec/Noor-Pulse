"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { foodById } from "@/lib/foods";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { DISCLAIMER } from "@/lib/safety";
import { nutrition } from "@/lib/rules";
import { groceryList } from "@/lib/grocery";
import { periodEnabled, periodPlan } from "@/lib/period";
import { ramadanDay } from "@/lib/ramadan";
import { useLocale, useT } from "./LocaleContext";
import type { MealItem } from "@/lib/types";
import type { Ctx } from "./store";

/** Settings card: export the whole 30-day plan as a PDF (the browser's "Save as PDF"), so it can be used without the website. Nothing is uploaded. */
export default function PlanExport({ ctx }: { ctx: Ctx }) {
  const { s } = ctx;
  const t = useT(), locale = useLocale();
  const ur = locale === "ur";
  const [busy, setBusy] = useState(false);
  const p = s.profile, est = s.estimate;
  useEffect(() => {
    const done = () => { document.body.removeAttribute("data-print"); setBusy(false); };
    window.addEventListener("afterprint", done);
    return () => window.removeEventListener("afterprint", done);
  }, []);
  if (!p || !est || !s.plan.length) return null;

  const lab = (id: string) => foodLabel(foodById(id), id, locale);
  const line = (items: MealItem[], scale = 1) => items.map((i) => { const f = foodById(i.foodId); return `${Math.round(i.qty * scale * 10) / 10} ${f ? unitLabel(f.unit, locale) : ""} ${lab(i.foodId)}`.replace(/\s+/g, " "); }).join(" · ");
  const kcal = (items: MealItem[], scale = 1) => nutrition(items, scale).kcal;
  const perDay = periodEnabled(p) ? new Set(s.period) : new Set<number>();
  const start = s.startDate ? new Date(s.startDate + "T00:00:00") : null;
  const dateOf = (d: number) => start ? new Date(start.getTime() + (d - 1) * 86400000).toLocaleDateString(ur ? "ur-PK" : "en-GB", { day: "numeric", month: "short" }) : "";
  const weeks = [[1, 7], [8, 14], [15, 21], [22, 30]];
  const today = new Date().toLocaleDateString(ur ? "ur-PK" : "en-GB", { day: "numeric", month: "long", year: "numeric" });

  function exportPdf() {
    setBusy(true);
    document.body.setAttribute("data-print", "plan");
    setTimeout(() => window.print(), 60);
    setTimeout(() => { document.body.removeAttribute("data-print"); setBusy(false); }, 60000); // fallback if the browser never fires afterprint
  }

  return (
    <>
      <div className="card">
        <h3>📄 {t("Export my 30-day plan (PDF)")}</h3>
        <p className="muted" style={{ marginTop: 0 }}>{t("Get your whole Ramadan plan as a PDF to keep on your phone or print, so you can follow it without the website. It opens your browser's print dialog: choose “Save as PDF”. Nothing is uploaded.")}</p>
        <button className="gold" disabled={busy} onClick={exportPdf}>{busy ? t("Preparing…") : t("📄 Download plan (PDF)")}</button>
      </div>

      {createPortal(<div className={`print-plan ${ur ? "rtl" : ""}`} dir={ur ? "rtl" : "ltr"} aria-hidden="true">
        <h1>{t("Noor Pulse — my 30-day Ramadan plan")}</h1>
        <p className="pr-sub">{t("Created {date}", { date: today })} · {t("Daily target ≈ {n} kcal", { n: est.target })}{ramadanDay(s.startDate).before > 0 ? "" : ` · ${t("Day {n}", { n: s.day })}`}</p>
        <div className="pp-ai">🤖 <b>{t("Everything here is estimated by AI.")}</b> {t("Quantities, calories and prices are approximate. This is not medical advice.")}</div>

        {weeks.map(([a, b]) => {
          const g = groceryList(s.plan, a, b, p, [...perDay], s.periodMeals, s.household ?? 1);
          const cost = g.reduce((x, l) => x + l.cost, 0);
          return (
            <section key={a} className="pp-week">
              <h2>{t("Days {a}–{b}", { a, b })} <small>≈ {t("groceries Rs {n}", { n: cost.toLocaleString("en-PK") }) + ((s.household ?? 1) > 1 ? ` · ${s.household} ${t("people")}` : "")}</small></h2>
              {s.plan.filter((d) => d.day >= a && d.day <= b).map((d) => {
                const per = perDay.has(d.day);
                const pm = per ? (s.periodMeals?.[d.day] ?? periodPlan(p)) : null;
                return (
                  <div key={d.day} className="pp-day">
                    <div className="pp-dayhead"><b>{t("Day {n}", { n: d.day })}</b>{dateOf(d.day) && <span> · {dateOf(d.day)}</span>}{per && <span> · 🌸 {t("period day")}</span>}</div>
                    {pm ? (
                      (["breakfast", "lunch", "dinner", "snack"] as const).map((k) => pm[k][0] ? <div key={k} className="pp-meal"><span className="pp-k">{t(k)}</span><span>{line(pm[k][0])}</span><span className="pp-kcal">≈ {kcal(pm[k][0])} kcal</span></div> : null)
                    ) : (
                      (["sehri", "iftar"] as const).map((k) => d[k].slice(0, 2).map((opt, i) => (
                        <div key={`${k}${i}`} className="pp-meal"><span className="pp-k">{t(k)}{d[k].length > 1 ? ` ${i + 1}` : ""}</span><span>{line(opt, d.scale[k])}</span><span className="pp-kcal">≈ {kcal(opt, d.scale[k])} kcal</span></div>
                      )))
                    )}
                  </div>
                );
              })}
            </section>
          );
        })}
        <p className="pr-foot">{DISCLAIMER} {t("Plans adapt as you log meals and check in on the website; this PDF is a snapshot from {date}.", { date: today })}</p>
      </div>, document.body)}
    </>
  );
}
