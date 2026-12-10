"use client";
import { useState } from "react";
import type { Profile } from "@/lib/types";
import { CLINICIAN_CHECKPOINT, CONDITION_LABELS, DISCLAIMER } from "@/lib/safety";
import { needsClinicianReview, needsStrongReview } from "@/lib/rules";
import type { Ctx } from "./store";
import { Logo } from "./ui";

const DEFAULT: Profile = {
  age: 30, sex: "male", heightCm: 170, weightKg: 70, activity: "light", goal: "maintain", diet: "any",
  allergies: [], conditions: [], clinicianStatus: "not_yet", clinicianNotes: "",
  mealsPerDay: 3, sleepHours: 7, usualWater: 6, typicalDay: "",
};
const SAMPLE: Profile = { ...DEFAULT, age: 45, sex: "female", heightCm: 158, weightKg: 68, activity: "light", conditions: ["hypertension"], typicalDay: "2 rotis, daal and chai for breakfast, rice and chicken curry for lunch" };

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const STEPS = ["goal", "body", "life", "habits", "health", "review"] as const;

function Opt({ on, em, title, desc, onClick }: { on: boolean; em: string; title: string; desc?: string; onClick: () => void }) {
  return <button type="button" className={`opt ${on ? "on" : ""}`} onClick={onClick}><span className="em">{em}</span><b>{title}</b>{desc && <span className="d">{desc}</span>}</button>;
}
function Slider({ label, unit, v, min, max, step = 1, onChange }: { label: string; unit: string; v: number; min: number; max: number; step?: number; onChange: (n: number) => void }) {
  return (
    <div className="card">
      <label style={{ margin: 0 }}>{label}</label>
      <div className="bigval">{v}<small> {unit}</small></div>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => onChange(Number(e.target.value))} />
      <div className="row between muted"><span>{min}</span><span>{max}</span></div>
    </div>
  );
}
function Stepper({ v, min, max, onChange }: { v: number; min: number; max: number; onChange: (n: number) => void }) {
  return <div className="stepper"><button type="button" aria-label="less" onClick={() => onChange(Math.max(min, v - 1))}>−</button><div className="n">{v}</div><button type="button" aria-label="more" onClick={() => onChange(Math.min(max, v + 1))}>+</button></div>;
}

