"use client";
import { foodById } from "@/lib/foods";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { periodPlan, PERIOD_TIPS } from "@/lib/period";
import { nutrition } from "@/lib/rules";
import { useLocale, useT } from "./LocaleContext";
import { ExpandTool } from "./Motion";
import PeriodPicker from "./PeriodPicker";
import type { Ctx } from "./store";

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
      <ExpandTool eyebrow={t("PERIOD TRACKER")} title={<>🌸 {t("Period days")}</>} badge={<span className="pill">{t("{n} marked", { n: s.period.length })}</span>} defaultOpen={false}>
        <p className="muted" style={{ marginTop: 0 }}>{t("Mark the days you have your period. On those days Noor Pulse suggests regular meals with iron-rich foods instead of the Sehri and Iftar plan. This stays private to you.")}</p>
        <PeriodPicker ctx={ctx} />
        {past > 0 && <p className="muted" style={{ marginBottom: 0 }}>{t("Period days so far: {n}. Many people make up missed fasts after Ramadan; follow your own guidance.", { n: past })}</p>}
      </ExpandTool>
    </>
  );
}
