"use client";
import { nutrition, needsClinicianReview } from "@/lib/rules";
import { CLINICIAN_CHECKPOINT } from "@/lib/safety";
import { Ring } from "./ui";
import { SLOTS, fmtItems } from "./Screens";
import type { Ctx } from "./store";

const Macro = ({ label, v, max }: { label: string; v: number; max: number }) => (
  <div className="macro"><div className="top"><span>{label}</span><span>{v} / {max} g</span></div><div className="tr"><div style={{ width: `${Math.min(100, (v / Math.max(1, max)) * 100)}%` }} /></div></div>
);

export default function Dashboard({ ctx }: { ctx: Ctx }) {
  const { s, update, t, go } = ctx;
  const p = s.profile!, est = s.estimate!;
  const plan = s.plan[s.day - 1];
  const today = s.meals.filter((m) => m.day === s.day && m.confirmed);
  const tot = nutrition(today.flatMap((m) => m.items));
  const hyd = s.hydration[s.day] ?? SLOTS.map(() => false);
  const pct = Math.round((tot.kcal / est.target) * 100);
  const phase = s.day <= 3 ? "Learning your pattern" : s.day <= 7 ? "Fine-tuning portions" : s.day <= 14 ? "Spotting patterns" : s.day <= 21 ? "Refining variety" : "Keeping it steady";

  return (
    <div className="fade">
      <div className="card hero">
        <div className="stars" />
        <div className="row between" style={{ position: "relative" }}>
          <div><p className="muted" style={{ margin: 0 }}>{phase}</p><h2 style={{ margin: 0 }}>{t("day")} {s.day} <span style={{ opacity: .6, fontSize: "1rem" }}>of 30</span></h2></div>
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
        <p className="muted" style={{ marginTop: 12, position: "relative" }}>{s.summary}</p>
      </div>

      {needsClinicianReview(p) && <div className="warn"><b>🩺 Clinician checkpoint:</b> {CLINICIAN_CHECKPOINT} <b>{p.clinicianStatus === "discussed" ? "(Discussed with clinician)" : "(Not yet discussed)"}</b></div>}

      <div className="grid" style={{ marginBottom: 14 }}>
        <button className="big" onClick={() => go("log")}>🍽️ Log a meal</button>
        <button className="ghost big" onClick={() => go("checkin")}>🌙 Daily check-in</button>
      </div>

      {plan.adjustments.length > 0 && (
        <div className="card"><h3>✨ Adjusted for today</h3>
          {plan.adjustments.map((a, i) => <div key={i} className="why"><b>{a.change}</b><br />Why am I seeing this? {a.reason}</div>)}
        </div>
      )}

      {(["sehri", "iftar"] as const).map((k) => (
        <div className="card" key={k}>
          <h3>{k === "sehri" ? "🌅" : "🌇"} {t(k)}{plan.scale[k] !== 1 ? <span className="pill" style={{ marginLeft: 8 }}>portions ×{plan.scale[k]}</span> : null}</h3>
          {plan[k].map((opt, i) => {
            const n = nutrition(opt, plan.scale[k]);
            return <div key={i} className="mealcard"><span className="pill">Option {i + 1}</span><span className="muted">≈ {n.kcal} kcal · {n.protein} g protein</span><div className="opt-line">{fmtItems(opt, plan.scale[k])}</div></div>;
          })}
        </div>
      ))}

      <div className="card"><h3>💧 {t("hydration")}</h3>
        <p className="muted">Tap when done. Your own reminders between Iftar and Sehri; no fixed volume is prescribed.</p>
        <div className="drops">{SLOTS.map((sl, i) => (
          <button key={sl} type="button" className={`drop ${hyd[i] ? "on" : ""}`} onClick={() => { const n = [...hyd]; n[i] = !n[i]; update({ hydration: { ...s.hydration, [s.day]: n } }); }}><span className="e">💧</span>{sl}</button>
        ))}</div>
      </div>
      <div className="card"><h3>🧭 Routine</h3><ul style={{ margin: 0, paddingLeft: 18 }}>{plan.routine.map((r, i) => <li key={i} style={{ marginBottom: 4 }}>{r}</li>)}</ul></div>
    </div>
  );
}
