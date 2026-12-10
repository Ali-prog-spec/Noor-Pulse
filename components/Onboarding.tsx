"use client";
import { useState } from "react";
import type { Profile } from "@/lib/types";
import { CLINICIAN_CHECKPOINT, CONDITION_LABELS, DISCLAIMER } from "@/lib/safety";
import { needsClinicianReview, needsStrongReview } from "@/lib/rules";
import type { Ctx } from "./store";
import { Logo, ThemeToggle } from "./ui";
import { Card3D, ScrollFlow } from "./Motion";

const DEFAULT: Profile = {
  age: 30, sex: "male", heightCm: 170, weightKg: 70, activity: "light", goal: "maintain", diet: "any",
  allergies: [], conditions: [], clinicianStatus: "not_yet", clinicianNotes: "",
  mealsPerDay: 3, sleepHours: 7, usualWater: 6, typicalDay: "",
};
const SAMPLE: Profile = { ...DEFAULT, age: 45, sex: "female", heightCm: 158, weightKg: 68, activity: "light", conditions: ["hypertension"], typicalDay: "2 rotis, daal and chai for breakfast, rice and chicken curry for lunch" };

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const STEPS = ["goal", "body", "life", "habits", "health", "review"] as const;
const STEP_LABELS: Record<(typeof STEPS)[number], string> = {
  goal: "Goal",
  body: "Body",
  life: "Lifestyle",
  habits: "Routine",
  health: "Health",
  review: "Review",
};
const FOOD_CHIPS = ["2 rotis", "daal", "paratha", "chai", "rice & chicken curry", "dahi", "sabzi", "dates & fruit chaat"];

function Opt({ on, em, title, desc, onClick }: { on: boolean; em: string; title: string; desc?: string; onClick: () => void }) {
  return (
    <button type="button" className={`opt ${on ? "on" : ""}`} onClick={onClick}>
      {em && <span className="em">{em}</span>}
      <b>{title}</b>
      {desc && <span className="d">{desc}</span>}
    </button>
  );
}

function Slider({
  label,
  unit,
  v,
  min,
  max,
  step = 1,
  presets,
  onChange,
}: {
  label: string;
  unit: string;
  v: number;
  min: number;
  max: number;
  step?: number;
  presets?: number[];
  onChange: (n: number) => void;
}) {
  return (
    <ScrollFlow>
      <Card3D intensity={6}>
        <div className="row between">
          <label style={{ margin: 0 }}>{label}</label>
          <span className="micro-label">{min}–{max} {unit}</span>
        </div>
        <div className="bigval">{v}<small> {unit}</small></div>
        <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => onChange(Number(e.target.value))} />
        {presets && (
          <div className="quick" style={{ justifyContent: "center", marginTop: 10 }}>
            {presets.map((pv) => (
              <button
                key={pv}
                type="button"
                style={v === pv ? { background: "var(--amber)", color: "#fffaf2" } : undefined}
                onClick={() => onChange(pv)}
              >
                {pv} {unit}
              </button>
            ))}
          </div>
        )}
      </Card3D>
    </ScrollFlow>
  );
}

