"use client";
import { foodById } from "@/lib/foods";
import { eidPlan, stageKcal } from "@/lib/eid";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { needsClinicianReview } from "@/lib/rules";
import { useLocale, useT } from "./LocaleContext";
import { ExpandTool } from "./Motion";
import type { Ctx } from "./store";

export default function EidPlan({ ctx }: { ctx: Ctx }) {
  const { s } = ctx;
  const t = useT(), locale = useLocale();
  const p = s.profile!;
  const stages = eidPlan(p, s.estimate!);
  const near = s.day >= 27;
  const label = (i: { foodId: string; qty: number }) => { const f = foodById(i.foodId); return `${i.qty} ${f ? unitLabel(f.unit, locale) : ""} ${foodLabel(f, i.foodId, locale)}`; };

  return (
    <ExpandTool eyebrow={t("EID & AFTER RAMADAN")} title={t("Easing back to normal eating")} badge={<span className="pill amber">{near ? t("Coming up") : t("Preview")}</span>} defaultOpen={near}>
      <p className="muted" style={{ marginTop: 0 }}>{t("A gentle week-by-week plan for after Ramadan, so you return to regular meals without a shock to your body.")}</p>
      {stages.map((st) => (
        <div key={st.id} className="mealcard" style={{ marginBottom: 10 }}>
          <div className="mealcard-top">
            <b>{t(st.title)}</b>
            {st.kcal && <span className="muted" style={{ fontWeight: 600 }}>{t("≈ {n} kcal a day (your usual)", { n: st.kcal })}</span>}
          </div>
          <ul style={{ margin: "6px 0", paddingInlineStart: 18 }}>
            {st.tips.map((tip, i) => <li key={i} className="muted" style={{ marginBottom: 4 }}>{t(tip)}</li>)}
          </ul>
          {st.meals && (["breakfast", "lunch", "dinner"] as const).map((m) => (
            <div key={m} style={{ marginTop: 6 }}>
              <span className="pill" style={{ margin: 0 }}>{t(m)}</span>{" "}
              <span className="muted">{st.meals![m].map((o) => `${o.map(label).join(" + ")} (≈ ${stageKcal(o)} kcal)`).join("  ·  ")}</span>
            </div>
          ))}
        </div>
      ))}
      {needsClinicianReview(p) && <div className="warn">{t("Because you listed health conditions, ask your clinician how to adjust medicines and routine after Ramadan.")}</div>}
      <p className="muted" style={{ fontSize: "0.8rem", marginBottom: 0 }}>{t("General guidance and estimates, not medical advice.")}</p>
    </ExpandTool>
  );
}
