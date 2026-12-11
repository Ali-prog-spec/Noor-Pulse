"use client";
import { foodById } from "@/lib/foods";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { periodPlan, periodSwitch, PERIOD_TIPS } from "@/lib/period";
import { nutrition } from "@/lib/rules";
import { useLocale, useT } from "./LocaleContext";
import { ExpandTool, ScrollFlow } from "./Motion";
import PeriodPicker from "./PeriodPicker";
import { ramadanDay } from "@/lib/ramadan";
import type { Ctx } from "./store";

/** One-tap, minimal: "I have my period today" (she tells the app the moment it starts). */
export function PeriodToggle({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT();
  const on = s.period.includes(s.day);
  const cont = !on && s.period.includes(s.day - 1);
  const notYet = ramadanDay(s.startDate).before > 0;
  const locale = useLocale();
  const set = (v: boolean) => update((st) => {
    const day = st.day;
    if (!v) return { period: st.period.filter((d) => d !== day), plan: st.plan.map((d) => d.day === day ? { ...d, adjustments: d.adjustments.filter((a) => a.ruleId !== "period_switch") } : d) };
    if (st.period.includes(day)) return {};
    const nm = (id: string) => foodLabel(foodById(id), id, locale);
    const sw = periodSwitch(st.plan.find((d) => d.day === day), day, st.profile!, st.periodMeals?.[day], t, nm);
    return {
      period: [...st.period, day].sort((a, b) => a - b),
      periodMeals: { ...(st.periodMeals ?? {}), [day]: sw.meals },
      plan: st.plan.map((d) => d.day === day ? { ...d, adjustments: [...d.adjustments.filter((a) => a.ruleId !== "period_switch"), ...sw.adjustments] } : d),
    };
  });
  return (
    <div className={`period-bar ${on ? "on" : ""}`}>
      <div className="period-bar-row">
        <span className="period-bar-txt">🌸 {on ? t("Period marked for today") : notYet ? t("Available once Ramadan starts") : t("Is it your period today?")}</span>
        {on
          ? <button type="button" className="ghost small" onClick={() => set(false)}>{t("Undo")}</button>
          : <button type="button" className="small period-btn" disabled={notYet} onClick={() => set(true)}>{cont ? t("Still on my period today") : t("I have my period today")}</button>}
      </div>
      <details className="period-more">
        <summary>{t("Edit other days")}</summary>
        <PeriodPicker ctx={ctx} />
      </details>
    </div>
  );
}

export default function PeriodCard({ ctx, today }: { ctx: Ctx; today: boolean }) {
  const { s } = ctx;
  const t = useT(), locale = useLocale();
  const p = s.profile!;
  const meals = s.periodMeals?.[s.day] ?? periodPlan(p);
  const past = s.period.filter((d) => d <= s.day).length;
  const label = (i: { foodId: string; qty: number }) => { const f = foodById(i.foodId); return `${i.qty} ${f ? unitLabel(f.unit, locale) : ""} ${foodLabel(f, i.foodId, locale)}`; };

  return (
    <>
      {today && (
        <ExpandTool eyebrow={t("PERIOD DAY")} title={<>🌸 {t("Eating well on your period")}</>} badge={<span className="pill amber">{t("Day {n}", { n: s.day })}</span>} defaultOpen>
          <ul style={{ margin: "0 0 10px", paddingInlineStart: 18 }}>
            {PERIOD_TIPS.map((tip, i) => <li key={i} className="muted" style={{ marginBottom: 4 }}>{t(tip)}</li>)}
          </ul>
          {(["breakfast", "lunch", "dinner", "snack"] as const).map((m) => meals[m].length > 0 && (
            <div key={m} className="mealcard" style={{ marginBottom: 8 }}>
              <div className="mealcard-top"><span className="pill amber" style={{ margin: 0 }}>{t(m)}</span></div>
              {meals[m].map((o, k) => (
                <div key={k} className="muted" style={{ marginTop: 4 }}>
                  {o.map(label).join(" + ")} <span style={{ opacity: 0.8 }}>(≈ {nutrition(o).kcal} kcal)</span>
                </div>
              ))}
            </div>
          ))}
          <p className="muted" style={{ fontSize: "0.8rem", marginBottom: 0 }}>{t("General food ideas, not medical advice. They already avoid your allergies.")}</p>
        </ExpandTool>
      )}
      <ScrollFlow><PeriodToggle ctx={ctx} /></ScrollFlow>
      {past > 0 && <p className="muted" style={{ fontSize: "0.8rem", margin: "-6px 4px 14px" }}>{t("Period days so far: {n}. Many people make up missed fasts after Ramadan; follow your own guidance.", { n: past })}</p>}
    </>
  );
}
