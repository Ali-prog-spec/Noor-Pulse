"use client";
import { useState } from "react";
import type { Profile } from "@/lib/types";
import { CLINICIAN_CHECKPOINT, CONDITION_LABELS, DISCLAIMER } from "@/lib/safety";
import { needsClinicianReview, needsStrongReview } from "@/lib/rules";
import type { Ctx } from "./store";

const DEFAULT: Profile = {
  age: 30, sex: "male", heightCm: 170, weightKg: 70, activity: "light", goal: "maintain", diet: "any",
  allergies: [], conditions: [], clinicianStatus: "not_yet", clinicianNotes: "",
  mealsPerDay: 3, sleepHours: 7, usualWater: 6, typicalDay: "",
};
const SAMPLE: Profile = { ...DEFAULT, age: 45, sex: "female", heightCm: 158, weightKg: 68, activity: "light", conditions: ["hypertension"], typicalDay: "2 rotis, daal and chai for breakfast, rice and chicken curry for lunch" };

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function Onboarding({ ctx }: { ctx: Ctx }) {
  const { s, update, go } = ctx;
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(s.profile ?? DEFAULT);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const [est, setEst] = useState<any>(null);
  const [baseline, setBaseline] = useState<any>(null);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((o) => ({ ...o, [k]: v }));
  const num = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) => set(k, (e.target.value === "" ? NaN : Number(e.target.value)) as never);

  async function review() {
    setBusy(true); setErrs([]);
    try {
      const r = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
      const j = await r.json();
      if (!r.ok) { setErrs(j.errors ?? [j.error ?? "Something went wrong"]); return; }
      setEst(j.estimate);
      if (p.typicalDay.trim()) {
        const m = await fetch("/api/meal/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: p.typicalDay, allergies: p.allergies }) });
        if (m.ok) setBaseline(await m.json());
      }
      setStep(3);
    } catch { setErrs(["Network problem. Please try again."]); } finally { setBusy(false); }
  }

  async function generate() {
    setBusy(true); setErrs([]);
    try {
      const r = await fetch("/api/plan/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
      const j = await r.json();
      if (!r.ok) { setErrs(j.errors ?? [j.error ?? "Could not generate plan"]); return; }
      update({ profile: p, estimate: j.estimate, plan: j.plan, summary: j.summary, day: 1, meals: [], checkins: [], readings: [], hydration: {} });
      go("home");
    } catch { setErrs(["Network problem. Please try again."]); } finally { setBusy(false); }
  }

  return (
    <div>
      <div className="card hero"><h2>Set up your profile</h2><p className="muted">Step {step + 1} of 4 · we only ask for what changes your plan. Optional fields are marked.</p></div>
      {errs.map((e, i) => <p key={i} className="err">{e}</p>)}

      {step === 0 && (
        <div className="card">
          <h3>About you</h3>
          <div className="grid">
            <div><label>Age</label><input type="number" value={Number.isNaN(p.age) ? "" : p.age} onChange={num("age")} /></div>
            <div><label>Sex (for the energy equation)</label><select value={p.sex} onChange={(e) => set("sex", e.target.value as Profile["sex"])}><option value="male">Male</option><option value="female">Female</option></select></div>
            <div><label>Height (cm)</label><input type="number" value={Number.isNaN(p.heightCm) ? "" : p.heightCm} onChange={num("heightCm")} /></div>
            <div><label>Weight (kg)</label><input type="number" value={Number.isNaN(p.weightKg) ? "" : p.weightKg} onChange={num("weightKg")} /></div>
            <div><label>Activity level</label><select value={p.activity} onChange={(e) => set("activity", e.target.value as Profile["activity"])}><option value="low">Mostly sitting</option><option value="light">Light activity</option><option value="moderate">Moderate</option><option value="high">Very active</option></select></div>
            <div><label>Goal</label><select value={p.goal} onChange={(e) => set("goal", e.target.value as Profile["goal"])}><option value="maintain">Maintain weight</option><option value="lose">Gentle weight loss</option><option value="gain">Gentle weight gain</option></select></div>
            <div><label>Diet</label><select value={p.diet} onChange={(e) => set("diet", e.target.value as Profile["diet"])}><option value="any">Everything</option><option value="vegetarian">Vegetarian</option></select></div>
          </div>
          <label>Allergies / exclusions (optional)</label>
          {["dairy", "gluten", "nuts", "egg"].map((a) => (
            <label key={a} className="chk"><input type="checkbox" checked={p.allergies.includes(a)} onChange={() => set("allergies", toggle(p.allergies, a))} />{a}</label>
          ))}
          <div className="row" style={{ marginTop: 12 }}>
            <button className="ghost" onClick={() => setP(SAMPLE)}>Load synthetic demo profile</button>
            <button onClick={() => setStep(1)}>Next</button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="card">
          <h3>Your usual habits (before Ramadan)</h3>
          <div className="grid">
            <div><label>Meals per day</label><input type="number" value={p.mealsPerDay} onChange={num("mealsPerDay")} /></div>
            <div><label>Usual sleep (hours)</label><input type="number" value={p.sleepHours} onChange={num("sleepHours")} /></div>
            <div><label>Glasses of water per day (optional)</label><input type="number" value={p.usualWater} onChange={num("usualWater")} /></div>
          </div>
          <label>Describe a typical day of eating (optional)</label>
          <textarea rows={3} value={p.typicalDay} onChange={(e) => set("typicalDay", e.target.value)} placeholder="e.g. 2 rotis with daal and chai, rice and chicken curry…" />
          <p className="muted">We turn this into a rough baseline marked as low confidence. Exact calorie history isn't needed.</p>
          <div className="row"><button className="ghost" onClick={() => setStep(0)}>Back</button><button onClick={() => setStep(2)}>Next</button></div>
        </div>
      )}

      {step === 2 && (
        <div className="card">
          <h3>Health &amp; safety (optional)</h3>
          <p className="muted">We ask this only to route you to the right education and clinician guidance. Never share IDs or passwords.</p>
          {Object.keys(CONDITION_LABELS).map((c) => (
            <label key={c} className="chk"><input type="checkbox" checked={p.conditions.includes(c)} onChange={() => set("conditions", toggle(p.conditions, c))} />{CONDITION_LABELS[c]}</label>
          ))}
          {p.conditions.includes("diabetes") && (
            <><label>Diabetes type (optional)</label><select value={p.diabetesType ?? "unsure"} onChange={(e) => set("diabetesType", e.target.value as Profile["diabetesType"])}><option value="unsure">Not sure / prefer not to say</option><option value="type1">Type 1</option><option value="type2">Type 2</option></select></>
          )}
          {needsClinicianReview(p) && <div className="warn" style={{ marginTop: 10 }}><b>Clinician checkpoint.</b> {CLINICIAN_CHECKPOINT}{needsStrongReview(p) && " For your situation we show general meal ideas only and avoid condition-specific meal prescriptions."}</div>}
          <div className="row" style={{ marginTop: 10 }}><button className="ghost" onClick={() => setStep(1)}>Back</button><button disabled={busy} onClick={review}>{busy ? "Calculating…" : "Review my profile"}</button></div>
        </div>
      )}

      {step === 3 && est && (
        <div className="card">
          <h3>Check your numbers</h3>
          <table><tbody>
            <tr><td>Age / sex</td><td>{p.age} / {p.sex}</td></tr>
            <tr><td>Height / weight</td><td>{p.heightCm} cm / {p.weightKg} kg</td></tr>
            <tr><td>Estimated resting energy (Mifflin-St Jeor)</td><td>{est.bmr} kcal</td></tr>
            <tr><td>Estimated daily energy use</td><td>{est.tdee} kcal</td></tr>
            <tr><td><b>Daily target range (estimate)</b></td><td><b>{est.low}–{est.high} kcal</b></td></tr>
            <tr><td>Protein range</td><td>{est.proteinLow}–{est.proteinHigh} g</td></tr>
          </tbody></table>
          {baseline && <p className="muted">Baseline from your typical day: ~{baseline.nutrition.kcal} kcal (confidence: low). {baseline.clarification}</p>}
          <p className="muted">These are estimates, not measurements. If something is wrong, go back and fix it before we build your plan.</p>
          <div className="warn">{DISCLAIMER}</div>
          <div className="row"><button className="ghost" onClick={() => setStep(0)}>Edit</button><button disabled={busy} onClick={generate}>{busy ? "Building plan…" : "Generate my 30-day plan"}</button></div>
        </div>
      )}
    </div>
  );
}
