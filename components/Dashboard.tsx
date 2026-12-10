"use client";
import { foodById } from "@/lib/foods";
import { nutrition, needsClinicianReview } from "@/lib/rules";
import { CLINICIAN_CHECKPOINT } from "@/lib/safety";
import { Ring } from "./ui";
import { MacroSplitBar } from "./Charts";
import { Card3D, ExpandTool, ScrollFlow } from "./Motion";
import { SLOTS } from "./Screens";
import type { Ctx } from "./store";

const Macro = ({ label, v, max }: { label: string; v: number; max: number }) => (
  <div className="macro">
    <div className="top"><span>{label}</span><span>{v} / {max} g</span></div>
    <div className="tr"><div style={{ width: `${Math.min(100, (v / Math.max(1, max)) * 100)}%` }} /></div>
  </div>
);

export default function Dashboard({ ctx }: { ctx: Ctx }) {
  const { s, update, t, go } = ctx;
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
              <span className="micro-label" style={{ color: "rgba(255, 210, 145, 0.78)" }}>{phase}</span>
              <h2 style={{ margin: "2px 0 0" }}>
                {t("day")} {s.day} <span style={{ opacity: 0.58, fontSize: "1rem" }}>of 30</span>
              </h2>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button className="ghost small" disabled={s.day <= 1} onClick={() => update({ day: s.day - 1 })}>◀</button>
              <button className="gold small" disabled={s.day >= 30} onClick={() => update({ day: s.day + 1 })}>Next day ▶</button>
            </div>
          </div>
          <div className="ringwrap" style={{ position: "relative" }}>
            <Ring pct={pct}><b>{tot.kcal}</b><span>of ~{est.target} kcal</span></Ring>
            <div className="macros">
              <Macro label="Protein" v={tot.protein} max={est.proteinHigh} />
              <Macro label="Carbs" v={tot.carbs} max={Math.round((est.target * 0.5) / 4)} />
              <Macro label="Fat" v={tot.fat} max={Math.round((est.target * 0.3) / 9)} />
            </div>
          </div>
          <p className="muted" style={{ marginTop: 14, marginBottom: 0, position: "relative" }}>{s.summary}</p>
        </Card3D>
      </ScrollFlow>

      {needsClinicianReview(p) && (
        <ScrollFlow>
          <div className="warn">
            <b>🩺 Clinician checkpoint:</b> {CLINICIAN_CHECKPOINT}{" "}
            <b>{p.clinicianStatus === "discussed" ? "(Discussed with clinician)" : "(Not yet discussed)"}</b>
          </div>
        </ScrollFlow>
      )}

      <ScrollFlow>
        <div className="grid" style={{ marginBottom: 16 }}>
          <button className="big" onClick={() => go("log")}>🍽️ Log a meal</button>
          <button className="ghost big" onClick={() => go("checkin")}>🌙 Daily check-in</button>
        </div>
      </ScrollFlow>

      <ExpandTool
        eyebrow="TODAY'S FUEL BALANCE"
        title="Macro split"
        badge={<span className="pill">{tot.kcal} kcal</span>}
        defaultOpen={tot.kcal > 0}
      >
        <MacroSplitBar protein={tot.protein} carbs={tot.carbs} fat={tot.fat} />
      </ExpandTool>

      {plan.adjustments.length > 0 && (
        <ExpandTool
          eyebrow="TRANSPARENT RULES"
          title="✨ Adjusted for today"
          badge={<span className="pill amber">{plan.adjustments.length} update{plan.adjustments.length > 1 ? "s" : ""}</span>}
          defaultOpen
        >
          {plan.adjustments.map((a, i) => (
            <div key={i} className="why">
              <b>{a.change}</b>
              <br />
              Why am I seeing this? {a.reason}
            </div>
          ))}
        </ExpandTool>
      )}

      <div className="grid-2">
        {(["sehri", "iftar"] as const).map((k) => (
          <ExpandTool
            key={k}
            eyebrow={k === "sehri" ? "PRE-DAWN FUEL" : "SUNSET NOURISHMENT"}
            title={<>{k === "sehri" ? "🌅" : "🌇"} {t(k)}</>}
            badge={
              plan.scale[k] !== 1 ? (
                <span className="pill amber">portions ×{plan.scale[k]}</span>
              ) : (
                <span className="pill">{plan[k].length} options</span>
              )
            }
            defaultOpen
          >
            {plan[k].map((opt, i) => {
              const n = nutrition(opt, plan.scale[k]);
              return (
                <div key={i} className="mealcard">
                  <div className="mealcard-top">
                    <span className="pill amber" style={{ margin: 0 }}>Option {i + 1}</span>
                    <span className="muted" style={{ fontWeight: 600 }}>≈ {n.kcal} kcal · {n.protein} g protein</span>
                  </div>
                  <div className="meal-chips">
                    {opt.map((item, idx) => {
                      const f = foodById(item.foodId);
                      const q = Math.round(item.qty * plan.scale[k] * 10) / 10;
                      return (
                        <span key={idx} className="meal-chip">
                          {q} {f?.unit ?? ""} {f?.name ?? item.foodId}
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
        eyebrow="EVENING TO SEHRI"
        title={<>💧 {t("hydration")}</>}
        badge={<span className="pill amber">{hyd.filter(Boolean).length}/{SLOTS.length} done</span>}
        defaultOpen
      >
        <p className="muted">Tap when done. Your own reminders between Iftar and Sehri; no fixed volume is prescribed.</p>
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
              {sl}
            </button>
          ))}
        </div>
      </ExpandTool>

      <ExpandTool eyebrow="DAILY RHYTHM" title="🧭 Routine" defaultOpen={false}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {plan.routine.map((r, i) => (
            <li key={i} style={{ marginBottom: 6 }}>{r}</li>
          ))}
        </ul>
      </ExpandTool>
    </div>
  );
}