export default function Onboarding({ ctx }: { ctx: Ctx }) {
  const { s, update, go } = ctx;
  const [i, setI] = useState(0);
  const [p, setP] = useState<Profile>(s.profile ?? DEFAULT);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const [est, setEst] = useState<any>(null);
  const [baseline, setBaseline] = useState<any>(null);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((o) => ({ ...o, [k]: v }));
  const step = STEPS[i];

  async function next() {
    setErrs([]);
    if (step === "health") {
      setBusy(true);
      try {
        const r = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
        const j = await r.json();
        if (!r.ok) { setErrs(j.errors ?? [j.error ?? "Something went wrong"]); setBusy(false); return; }
        setEst(j.estimate);
        if (p.typicalDay.trim()) {
          const m = await fetch("/api/meal/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: p.typicalDay, allergies: p.allergies }) });
          if (m.ok) setBaseline(await m.json());
        }
      } catch { setErrs(["Network problem. Please try again."]); setBusy(false); return; }
      setBusy(false);
    }
    setI(i + 1);
  }

  async function generate() {
    setBusy(true); setErrs([]);
    try {
      const r = await fetch("/api/plan/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
      const j = await r.json();
      if (!r.ok) { setErrs(j.errors ?? [j.error ?? "Could not generate plan"]); setBusy(false); return; }
      update({ profile: p, estimate: j.estimate, plan: j.plan, summary: j.summary, day: 1, meals: [], checkins: [], readings: [], hydration: {} });
      go("home");
    } catch { setErrs(["Network problem. Please try again."]); setBusy(false); }
  }

  if (busy && step === "review") return <div className="wiz"><div className="loading fade"><div className="spin" /><h2>Building your 30-day plan…</h2><p className="muted">Balancing Sehri &amp; Iftar around your goals, foods and routine.</p></div></div>;

  const canNext = step !== "review";
  return (
    <div className="wiz">
      <div className="wiz-top">
        <div className="row between"><div className="brand"><span className="logo"><Logo /></span>Ramadan Sync</div><span className="muted">Question {i + 1} of {STEPS.length}</span></div>
        <div className="wiz-bar"><div style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
      </div>

      <div className="wiz-body fade" key={step}>
        {step === "goal" && <>
          <h2 className="wiz-q">What would you like from this Ramadan?</h2>
          <p className="muted">We use this to set a gentle, realistic daily target.</p>
          <div className="opts">
            <Opt on={p.goal === "maintain"} em="⚖️" title="Stay balanced" desc="Maintain weight, steady energy" onClick={() => set("goal", "maintain")} />
            <Opt on={p.goal === "lose"} em="🌿" title="Gentle weight loss" desc="Small, safe calorie reduction" onClick={() => set("goal", "lose")} />
            <Opt on={p.goal === "gain"} em="💪" title="Gentle weight gain" desc="Small, steady increase" onClick={() => set("goal", "gain")} />
          </div>
          <div className="quick"><button type="button" onClick={() => { setP(SAMPLE); setI(1); }}>✨ Try a synthetic demo profile</button></div>
        </>}

        {step === "body" && <>
          <h2 className="wiz-q">Tell us about your body</h2>
          <p className="muted">Used only for an energy <i>estimate</i>. Nothing leaves this device except what's needed for the AI.</p>
          <div className="opts two">
            <Opt on={p.sex === "male"} em="👨" title="Male" onClick={() => set("sex", "male")} />
            <Opt on={p.sex === "female"} em="👩" title="Female" onClick={() => set("sex", "female")} />
          </div>
          <div style={{ height: 14 }} />
          <Slider label="Age" unit="years" v={p.age} min={18} max={90} onChange={(n) => set("age", n)} />
          <Slider label="Height" unit="cm" v={p.heightCm} min={130} max={210} onChange={(n) => set("heightCm", n)} />
          <Slider label="Weight" unit="kg" v={p.weightKg} min={35} max={200} onChange={(n) => set("weightKg", n)} />
        </>}

        {step === "life" && <>
          <h2 className="wiz-q">How active is your day?</h2>
          <div className="opts">
            <Opt on={p.activity === "low"} em="🪑" title="Mostly sitting" desc="Desk work, little walking" onClick={() => set("activity", "low")} />
            <Opt on={p.activity === "light"} em="🚶" title="Lightly active" desc="Some walking, errands, chores" onClick={() => set("activity", "light")} />
            <Opt on={p.activity === "moderate"} em="🏃" title="Moderately active" desc="On your feet or exercise most days" onClick={() => set("activity", "moderate")} />
            <Opt on={p.activity === "high"} em="🏋️" title="Very active" desc="Physical job or intense training" onClick={() => set("activity", "high")} />
          </div>
          <h3 style={{ marginTop: 22 }}>Food preferences</h3>
          <div className="opts two"><Opt on={p.diet === "any"} em="🍛" title="I eat everything" onClick={() => set("diet", "any")} /><Opt on={p.diet === "vegetarian"} em="🥗" title="Vegetarian" onClick={() => set("diet", "vegetarian")} /></div>
          <h3 style={{ marginTop: 22 }}>Any allergies or exclusions? <span className="muted">(optional)</span></h3>
          <div className="chips">{[["dairy", "🥛 Dairy"], ["gluten", "🌾 Gluten"], ["nuts", "🥜 Nuts"], ["egg", "🥚 Egg"]].map(([k, l]) => <button type="button" key={k} className={`chip ${p.allergies.includes(k) ? "on" : ""}`} onClick={() => set("allergies", toggle(p.allergies, k))}>{l}</button>)}</div>
          <p className="muted" style={{ marginTop: 10 }}>We never silently ignore these. Excluded foods are filtered out of your plan.</p>
        </>}

        {step === "habits" && <>
          <h2 className="wiz-q">Your usual routine</h2>
          <p className="muted">Before Ramadan. A rough idea is enough; skip anything you're unsure about.</p>
          <div className="card"><label style={{ margin: 0 }}>Meals per day</label><Stepper v={p.mealsPerDay} min={1} max={6} onChange={(n) => set("mealsPerDay", n)} /></div>
          <Slider label="Usual sleep" unit="hours" v={p.sleepHours} min={3} max={11} step={0.5} onChange={(n) => set("sleepHours", n)} />
          <div className="card"><label style={{ margin: 0 }}>Glasses of water per day <span className="muted">(optional)</span></label><Stepper v={p.usualWater} min={0} max={20} onChange={(n) => set("usualWater", n)} /></div>
          <div className="card"><label style={{ margin: "0 0 6px" }}>Describe a typical day of eating <span className="muted">(optional)</span></label>
            <textarea rows={3} value={p.typicalDay} onChange={(e) => set("typicalDay", e.target.value)} placeholder="e.g. 2 rotis with daal and chai, rice and chicken curry…" />
            <div className="quick"><button type="button" onClick={() => set("typicalDay", "2 parathas with chai, rice and chicken curry, samosa")}>Example 1</button><button type="button" onClick={() => set("typicalDay", "oats with banana, 2 rotis with sabzi and dahi")}>Example 2</button></div>
            <p className="muted" style={{ marginTop: 8 }}>We'll turn this into a rough baseline, marked as low confidence.</p></div>
        </>}

        {step === "health" && <>
          <h2 className="wiz-q">Anything about your health we should know?</h2>
          <p className="muted">Optional. This only routes you to the right education and clinician guidance. Never share IDs or passwords.</p>
          <div className="chips">{Object.keys(CONDITION_LABELS).map((c) => <button type="button" key={c} className={`chip ${p.conditions.includes(c) ? "on" : ""}`} onClick={() => set("conditions", toggle(p.conditions, c))}>{CONDITION_LABELS[c]}</button>)}</div>
          {p.conditions.includes("diabetes") && <div className="card" style={{ marginTop: 14 }}><label style={{ margin: 0 }}>Diabetes type <span className="muted">(optional)</span></label>
            <div className="opts three"><Opt on={p.diabetesType === "type1"} em="" title="Type 1" onClick={() => set("diabetesType", "type1")} /><Opt on={p.diabetesType === "type2"} em="" title="Type 2" onClick={() => set("diabetesType", "type2")} /><Opt on={!p.diabetesType || p.diabetesType === "unsure"} em="" title="Not sure" onClick={() => set("diabetesType", "unsure")} /></div></div>}
          {needsClinicianReview(p) ? <div className="warn" style={{ marginTop: 16 }}><b>Clinician checkpoint.</b> {CLINICIAN_CHECKPOINT}{needsStrongReview(p) && " For your situation we show general meal ideas only."}</div>
            : <p className="muted" style={{ marginTop: 16 }}>None? Great. Just tap Continue.</p>}
        </>}

        {step === "review" && est && <>
          <h2 className="wiz-q">Here's your starting point</h2>
          <p className="muted">Please check these. You can go back and fix anything before we build your plan.</p>
          <div className="grid">
            <div className="stat"><b>{est.low}–{est.high}</b><span>daily kcal target (estimate)</span></div>
            <div className="stat"><b>{est.proteinLow}–{est.proteinHigh} g</b><span>protein range</span></div>
            <div className="stat"><b>{est.bmr}</b><span>resting energy (Mifflin-St Jeor)</span></div>
            <div className="stat"><b>{est.tdee}</b><span>estimated daily energy use</span></div>
          </div>
          <div className="card" style={{ marginTop: 14 }}>
            <p><span className="pill">{p.goal}</span><span className="pill">{p.age} yrs</span><span className="pill">{p.heightCm} cm</span><span className="pill">{p.weightKg} kg</span><span className="pill">{p.activity} activity</span>{p.allergies.map((a) => <span key={a} className="pill">no {a}</span>)}{p.conditions.map((c) => <span key={c} className="pill">{CONDITION_LABELS[c]}</span>)}</p>
            {baseline && <p className="muted">Baseline from your typical day: ~{baseline.nutrition.kcal} kcal (low confidence). {baseline.clarification}</p>}
          </div>
          <div className="warn">{DISCLAIMER}</div>
        </>}
        {errs.map((e, k) => <p key={k} className="err">{e}</p>)}
      </div>

      <div className="wiz-foot">
        {i > 0 ? <button type="button" className="ghost" onClick={() => setI(i - 1)}>Back</button> : <button type="button" className="ghost" onClick={() => go(s.profile ? "home" : "welcome")}>Cancel</button>}
        {canNext ? <button type="button" className="big" disabled={busy} onClick={next}>{busy ? "Checking…" : "Continue"}</button>
          : <button type="button" className="gold big" disabled={busy} onClick={generate}>Generate my 30-day plan ✨</button>}
      </div>
    </div>
  );
}