function Stepper({ v, min, max, onChange }: { v: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="stepper">
      <button type="button" aria-label="less" onClick={() => onChange(Math.max(min, v - 1))}>−</button>
      <div className="n">{v}</div>
      <button type="button" aria-label="more" onClick={() => onChange(Math.min(max, v + 1))}>+</button>
    </div>
  );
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

  // Live resting-energy preview so sliders feel responsive & rewarding
  const liveBmr = Math.round(10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : -161));

  function addFoodChip(chip: string) {
    const cur = p.typicalDay.trim();
    if (cur.toLowerCase().includes(chip.toLowerCase())) return;
    set("typicalDay", cur ? `${cur}, ${chip}` : chip);
  }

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

  if (busy && step === "review") {
    return (
      <div className="wiz">
        <div className="loading fade">
          <div className="spin" />
          <h2>Crafting your 30-day Noor Pulse plan…</h2>
          <p className="muted">Balancing Sehri &amp; Iftar around your goals, foods and routine.</p>
        </div>
      </div>
    );
  }

  const canNext = step !== "review";
  return (
    <div className="wiz">
      <div className="wiz-top">
        <div className="row between">
          <div className="brand"><span className="logo"><Logo /></span>Noor Pulse</div>
          <div className="row" style={{ gap: 10 }}>
            <ThemeToggle theme={s.theme} onToggle={() => update({ theme: s.theme === "dark" ? "light" : "dark" })} />
            <span className="muted">Step {i + 1} / {STEPS.length}</span>
          </div>
        </div>
        <div className="wiz-bar"><div style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="step-pills">
          {STEPS.map((st, idx) => (
            <button
              key={st}
              type="button"
              disabled={idx > i}
              onClick={() => idx < i && setI(idx)}
              style={{ border: 0, boxShadow: "none", cursor: idx < i ? "pointer" : "default" }}
              className={`step-pill ${idx === i ? "cur" : idx < i ? "done" : ""}`}
            >
              {idx < i ? "✓ " : ""}{STEP_LABELS[st]}
            </button>
          ))}
        </div>
      </div>

      <div className="wiz-body fade" key={step}>
        {step === "goal" && <>
          <span className="micro-label">01 · YOUR INTENTION</span>
          <h2 className="wiz-q">What would you like from this Ramadan?</h2>
          <p className="muted">We use this to set a gentle, realistic daily target.</p>
          <div className="opts">
            <Opt on={p.goal === "maintain"} em="⚖️" title="Stay balanced" desc="Maintain weight, steady energy" onClick={() => set("goal", "maintain")} />
            <Opt on={p.goal === "lose"} em="🌿" title="Gentle weight loss" desc="Small, safe calorie reduction" onClick={() => set("goal", "lose")} />
            <Opt on={p.goal === "gain"} em="💪" title="Gentle weight gain" desc="Small, steady increase" onClick={() => set("goal", "gain")} />
          </div>
          <div className="quick" style={{ marginTop: 14 }}>
            <button type="button" onClick={() => { setP(SAMPLE); setI(1); }}>✨ Try a synthetic demo profile</button>
          </div>
        </>}

        {step === "body" && <>
          <div className="row between">
            <div>
              <span className="micro-label">02 · BODY BASELINE</span>
              <h2 className="wiz-q">Tell us about your body</h2>
            </div>
            <span className="pill amber">~{liveBmr} kcal resting</span>
          </div>
          <p className="muted">Used only for an energy <i>estimate</i>. Tap a quick preset or drag the sliders.</p>
          <div className="opts two">
            <Opt on={p.sex === "male"} em="👨" title="Male" onClick={() => set("sex", "male")} />
            <Opt on={p.sex === "female"} em="👩" title="Female" onClick={() => set("sex", "female")} />
          </div>
          <div style={{ height: 14 }} />
          <Slider label="Age" unit="years" v={p.age} min={18} max={90} presets={[22, 30, 42, 55]} onChange={(n) => set("age", n)} />
          <Slider label="Height" unit="cm" v={p.heightCm} min={130} max={210} presets={[158, 168, 175, 182]} onChange={(n) => set("heightCm", n)} />
          <Slider label="Weight" unit="kg" v={p.weightKg} min={35} max={200} presets={[55, 68, 78, 90]} onChange={(n) => set("weightKg", n)} />
        </>}

        {step === "life" && <>
          <span className="micro-label">03 · MOVEMENT &amp; TASTE</span>
          <h2 className="wiz-q">How active is your day?</h2>
          <div className="opts">
            <Opt on={p.activity === "low"} em="🪑" title="Mostly sitting" desc="Desk work, little walking" onClick={() => set("activity", "low")} />
            <Opt on={p.activity === "light"} em="🚶" title="Lightly active" desc="Some walking, errands, chores" onClick={() => set("activity", "light")} />
            <Opt on={p.activity === "moderate"} em="🏃" title="Moderately active" desc="On your feet or exercise most days" onClick={() => set("activity", "moderate")} />
            <Opt on={p.activity === "high"} em="🏋️" title="Very active" desc="Physical job or intense training" onClick={() => set("activity", "high")} />
          </div>
          <h3 style={{ marginTop: 22 }}>Food preferences</h3>
          <div className="opts two">
            <Opt on={p.diet === "any"} em="🍛" title="I eat everything" onClick={() => set("diet", "any")} />
            <Opt on={p.diet === "vegetarian"} em="🥗" title="Vegetarian" onClick={() => set("diet", "vegetarian")} />
          </div>
          <h3 style={{ marginTop: 22 }}>Any allergies or exclusions? <span className="muted">(optional)</span></h3>
          <div className="chips">
            {[["dairy", "🥛 Dairy"], ["gluten", "🌾 Gluten"], ["nuts", "🥜 Nuts"], ["egg", "🥚 Egg"]].map(([k, l]) => (
              <button type="button" key={k} className={`chip ${p.allergies.includes(k) ? "on" : ""}`} onClick={() => set("allergies", toggle(p.allergies, k))}>{l}</button>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 10 }}>We never silently ignore these. Excluded foods are filtered out of your plan.</p>
        </>}

        {step === "habits" && <>
          <span className="micro-label">04 · DAILY RHYTHM</span>
          <h2 className="wiz-q">Your usual routine</h2>
          <p className="muted">Before Ramadan. A rough idea is enough; skip anything you&apos;re unsure about.</p>
          <ScrollFlow>
            <Card3D intensity={5}>
              <label style={{ margin: 0 }}>Meals per day</label>
              <Stepper v={p.mealsPerDay} min={1} max={6} onChange={(n) => set("mealsPerDay", n)} />
            </Card3D>
          </ScrollFlow>
          <Slider label="Usual sleep" unit="hours" v={p.sleepHours} min={3} max={11} step={0.5} presets={[5.5, 7, 8]} onChange={(n) => set("sleepHours", n)} />
          <ScrollFlow>
            <Card3D intensity={5}>
              <label style={{ margin: 0 }}>Glasses of water per day <span className="muted">(optional)</span></label>
              <Stepper v={p.usualWater} min={0} max={20} onChange={(n) => set("usualWater", n)} />
            </Card3D>
          </ScrollFlow>
          <ScrollFlow>
            <Card3D intensity={5}>
              <label style={{ margin: "0 0 6px" }}>Tap foods you usually eat, or type your own <span className="muted">(optional)</span></label>
              <div className="quick" style={{ marginBottom: 10 }}>
                {FOOD_CHIPS.map((fc) => (
                  <button key={fc} type="button" onClick={() => addFoodChip(fc)}>+ {fc}</button>
                ))}
              </div>
              <textarea rows={3} value={p.typicalDay} onChange={(e) => set("typicalDay", e.target.value)} placeholder="e.g. 2 rotis with daal and chai, rice and chicken curry…" />
              <div className="quick">
                <button type="button" onClick={() => set("typicalDay", "2 parathas with chai, rice and chicken curry, samosa")}>Example 1</button>
                <button type="button" onClick={() => set("typicalDay", "oats with banana, 2 rotis with sabzi and dahi")}>Example 2</button>
                {p.typicalDay && <button type="button" onClick={() => set("typicalDay", "")}>Clear</button>}
              </div>
              <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>We&apos;ll turn this into a rough baseline, marked as low confidence.</p>
            </Card3D>
          </ScrollFlow>
        </>}

        {step === "health" && <>
          <span className="micro-label">05 · CLINICAL SAFETY</span>
          <h2 className="wiz-q">Anything about your health we should know?</h2>
          <p className="muted">Optional. This only routes you to the right education and clinician guidance. Never share IDs or passwords.</p>
          <div className="chips">
            {Object.keys(CONDITION_LABELS).map((c) => (
              <button type="button" key={c} className={`chip ${p.conditions.includes(c) ? "on" : ""}`} onClick={() => set("conditions", toggle(p.conditions, c))}>
                {CONDITION_LABELS[c]}
              </button>
            ))}
          </div>
          {p.conditions.includes("diabetes") && (
            <Card3D intensity={5} style={{ marginTop: 14 }}>
              <label style={{ margin: 0 }}>Diabetes type <span className="muted">(optional)</span></label>
              <div className="opts three">
                <Opt on={p.diabetesType === "type1"} em="" title="Type 1" onClick={() => set("diabetesType", "type1")} />
                <Opt on={p.diabetesType === "type2"} em="" title="Type 2" onClick={() => set("diabetesType", "type2")} />
                <Opt on={!p.diabetesType || p.diabetesType === "unsure"} em="" title="Not sure" onClick={() => set("diabetesType", "unsure")} />
              </div>
            </Card3D>
          )}
          {needsClinicianReview(p) ? (
            <div className="warn" style={{ marginTop: 16 }}>
              <b>Clinician checkpoint.</b> {CLINICIAN_CHECKPOINT}
              {needsStrongReview(p) && " For your situation we show general meal ideas only."}
            </div>
          ) : (
            <p className="muted" style={{ marginTop: 16 }}>None? Great. Tap Continue to preview your plan.</p>
          )}
        </>}

        {step === "review" && est && <>
          <span className="micro-label">06 · READY TO BEGIN</span>
          <h2 className="wiz-q">Here&apos;s your starting point</h2>
          <p className="muted">Please check these. You can go back and fix anything before we build your plan.</p>
          <Card3D dark intensity={7} style={{ marginBottom: 14 }}>
            <div className="grid">
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#ffe6b8" }}>{est.low}–{est.high}</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>daily kcal target (estimate)</span>
              </div>
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#ff9e1b" }}>{est.proteinLow}–{est.proteinHigh} g</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>protein range</span>
              </div>
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#fffaf2" }}>{est.bmr}</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>resting energy (Mifflin-St Jeor)</span>
              </div>
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#fffaf2" }}>{est.tdee}</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>estimated daily energy use</span>
              </div>
            </div>
          </Card3D>
          <Card3D intensity={5}>
            <p>
              <span className="pill amber">{p.goal}</span>
              <span className="pill">{p.age} yrs</span>
              <span className="pill">{p.heightCm} cm</span>
              <span className="pill">{p.weightKg} kg</span>
              <span className="pill">{p.activity} activity</span>
              {p.allergies.map((a) => <span key={a} className="pill">no {a}</span>)}
              {p.conditions.map((c) => <span key={c} className="pill">{CONDITION_LABELS[c]}</span>)}
            </p>
            {baseline && <p className="muted" style={{ marginBottom: 0 }}>Baseline from your typical day: ~{baseline.nutrition.kcal} kcal (low confidence). {baseline.clarification}</p>}
          </Card3D>
          <div className="warn">{DISCLAIMER}</div>
        </>}
        {errs.map((e, k) => <p key={k} className="err">{e}</p>)}
      </div>

      <div className="wiz-foot">
        {i > 0 ? (
          <button type="button" className="ghost" onClick={() => setI(i - 1)}>Back</button>
        ) : (
          <button type="button" className="ghost" onClick={() => go(s.profile ? "home" : "welcome")}>Cancel</button>
        )}
        {canNext ? (
          <button type="button" className="big" disabled={busy} onClick={next}>{busy ? "Checking…" : "Continue →"}</button>
        ) : (
          <button type="button" className="gold big" disabled={busy} onClick={generate}>Generate my 30-day plan ✨</button>
        )}
      </div>
    </div>
  );
}
