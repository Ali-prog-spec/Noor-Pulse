"use client";
import { foodById } from "@/lib/foods";
import { adjText, foodLabel, unitLabel } from "@/lib/i18n";
import { useLocale, useT } from "./LocaleContext";
import { nutrition, needsClinicianReview } from "@/lib/rules";
import { CLINICIAN_CHECKPOINT } from "@/lib/safety";
import { Ring } from "./ui";
import { MacroSplitBar } from "./Charts";
import { Card3D, ExpandTool, ScrollFlow } from "./Motion";
import { SLOTS } from "./Screens";
import TimesCard from "./TimesCard";
import type { Ctx } from "./store";

const Macro = ({ label, v, max }: { label: string; v: number; max: number }) => {
  const t = useT();
  return (
  <div className="macro">
    <div className="top"><span>{label}</span><span>{t("{v} / {max} g", { v, max })}</span></div>
    <div className="tr"><div style={{ width: `${Math.min(100, (v / Math.max(1, max)) * 100)}%` }} /></div>
  </div>
  );
};

export default function Dashboard({ ctx }: { ctx: Ctx }) {
  const { s, update, go } = ctx;
  const t = useT(), locale = useLocale();
  const p = s.profile!, est = s.estimate!;
  const plan = s.plan[s.day - 1];
  const today = s.meals.filter((m) => m.day === s.day && m.confirmed);
  const tot = nutrition(today.flatMap((m) => m.items));
  const hyd = s.hydration[s.day] ?? SLOTS.map(() => false);
  const pct = Math.round((tot.kcal / est.target) * 100);
  const phase =
    s.day <= 3 ? "Learning your pattern" :
    s.day <= 7 ? "Fine-tuning portions" :
    s.day <= 14 ? "Spotting patterns" :
    s.day <= 21 ? "Refining variety" : "Keeping it steady";

  return (
    <div className="fade">
      <ScrollFlow>
        <Card3D dark intensity={7} className="hero">
          <div className="stars" />
          <div className="row between" style={{ position: "relative" }}>
            <div>
              <span className="micro-label" style={{ color: "rgba(255, 210, 145, 0.78)" }}>{t(phase)}</span>
              <h2 style={{ margin: "2px 0 0" }}>
                {t("day")} {s.day} <span style={{ opacity: 0.58, fontSize: "1rem" }}>{t("of 30")}</span>
              </h2>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button className="ghost small" disabled={s.day <= 1} onClick={() => update({ day: s.day - 1 })}>◀</button>
              <button className="gold small" disabled={s.day >= 30} onClick={() => update({ day: s.day + 1 })}>{t("Next day ▶")}</button>
            </div>
          </div>
          <div className="ringwrap" style={{ position: "relative" }}>
            <Ring pct={pct}><b>{tot.kcal}</b><span>{t("of ~{n} kcal", { n: est.target })}</span></Ring>
            <div className="macros">
              <Macro label={t("Protein")} v={tot.protein} max={est.proteinHigh} />
              <Macro label={t("Carbs")} v={tot.carbs} max={Math.round((est.target * 0.5) / 4)} />
              <Macro label={t("Fat")} v={tot.fat} max={Math.round((est.target * 0.3) / 9)} />
            </div>
          </div>
          <p className="muted" style={{ marginTop: 14, marginBottom: 0, position: "relative" }}>{locale === "ur" ? t("Your plan balances a protein-and-fibre Sehri with a gentle, familiar Iftar, and adapts as you log meals and check in each day.") : s.summary}</p>
        </Card3D>
      </ScrollFlow>

      <TimesCard ctx={ctx} />

      {needsClinicianReview(p) && (
        <ScrollFlow>
          <div className="warn">
            <b>{t("🩺 Clinician checkpoint:")}</b> {t(CLINICIAN_CHECKPOINT)}{" "}
            <b>{p.clinicianStatus === "discussed" ? t("(Discussed with clinician)") : t("(Not yet discussed)")}</b>
          </div>
        </ScrollFlow>
      )}

      <ScrollFlow>
        <div className="grid" style={{ marginBottom: 16 }}>
          <button className="big" onClick={() => go("log")}>{t("🍽️ Log a meal")}</button>
          <button className="ghost big" onClick={() => go("checkin")}>{t("🌙 Daily check-in")}</button>
          <button className="ghost big" onClick={() => go("ask")}>{t("✨ Ask Noor")}</button>
        </div>
      </ScrollFlow>

      <ExpandTool
        eyebrow={t("TODAY'S FUEL BALANCE")}
        title={t("Macro split")}
        badge={<span className="pill">{t("{n} kcal", { n: tot.kcal })}</span>}
        defaultOpen={tot.kcal > 0}
      >
        <MacroSplitBar protein={tot.protein} carbs={tot.carbs} fat={tot.fat} />
      </ExpandTool>

      {plan.adjustments.length > 0 && (
        <ExpandTool
          eyebrow={t("TRANSPARENT RULES")}
          title={t("✨ Adjusted for today")}
          badge={<span className="pill amber">{plan.adjustments.length > 1 ? t("{n} updates", { n: plan.adjustments.length }) : t("{n} update", { n: plan.adjustments.length })}</span>}
          defaultOpen
        >
          {plan.adjustments.map((a, i) => {
            const x = adjText(a, t, locale);
            return (
              <div key={i} className="why">
                <b>{x.change}</b>
                <br />
                {t("Why am I seeing this? {reason}", { reason: x.reason })}
              </div>
            );
          })}
        </ExpandTool>
      )}

      <div className="grid-2">
        {(["sehri", "iftar"] as const).map((k) => (
          <ExpandTool
            key={k}
            eyebrow={t(k === "sehri" ? "PRE-DAWN FUEL" : "SUNSET NOURISHMENT")}
            title={<>{k === "sehri" ? "🌅" : "🌇"} {t(k)}</>}
            badge={
              plan.scale[k] !== 1 ? (
                <span className="pill amber">{t("portions ×{n}", { n: plan.scale[k] })}</span>
              ) : (
                <span className="pill">{t("{n} options", { n: plan[k].length })}</span>
              )
            }
            defaultOpen
          >
            {plan[k].map((opt, i) => {
              const n = nutrition(opt, plan.scale[k]);
              return (
                <div key={i} className="mealcard">
                  <div className="mealcard-top">
                    <span className="pill amber" style={{ margin: 0 }}>{t("Option {n}", { n: i + 1 })}</span>
                    <span className="muted" style={{ fontWeight: 600 }}>{t("≈ {kcal} kcal · {protein} g protein", { kcal: n.kcal, protein: n.protein })}</span>
                  </div>
                  <div className="meal-chips">
                    {opt.map((item, idx) => {
                      const f = foodById(item.foodId);
                      const q = Math.round(item.qty * plan.scale[k] * 10) / 10;
                      return (
                        <span key={idx} className="meal-chip">
                          {q} {f ? unitLabel(f.unit, locale) : ""} {foodLabel(f, item.foodId, locale)}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </ExpandTool>
        ))}
      </div>

      <ExpandTool
        eyebrow={t("EVENING TO SEHRI")}
        title={<>💧 {t("hydration")}</>}
        badge={<span className="pill amber">{t("{done}/{total} done", { done: hyd.filter(Boolean).length, total: SLOTS.length })}</span>}
        defaultOpen
      >
        <p className="muted">{t("Tap when done. Your own reminders between Iftar and Sehri; no fixed volume is prescribed.")}</p>
        <div className="drops">
          {SLOTS.map((sl, i) => (
            <button
              key={sl}
              type="button"
              className={`drop ${hyd[i] ? "on" : ""}`}
              onClick={() => {
                const n = [...hyd];
                n[i] = !n[i];
                update({ hydration: { ...s.hydration, [s.day]: n } });
              }}
            >
              <span className="e">💧</span>
              {t(sl)}
            </button>
          ))}
        </div>
      </ExpandTool>

      <ExpandTool eyebrow={t("DAILY RHYTHM")} title={t("🧭 Routine")} defaultOpen={false}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {plan.routine.map((r, i) => (
            <li key={i} style={{ marginBottom: 6 }}>{t(r)}</li>
          ))}
        </ul>
      </ExpandTool>
    </div>
  );
}
