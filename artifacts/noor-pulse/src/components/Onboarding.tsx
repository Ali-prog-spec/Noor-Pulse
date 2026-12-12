"use client";
import { useEffect, useRef, useState } from "react";
import type { AllergyItem, ConditionItem, MealItem, Profile } from "@/lib/types";
import { foodById } from "@/lib/foods";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { CLINICIAN_CHECKPOINT, CONDITION_LABELS, DISCLAIMER, GROUP_LABELS, STRONG_REVIEW_GROUPS } from "@/lib/safety";
import { allergenSet, allergyHits, needsClinicianReview, needsStrongReview, nutrition } from "@/lib/rules";
import { isoDate } from "@/lib/ramadan";
import { periodEnabled } from "@/lib/period";
import type { Ctx } from "./store";
import { Logo, StepBtn, ThemeToggle, decimals } from "./ui";
import { Card3D, ScrollFlow } from "./Motion";
import { useLocale, useT } from "./LocaleContext";
import { VoiceSection, useVoice, type VoiceLang } from "./Voice";
import { parseVoiceProfile } from "@/lib/voiceProfile";

const DEFAULT: Profile = {
  age: 30, sex: "male", heightCm: 170, weightKg: 70, activity: "light", goal: "maintain", diet: "any",
  allergies: [], customAllergies: [], customConditions: [], conditions: [], clinicianStatus: "not_yet", clinicianNotes: "",
  mealsPerDay: 3, sleepHours: 7, usualWater: 6, typicalDay: "", usualFoods: [],
};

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
// The fruit that is in season in Pakistan this month (a plain "fruit" is this, separate from fruit chaat).
const SEASON_FRUIT = (() => { const m = new Date().getMonth() + 1; return m === 12 || m <= 2 ? "orange" : m <= 5 ? "melon" : m <= 8 ? "mango" : "apple"; })();
const FOOD_CHIPS: { label: string; items: MealItem[] }[] = [
  { label: "2 rotis", items: [{ foodId: "roti", qty: 2 }] },
  { label: "daal", items: [{ foodId: "daal", qty: 1 }] },
  { label: "paratha", items: [{ foodId: "paratha", qty: 1 }] },
  { label: "chai", items: [{ foodId: "chai", qty: 1 }] },
  { label: "rice & chicken curry", items: [{ foodId: "rice", qty: 1 }, { foodId: "chicken_karahi", qty: 1 }] },
  { label: "dahi", items: [{ foodId: "dahi", qty: 1 }] },
  { label: "sabzi", items: [{ foodId: "sabzi", qty: 1 }] },
  { label: "seasonal fruit", items: [{ foodId: SEASON_FRUIT, qty: 1 }] },
  { label: "dates & fruit chaat", items: [{ foodId: "dates", qty: 3 }, { foodId: "fruit_chaat", qty: 1 }] },
];

function Opt({ on, em, title, desc, onClick }: { on: boolean; em: string; title: string; desc?: string; onClick: () => void }) {
  const t = useT();
  return (
    <button type="button" className={`opt ${on ? "on" : ""}`} onClick={onClick}>
      {em && <span className="em">{em}</span>}
      <b>{t(title)}</b>
      {desc && <span className="d">{t(desc)}</span>}
    </button>
  );
}

type Alt = { unit: string; to: (v: number) => number; from: (n: number) => number; min: number; max: number; hardMin: number; hardMax: number; presets: number[]; fmt?: (n: number) => string };
// Height can be shown in cm or inches; the profile always stores centimetres.
const IN_ALT: Alt = {
  unit: "in", to: (cm) => Math.round(cm / 2.54), from: (n) => Math.round(n * 2.54 * 10) / 10,
  min: 51, max: 83, hardMin: 47, hardMax: 87, presets: [62, 66, 69, 72],
  fmt: (n) => `${Math.floor(n / 12)}′ ${Math.round(n % 12)}″`,
};

function Slider({
  label,
  unit,
  v,
  min,
  max,
  step = 1,
  presets,
  hardMin,
  hardMax,
  alt,
  onChange,
}: {
  label: string;
  unit: string;
  v: number;
  min: number;
  max: number;
  step?: number;
  presets?: number[];
  hardMin?: number; // lowest value you may type (slider only spans min..max)
  hardMax?: number;
  alt?: Alt; // optional second unit (height: inches)
  onChange: (n: number) => void;
}) {
  const t = useT();
  const [useAlt, setUseAlt] = useState(() => { try { return !!alt && localStorage.getItem("noor-height-unit") === "in"; } catch { return false; } });
  const A = useAlt && alt ? alt : null;
  const u = t(A ? A.unit : unit);
  const lo = A ? A.hardMin : hardMin ?? min, hi = A ? A.hardMax : hardMax ?? max;
  const sMin = A ? A.min : min, sMax = A ? A.max : max, sStep = A ? 1 : step;
  const shown = A ? A.to(v) : v; // value in the unit being displayed
  const out = (n: number) => onChange(A ? A.from(n) : n);
  const [text, setText] = useState(String(shown));
  // Keep the box in sync when the slider / presets / unit change the value.
  useEffect(() => { if (parseFloat(text) !== shown) setText(String(shown)); }, [shown, useAlt]); // eslint-disable-line react-hooks/exhaustive-deps
  const parse = (x: string) => { const n = parseFloat(x.replace(",", ".")); return Number.isFinite(n) ? Math.round(n * 10) / 10 : NaN; };
  const typed = (x: string) => {
    if (!/^\d{0,3}([.,]\d{0,1})?$/.test(x)) return; // digits only, one optional decimal
    setText(x);
    const n = parse(x);
    if (Number.isFinite(n) && n >= lo && n <= hi) out(n); // slider follows as soon as the number is valid
  };
  const commit = () => {
    const n = parse(text);
    const fixed = Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : shown; // clamp out-of-range / empty input
    setText(String(fixed));
    out(fixed);
  };
  const bump = (dir: 1 | -1) => {
    const d = Math.max(decimals(sStep), decimals(shown));
    const next = Math.min(hi, Math.max(lo, Number((shown + dir * sStep).toFixed(d))));
    setText(String(next));
    out(next);
  };
  const pickUnit = (inch: boolean) => { setUseAlt(inch); try { localStorage.setItem("noor-height-unit", inch ? "in" : "cm"); } catch {} };
  const presetList = A ? A.presets : presets;
  return (
    <ScrollFlow>
      <Card3D intensity={6}>
        <div className="row between">
          <label style={{ margin: 0 }}>{t(label)}</label>
          <span className="micro-label">{lo}–{hi} {u}</span>
        </div>
        {alt && (
          <div className="unit-switch" role="group" aria-label={t("Unit")}>
            <button type="button" className={!A ? "on" : ""} onClick={() => pickUnit(false)}>{t(unit)}</button>
            <button type="button" className={A ? "on" : ""} onClick={() => pickUnit(true)}>{t(alt.unit)}</button>
          </div>
        )}
        <div className="bigval-row">
          <StepBtn dir={-1} onStep={bump} label={t("Decrease")} disabled={shown <= lo} />
          <div className="bigval">
            <input
              className="bigval-input"
              type="text"
              inputMode="decimal"
              value={text}
              aria-label={`${t(label)} (${u})`}
              onChange={(e) => typed(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); (e.target as HTMLInputElement).blur(); } else if (e.key === "ArrowUp") { e.preventDefault(); bump(1); } else if (e.key === "ArrowDown") { e.preventDefault(); bump(-1); } }}
            />
            <small> {u}</small>
          </div>
          <StepBtn dir={1} onStep={bump} label={t("Increase")} disabled={shown >= hi} />
        </div>
        {A?.fmt && <p className="muted" style={{ margin: "0 0 4px", textAlign: "center", fontWeight: 600 }}>{A.fmt(shown)} · {v} {t(unit)}</p>}
        {!A && alt && <p className="muted" style={{ margin: "0 0 4px", textAlign: "center", fontWeight: 600 }}>{alt.fmt?.(alt.to(v))} · {alt.to(v)} {t(alt.unit)}</p>}
        <input type="range" min={sMin} max={sMax} step={sStep} value={Math.min(sMax, Math.max(sMin, shown))} onChange={(e) => out(Number(e.target.value))} />
        <p className="muted" style={{ margin: "4px 0 0", textAlign: "center", fontSize: ".74rem" }}>{t("Drag the slider, tap + / −, or type the number")}</p>
        {presetList && (
          <div className="quick" style={{ justifyContent: "center", marginTop: 10 }}>
            {presetList.map((pv) => (
              <button
                key={pv}
                type="button"
                style={shown === pv ? { background: "var(--amber)", color: "#fffaf2" } : undefined}
                onClick={() => out(pv)}
              >
                {pv} {u}
              </button>
            ))}
          </div>
        )}
      </Card3D>
    </ScrollFlow>
  );
}

function Stepper({ v, min, max, onChange }: { v: number; min: number; max: number; onChange: (n: number) => void }) {
  const t = useT();
  return (
    <div className="stepper">
      <StepBtn dir={-1} label={t("less")} disabled={v <= min} onStep={() => onChange(Math.max(min, v - 1))} />
      <div className="n">{v}</div>
      <StepBtn dir={1} label={t("more")} disabled={v >= max} onStep={() => onChange(Math.min(max, v + 1))} />
    </div>
  );
}

/** "Tell Noor about yourself": speak (or type) one sentence, see what was understood in cards, then apply. Rules only: no AI tokens. */
function VoiceIntro({ p, onApply }: { p: Profile; onApply: (patch: Partial<Profile>) => void }) {
  const t = useT(), locale = useLocale();
  const [lang, setLang] = useState<VoiceLang>(locale === "ur" ? "ur-PK" : "en-IN");
  const [text, setText] = useState("");
  const [applied, setApplied] = useState(false);
  const v = useVoice(lang, (x) => { setText(x); setApplied(false); });
  const res = text.trim() ? parseVoiceProfile(text) : null;
  const nothing = res && res.heard.length === 0;
  return (
    <Card3D intensity={5} className="voice-card" style={{ marginBottom: 18 }}>
      <div className="row between" style={{ alignItems: "flex-start", gap: 12 }}>
        <div>
          <span className="micro-label">{t("FASTEST WAY")}</span>
          <h3 style={{ margin: "4px 0 2px" }}>🎤 {t("Tell Noor about your body")}</h3>
          <p className="muted" style={{ margin: 0 }}>{t("Say your age, weight, height and goal and we'll fill them in. Allergies, health and foods have their own mic later.")}</p>
        </div>
        <select aria-label={t("Voice language")} value={lang} onChange={(e) => setLang(e.target.value as VoiceLang)} disabled={v.listening} style={{ width: "auto", padding: "8px 10px" }}>
          <option value="en-IN">English</option>
          <option value="ur-PK">اردو</option>
        </select>
      </div>
      <div className="voice-example">“{t("I'm a 29 year old woman, 62 kg, 5 feet 4, and I want to lose weight.")}”</div>
      <div className="voice-stage">
        <button type="button" className={`voice-big ${v.listening ? "listening" : ""}`} onClick={v.toggle} aria-label={v.listening ? t("Listening… tap to stop") : t("Speak")}>{v.listening ? "⏹" : "🎤"}</button>
        <div className="voice-status">
          {v.listening ? <><span className="voice-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span><b>{t("Listening… tap to stop")}</b></> : <b>{t("Tap the mic and speak")}</b>}
          <span className="muted">{t("Works in Chrome and Edge. Nothing is recorded or sent to the AI.")}</span>
        </div>
      </div>
      {v.error && <p className="voice-err" role="status">{v.error}</p>}
      <label htmlFor="voice-text" style={{ marginTop: 12 }}>{t("What we heard (you can edit it)")}</label>
      <textarea id="voice-text" rows={2} value={text} onChange={(e) => { setText(e.target.value); setApplied(false); }} placeholder={t("Your words appear here, or type them")} />
      {res && res.heard.length > 0 && (
        <div className="voice-heard" aria-live="polite">
          {res.heard.map((h) => (
            <span key={h.key} className="voice-chip"><span aria-hidden="true">{h.icon}</span><small>{t(h.label)}</small><b>{t(h.value)}</b></span>
          ))}
        </div>
      )}
      {nothing && <p className="muted" role="status">{t("We couldn't pick out any details yet. Try saying your age, weight, height and goal.")}</p>}
      <div className="row" style={{ gap: 10, marginTop: 12, flexWrap: "wrap" }}>
        <button type="button" className="gold" disabled={!res || nothing || applied} onClick={() => { if (res) { onApply(res.patch); setApplied(true); } }}>
          {applied ? `✓ ${t("Filled in")}` : t("Fill in my details")}
        </button>
        {text && <button type="button" className="ghost" onClick={() => { setText(""); setApplied(false); }}>{t("Clear")}</button>}
      </div>
      {applied && <p className="muted" role="status" style={{ marginBottom: 0 }}>{t("Done. Check the next steps and adjust anything that isn't right.")}</p>}
    </Card3D>
  );
}

export default function Onboarding({ ctx }: { ctx: Ctx }) {
  const { s, update, go } = ctx;
  const t = useT();
  const [i, setI] = useState(0);
  const [p, setP] = useState<Profile>(s.profile ?? DEFAULT);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const locale = useLocale();
  const [allergyText, setAllergyText] = useState("");
  const [allergyBusy, setAllergyBusy] = useState(false);
  const [allergyMsg, setAllergyMsg] = useState("");
  const [est, setEst] = useState<any>(null);
  const [condText, setCondText] = useState("");
  const [condBusy, setCondBusy] = useState(false);
  const [condMsg, setCondMsg] = useState("");
  const [foodText, setFoodText] = useState("");
  const [foodBusy, setFoodBusy] = useState(false);
  const [foodMsg, setFoodMsg] = useState("");
  const [waterUnit, setWaterUnit] = useState<"glasses" | "liters">("glasses");
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((o) => ({ ...o, [k]: v }));
  const step = STEPS[i];
  const applyVoice = (patch: Partial<Profile>) => setP((o) => ({ ...o, ...patch }));

  // Live resting-energy preview so sliders feel responsive & rewarding
  const liveBmr = Math.round(10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : p.sex === "other" ? -78 : -161));

  const usual = p.usualFoods ?? [];
  const setUsual = (items: MealItem[]) => setP((o) => ({ ...o, usualFoods: items }));
  const mergeFoods = (cur: MealItem[], add: MealItem[]) => {
    const out = cur.map((x) => ({ ...x }));
    for (const a of add) { const ex = out.find((x) => x.foodId === a.foodId); if (ex) ex.qty = Math.min(20, ex.qty + a.qty); else out.push({ ...a }); }
    return out;
  };
  const chipOn = (items: MealItem[]) => items.every((i) => usual.some((u) => u.foodId === i.foodId));
  function toggleFoodChip(items: MealItem[]) {
    if (chipOn(items)) setUsual(usual.filter((u) => !items.some((i) => i.foodId === u.foodId)));
    else setUsual(mergeFoods(usual, items.filter((i) => !usual.some((u) => u.foodId === i.foodId))));
  }
  async function addFoodsWithAI(said?: string) {
    const text = (said ?? foodText).trim();
    if (!text) return;
    setFoodBusy(true); setFoodMsg("");
    try {
      const r = await fetch("/api/meal/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, allergies: allergenSet(p).tags, allergyKeywords: allergenSet(p).keywords, allergyFoodIds: allergenSet(p).foodIds }) });
      const j = await r.json();
      if (!r.ok) { setFoodMsg(t(j.error ?? "Could not read that. Please try again.")); return; }
      if (j.items?.length) setUsual(mergeFoods(usual, j.items));
      if (!j.items?.length) setFoodMsg(t("We couldn't recognise those foods. Please add items manually from the catalogue."));
      else if (j.unknown?.length) setFoodMsg(t("We couldn't find: {list}. Please pick the closest food or skip it.", { list: j.unknown.join(", ") }));
      else { setFoodText(""); setFoodMsg(j.source === "groq" ? t("Added with AI. Please check the cards below.") : t("Added. Please check the cards below.")); }
      if (j.items?.length && j.unknown?.length) setFoodText("");
    } catch { setFoodMsg(t("Network problem. Please try again.")); }
    finally { setFoodBusy(false); }
  }

  // Allergies without an AI food analysis yet (e.g. added earlier) get analysed automatically.
  const analysed = useRef<Set<string>>(new Set());
  useEffect(() => {
    (p.customAllergies ?? []).filter((c) => !c.foods && !analysed.current.has(c.id)).forEach(async (c) => {
      analysed.current.add(c.id);
      let foods: { id: string; why?: string }[] = [];
      try {
        const r = await fetch("/api/allergies/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: c.name }) });
        const j = await r.json();
        const m = (j.allergies ?? []).find((a: AllergyItem) => a.id === c.id || a.name.toLowerCase() === c.name.toLowerCase()) ?? j.allergies?.[0];
        foods = m?.foods ?? [];
      } catch {}
      setP((o) => ({ ...o, customAllergies: (o.customAllergies ?? []).map((x) => (x.id === c.id ? { ...x, foods } : x)) }));
    });
  }, [p.customAllergies]);
  const allowFood = (allergyId: string, foodId: string) =>
    setP((o) => ({ ...o, customAllergies: (o.customAllergies ?? []).map((x) => (x.id === allergyId ? { ...x, foods: (x.foods ?? []).filter((f) => f.id !== foodId) } : x)) }));

  async function analyseConditions(said?: string) {
    const text = (said ?? condText).trim();
    if (!text) return;
    setCondBusy(true); setCondMsg("");
    try {
      const r = await fetch("/api/conditions/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const j = await r.json();
      if (!r.ok) { setCondMsg(t(j.error ?? "Could not read that. Please try again.")); return; }
      const found: ConditionItem[] = j.conditions ?? [];
      if (!found.length) { setCondMsg(t("We couldn't find a health condition in that. Describe the condition or its medical name; please don't list medicines.")); return; }
      setP((o) => {
        const cur = o.customConditions ?? [];
        let conds = o.conditions;
        const add: ConditionItem[] = [];
        for (const f of found) {
          if (cur.some((c) => c.id === f.id)) continue;
          // Switch on the matching built-in pathway (e.g. BP log, glucose log) when the AI recognises one.
          if (f.canonical && !conds.includes(f.canonical)) { conds = [...conds, f.canonical]; add.push({ ...f, addedCanonical: true }); }
          else add.push(f);
        }
        return { ...o, conditions: conds, customConditions: [...cur, ...add].slice(0, 10) };
      });
      setCondText("");
      setCondMsg(j.source === "groq" ? t("Added with AI. Please check the cards below.") : t("Added. Please check the cards below."));
    } catch { setCondMsg(t("Network problem. Please try again.")); }
    finally { setCondBusy(false); }
  }
  const removeCondition = (id: string) =>
    setP((o) => {
      const c = (o.customConditions ?? []).find((x) => x.id === id);
      return { ...o, customConditions: (o.customConditions ?? []).filter((x) => x.id !== id), conditions: c?.addedCanonical && c.canonical ? o.conditions.filter((x) => x !== c.canonical) : o.conditions };
    });

  async function extractAllergies(said?: string) {
    const text = (said ?? allergyText).trim();
    if (!text) return;
    setAllergyBusy(true); setAllergyMsg("");
    try {
      const r = await fetch("/api/allergies/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const j = await r.json();
      if (!r.ok) { setAllergyMsg(t(j.error ?? "Could not read that. Please try again.")); return; }
      const found: AllergyItem[] = j.allergies ?? [];
      if (!found.length) { setAllergyMsg(t("We couldn't find any specific allergies in that. Try naming the foods, e.g. “peanuts, shellfish”.")); return; }
      setP((o) => {
        const cur = o.customAllergies ?? [];
        return { ...o, customAllergies: [...cur, ...found.filter((f) => !cur.some((c) => c.id === f.id))].slice(0, 12) };
      });
      setAllergyText("");
      setAllergyMsg(j.source === "groq" ? t("Added with AI. Please check the cards below.") : t("Added. Please check the cards below."));
    } catch { setAllergyMsg(t("Network problem. Please try again.")); }
    finally { setAllergyBusy(false); }
  }
  const removeAllergy = (id: string) => setP((o) => ({ ...o, customAllergies: (o.customAllergies ?? []).filter((c) => c.id !== id) }));

  async function next() {
    setErrs([]);
    if (step === "health") {
      setBusy(true);
      try {
        const r = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
        const j = await r.json();
        if (!r.ok) { setErrs(j.errors ?? [j.error ?? "Something went wrong"]); setBusy(false); return; }
        setEst(j.estimate);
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
      update({ profile: p, estimate: j.estimate, plan: j.plan, summary: j.summary, day: 1, startDate: s.startDate ?? isoDate(new Date()), meals: [], checkins: [], readings: [], hydration: {} });
      go("home");
    } catch { setErrs(["Network problem. Please try again."]); setBusy(false); }
  }

  if (busy && step === "review") {
    return (
      <div className="wiz">
        <div className="loading fade">
          <div className="spin" />
          <h2>{t("Crafting your 30-day Noor Pulse plan…")}</h2>
          <p className="muted">{t("Balancing Sehri & Iftar around your goals, foods and routine.")}</p>
        </div>
      </div>
    );
  }

  const canNext = step !== "review";
  return (
    <div className="wiz">
      <div className="wiz-top">
        <div className="row between">
          <div className="brand"><span className="logo"><Logo /></span>{t("Noor Pulse")}</div>
          <div className="row" style={{ gap: 10 }}>
            <ThemeToggle theme={s.theme} onToggle={() => update({ theme: s.theme === "dark" ? "light" : "dark" })} />
            <span className="muted">{t("Step {a} / {b}", { a: i + 1, b: STEPS.length })}</span>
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
              {idx < i ? "✓ " : ""}{t(STEP_LABELS[st])}
            </button>
          ))}
        </div>
      </div>

      <div className="wiz-body fade" key={step}>
        {step === "goal" && <>
          <VoiceIntro p={p} onApply={applyVoice} />
          <span className="micro-label">{t("01 · YOUR INTENTION")}</span>
          <h2 className="wiz-q">{t("What would you like from this Ramadan?")}</h2>
          <p className="muted">{t("We use this to set a gentle, realistic daily target.")}</p>
          <div className="opts">
            <Opt on={p.goal === "maintain"} em="⚖️" title="Stay balanced" desc="Maintain weight, steady energy" onClick={() => set("goal", "maintain")} />
            <Opt on={p.goal === "lose"} em="🌿" title="Gentle weight loss" desc="Small, safe calorie reduction" onClick={() => set("goal", "lose")} />
            <Opt on={p.goal === "gain"} em="💪" title="Gentle weight gain" desc="Small, steady increase" onClick={() => set("goal", "gain")} />
          </div>
        </>}

        {step === "body" && <>
          <div className="row between">
            <div>
              <span className="micro-label">{t("02 · BODY BASELINE")}</span>
              <h2 className="wiz-q">{t("Tell us about your body")}</h2>
            </div>
            <span className="pill amber">{t("~{n} kcal resting", { n: liveBmr })}</span>
          </div>
          <p className="muted">{t("Used only for an energy estimate. Tap a quick preset or drag the sliders.")}</p>
          <div className="opts three">
            <Opt on={p.sex === "male"} em="👨" title="Male" onClick={() => set("sex", "male")} />
            <Opt on={p.sex === "female"} em="👩" title="Female" onClick={() => set("sex", "female")} />
            <Opt on={p.sex === "other"} em="🧑" title="Other" onClick={() => set("sex", "other")} />
          </div>
          {p.sex === "other" && (
            <Card3D intensity={5} style={{ marginTop: 12 }}>
              <p className="muted" style={{ margin: 0 }}>{t("Everyone is welcome here and everyone can fast. For the energy estimate we use the average of the male and female equations; it is only an estimate.")}</p>
              <label style={{ margin: "10px 0 6px" }}>🌸 {t("Would you like period tracking?")}</label>
              <div className="opts two">
                <Opt on={!!p.trackPeriod} em="" title="Yes, turn it on" onClick={() => set("trackPeriod", true)} />
                <Opt on={!p.trackPeriod} em="" title="No, not needed" onClick={() => set("trackPeriod", false)} />
              </div>
            </Card3D>
          )}
          <div style={{ height: 14 }} />
          <Slider label="Age" unit="years" v={p.age} min={18} max={90} presets={[22, 30, 42, 55]} hardMin={18} hardMax={90} onChange={(n) => set("age", n)} />
          <Slider label="Height" unit="cm" v={p.heightCm} min={130} max={210} presets={[158, 168, 175, 182]} hardMin={120} hardMax={220} alt={IN_ALT} onChange={(n) => set("heightCm", n)} />
          <Slider label="Weight" unit="kg" v={p.weightKg} min={35} max={200} presets={[55, 68, 78, 90]} hardMin={30} hardMax={250} onChange={(n) => set("weightKg", n)} />
        </>}

        {step === "life" && <>
          <span className="micro-label">{t("03 · MOVEMENT & TASTE")}</span>
          <h2 className="wiz-q">{t("How active is your day?")}</h2>
          <div className="opts">
            <Opt on={p.activity === "low"} em="🪑" title="Mostly sitting" desc="Desk work, little walking" onClick={() => set("activity", "low")} />
            <Opt on={p.activity === "light"} em="🚶" title="Lightly active" desc="Some walking, errands, chores" onClick={() => set("activity", "light")} />
            <Opt on={p.activity === "moderate"} em="🏃" title="Moderately active" desc="On your feet or exercise most days" onClick={() => set("activity", "moderate")} />
            <Opt on={p.activity === "high"} em="🏋️" title="Very active" desc="Physical job or intense training" onClick={() => set("activity", "high")} />
          </div>
          <h3 style={{ marginTop: 22 }}>{t("Food preferences")}</h3>
          <div className="opts two">
            <Opt on={p.diet === "any"} em="🍛" title="I eat everything" onClick={() => set("diet", "any")} />
            <Opt on={p.diet === "vegetarian"} em="🥗" title="Vegetarian" onClick={() => set("diet", "vegetarian")} />
          </div>
          <h3 style={{ marginTop: 22 }}>{t("Any allergies or exclusions?")} <span className="muted">{t("(optional)")}</span></h3>
          <div className="chips">
            {[["dairy", "🥛 Dairy"], ["gluten", "🌾 Gluten"], ["nuts", "🥜 Nuts"], ["egg", "🥚 Egg"]].map(([k, l]) => (
              <button type="button" key={k} className={`chip ${p.allergies.includes(k) ? "on" : ""}`} onClick={() => set("allergies", toggle(p.allergies, k))}>{t(l)}</button>
            ))}
          </div>
          <VoiceSection icon="🎤" title={t("Say your allergies")} hint={t("Name the foods that don't suit you and we'll add them as cards.")} example={t("I'm allergic to eggs and peanuts, and mangoes give me a rash.")} busy={allergyBusy} msg={allergyMsg} onSubmit={(x) => extractAllergies(x)} />
          <div className="allergy-add">
            <label htmlFor="allergy-text" style={{ marginTop: 16 }}>{t("Something else? Tell us in your own words")}</label>
            <div className="allergy-row">
              <input
                id="allergy-text"
                type="text"
                value={allergyText}
                maxLength={300}
                onChange={(e) => setAllergyText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); extractAllergies(); } }}
                placeholder={t("e.g. peanuts, shellfish, I get a rash from mangoes")}
              />
              <button type="button" className="gold" disabled={allergyBusy || !allergyText.trim()} onClick={() => extractAllergies()}>
                {allergyBusy ? t("Reading…") : t("Add with AI ✨")}
              </button>
            </div>
            <p className="muted" style={{ marginTop: 6 }}>{t("English, اردو or Roman Urdu all work. Only this sentence is sent to the AI.")}</p>
            {allergyMsg && <p className="muted" role="status">{allergyMsg}</p>}
          </div>
          {(p.customAllergies ?? []).length > 0 && (
            <div className="allergy-grid">
              {(p.customAllergies ?? []).map((a) => (
                <div key={a.id} className={`allergy-card ${a.severity === "severe" ? "severe" : ""}`}>
                  <button type="button" className="allergy-x" aria-label={t("Remove")} onClick={() => removeAllergy(a.id)}>✕</button>
                  <span className="allergy-em" aria-hidden="true">{({ dairy: "🥛", gluten: "🌾", nuts: "🥜", egg: "🥚", other: "⚠️" } as Record<string, string>)[a.category]}</span>
                  <b>{locale === "ur" && a.nameUr ? a.nameUr : a.name}</b>
                  <div className="allergy-meta">
                    <span className="pill">{locale === "ur" ? t(`allergy.${a.category}`) : ({ dairy: "Dairy", gluten: "Gluten", nuts: "Nuts", egg: "Egg", other: "Other" } as Record<string, string>)[a.category]}</span>
                    {a.severity !== "unknown" && <span className="pill amber">{locale === "ur" ? t(`allergy.${a.severity}`) : a.severity}</span>}
                  </div>
                  <div className="allergy-foods">
                    {a.foods === undefined ? (
                      <span className="muted allergy-kw">{t("Analysing which foods contain this…")}</span>
                    ) : a.foods.length === 0 ? (
                      <span className="muted allergy-kw">{t("None of the dishes in our list contain this. We'll still warn you if you log it.")}</span>
                    ) : (
                      <>
                        <span className="muted allergy-kw">{t("Foods we'll skip (tap to allow):")}</span>
                        <div className="allergy-foodchips">
                          {a.foods.map((f) => (
                            <button key={f.id} type="button" className="food-chip" title={locale === "en" ? f.why : undefined} onClick={() => allowFood(a.id, f.id)}>
                              {foodLabel(foodById(f.id), f.id, locale)} ✕
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="muted" style={{ marginTop: 10 }}>{t("We never silently ignore these. Excluded foods are filtered out of your plan.")} {t("Always check ingredient labels yourself; this is not medical advice.")}</p>
        </>}

        {step === "habits" && <>
          <span className="micro-label">{t("04 · DAILY RHYTHM")}</span>
          <h2 className="wiz-q">{t("Your usual routine")}</h2>
          <p className="muted">{t("Before Ramadan. A rough idea is enough; skip anything you're unsure about.")}</p>
          <ScrollFlow>
            <Card3D intensity={5}>
              <label style={{ margin: 0 }}>{t("Meals per day")}</label>
              <Stepper v={p.mealsPerDay} min={1} max={6} onChange={(n) => set("mealsPerDay", n)} />
            </Card3D>
          </ScrollFlow>
          <Slider label="Usual sleep" unit="hours" v={p.sleepHours} min={3} max={11} step={0.5} presets={[5.5, 7, 8]} hardMin={1} hardMax={16} onChange={(n) => set("sleepHours", n)} />
          <ScrollFlow>
            <Card3D intensity={5}>
              <div className="row between" style={{ marginBottom: 6 }}>
                <label style={{ margin: 0 }}>{t("Water per day")} <span className="muted">{t("(optional)")}</span></label>
                <div className="auth-tabs" style={{ width: "auto", padding: 3, gap: 4 }}>
                  <button
                    type="button"
                    className={waterUnit === "glasses" ? "on" : ""}
                    style={{ padding: "5px 11px", fontSize: "0.75rem" }}
                    onClick={() => setWaterUnit("glasses")}
                  >
                    {t("Glasses")}
                  </button>
                  <button
                    type="button"
                    className={waterUnit === "liters" ? "on" : ""}
                    style={{ padding: "5px 11px", fontSize: "0.75rem" }}
                    onClick={() => setWaterUnit("liters")}
                  >
                    {t("Liters")}
                  </button>
                </div>
              </div>

              {waterUnit === "glasses" ? (
                <>
                  <Stepper v={p.usualWater} min={0} max={20} onChange={(n) => set("usualWater", n)} />
                  <p className="muted" style={{ textAlign: "center", margin: 0 }}>
                    ≈ {(p.usualWater * 0.25).toFixed(2)} L · {t("1 glass ≈ 250 mL")}
                  </p>
                </>
              ) : (
                <>
                  <div className="stepper">
                    <StepBtn dir={-1} label={t("less")} disabled={p.usualWater <= 0} onStep={() => set("usualWater", Math.max(0, p.usualWater - 1))} />
                    <div className="n" style={{ minWidth: 110 }}>{(p.usualWater * 0.25).toFixed(2)} L</div>
                    <StepBtn dir={1} label={t("more")} disabled={p.usualWater >= 20} onStep={() => set("usualWater", Math.min(20, p.usualWater + 1))} />
                  </div>
                  <p className="muted" style={{ textAlign: "center", marginBottom: 10 }}>
                    ≈ {p.usualWater} {t("glasses")} · {t("1 glass ≈ 250 mL")}
                  </p>
                  <div className="quick" style={{ justifyContent: "center" }}>
                    {[1, 1.5, 2, 2.5, 3].map((liters) => {
                      const g = Math.round(liters / 0.25);
                      return (
                        <button
                          key={liters}
                          type="button"
                          style={p.usualWater === g ? { background: "var(--amber)", color: "#fffaf2" } : undefined}
                          onClick={() => set("usualWater", g)}
                        >
                          {liters} L
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </Card3D>
          </ScrollFlow>
          <ScrollFlow>
            <Card3D intensity={5}>
              <label style={{ margin: "0 0 6px" }}>{t("Tap foods you usually eat, or type your own")} <span className="muted">{t("(optional)")}</span></label>
              <div className="chips" style={{ marginTop: 6 }}>
                {FOOD_CHIPS.map((fc) => (
                  <button key={fc.label} type="button" className={`chip ${chipOn(fc.items) ? "on" : ""}`} onClick={() => toggleFoodChip(fc.items)}>{t(fc.label)}</button>
                ))}
              </div>
              <VoiceSection icon="🎤" title={t("Say what you usually eat")} hint={t("Tell us your everyday foods and we'll add them to your list.")} example={t("Two rotis, daal, a cup of chai and sometimes biryani.")} busy={foodBusy} msg={foodMsg} onSubmit={(x) => addFoodsWithAI(x)} />
              <div className="allergy-add">
                <label htmlFor="food-text" style={{ marginTop: 14 }}>{t("Something not listed? Tell us in your own words")}</label>
                <div className="allergy-row">
                  <input id="food-text" type="text" value={foodText} maxLength={300} onChange={(e) => setFoodText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addFoodsWithAI(); } }}
                    placeholder={t("e.g. biryani, 2 samosas, a glass of lassi")} />
                  <button type="button" className="gold" disabled={foodBusy || !foodText.trim()} onClick={() => addFoodsWithAI()}>{foodBusy ? t("Reading…") : t("Add with AI ✨")}</button>
                </div>
                <p className="muted" style={{ marginTop: 6 }}>{t("English, اردو or Roman Urdu all work. Only this sentence is sent to the AI.")}</p>
                {foodMsg && <p className="muted" role="status">{foodMsg}</p>}
              </div>
              {usual.length > 0 ? (
                <>
                  <div className="allergy-grid">
                    {usual.map((u) => {
                      const f = foodById(u.foodId);
                      if (!f) return null;
                      const hits = allergyHits([u], allergenSet(p).tags, allergenSet(p).keywords, allergenSet(p).foodIds);
                      return (
                        <div key={u.foodId} className={`allergy-card ${hits.length ? "severe" : ""}`}>
                          <button type="button" className="allergy-x" aria-label={t("Remove")} onClick={() => setUsual(usual.filter((x) => x.foodId !== u.foodId))}>✕</button>
                          <b>{foodLabel(f, u.foodId, locale)}</b>
                          <span className="muted allergy-kw">{t("per {unit}", { unit: unitLabel(f.unit, locale) })} · ≈ {Math.round(f.kcal * u.qty)} {t("kcal")}</span>
                          <div className="food-qty">
                            <button type="button" aria-label={t("Less")} disabled={u.qty <= 0.5} onClick={() => setUsual(usual.map((x) => x.foodId === u.foodId ? { ...x, qty: Math.max(0.5, x.qty - 0.5) } : x))}>−</button>
                            <span>{u.qty}</span>
                            <button type="button" aria-label={t("More")} disabled={u.qty >= 20} onClick={() => setUsual(usual.map((x) => x.foodId === u.foodId ? { ...x, qty: Math.min(20, x.qty + 0.5) } : x))}>+</button>
                          </div>
                          {hits.length > 0 && <span className="pill amber">{t("Contains an allergen you listed")}</span>}
                        </div>
                      );
                    })}
                  </div>
                  <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>{t("Rough total: ~{n} kcal per day", { n: nutrition(usual).kcal })} · {t("Your picks become a rough baseline, marked as low confidence.")}</p>
                </>
              ) : (
                <p className="muted" style={{ marginTop: 12, marginBottom: 0 }}>{t("Nothing added yet. Tap a food above or describe it.")}</p>
              )}
            </Card3D>
          </ScrollFlow>
        </>}

        {step === "health" && <>
          <span className="micro-label">{t("05 · CLINICAL SAFETY")}</span>
          <h2 className="wiz-q">{t("Anything about your health we should know?")}</h2>
          <p className="muted">{t("Optional. This only routes you to the right education and clinician guidance. Never share IDs or passwords.")}</p>
          <div className="chips">
            {Object.keys(CONDITION_LABELS).map((c) => (
              <button type="button" key={c} className={`chip ${p.conditions.includes(c) ? "on" : ""}`} onClick={() => set("conditions", toggle(p.conditions, c))}>
                {t(CONDITION_LABELS[c])}
              </button>
            ))}
          </div>
          <VoiceSection icon="🎤" title={t("Say your health conditions")} hint={t("Describe any condition in your own words and we'll add it.")} example={t("I have diabetes and high blood pressure.")} busy={condBusy} msg={condMsg} onSubmit={(x) => analyseConditions(x)} />
          <div className="allergy-add">
            <label htmlFor="cond-text" style={{ marginTop: 16 }}>{t("Something else? Describe it or type its medical name")}</label>
            <div className="allergy-row">
              <input id="cond-text" type="text" value={condText} maxLength={300} onChange={(e) => setCondText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); analyseConditions(); } }}
                placeholder={t("e.g. hypothyroidism, GERD, thyroid ka masla, gout")} />
              <button type="button" className="gold" disabled={condBusy || !condText.trim()} onClick={() => analyseConditions()}>{condBusy ? t("Reading…") : t("Analyse with AI ✨")}</button>
            </div>
            <p className="muted" style={{ marginTop: 6 }}>{t("English, اردو or Roman Urdu all work. Only this sentence is sent to the AI.")}</p>
            {condMsg && <p className="muted" role="status">{condMsg}</p>}
          </div>
          {(p.customConditions ?? []).length > 0 && (
            <div className="allergy-grid">
              {(p.customConditions ?? []).map((c) => {
                const strong = STRONG_REVIEW_GROUPS.includes(c.group);
                const med = c.medicalName && c.medicalName.toLowerCase() !== c.name.toLowerCase() ? c.medicalName : null;
                return (
                  <div key={c.id} className={`allergy-card ${strong ? "severe" : ""}`}>
                    <button type="button" className="allergy-x" aria-label={t("Remove")} onClick={() => removeCondition(c.id)}>✕</button>
                    <span className="allergy-em" aria-hidden="true">🩺</span>
                    <b>{locale === "ur" && c.nameUr ? c.nameUr : c.name}</b>
                    <div className="allergy-meta">
                      {med && <span className="pill">{med}</span>}
                      <span className="pill">{t(GROUP_LABELS[c.group] ?? "Other")}</span>
                    </div>
                    <span className="muted allergy-kw">{locale === "ur" ? (c.summaryUr ?? t("A health condition you described. Please discuss fasting and eating with your clinician.")) : c.summary}</span>
                    <span className="muted allergy-kw">👩‍⚕️ {t("Clinician review recommended")}{strong ? " · " + t("General meal ideas only") : ""}</span>
                    {c.addedCanonical && c.canonical && <span className="pill amber">{t("Enables: {x}", { x: t(CONDITION_LABELS[c.canonical] ?? c.canonical) })}</span>}
                  </div>
                );
              })}
            </div>
          )}
          {p.conditions.includes("diabetes") && (
            <Card3D intensity={5} style={{ marginTop: 14 }}>
              <label style={{ margin: 0 }}>{t("Diabetes type")} <span className="muted">{t("(optional)")}</span></label>
              <div className="opts three">
                <Opt on={p.diabetesType === "type1"} em="" title="Type 1" onClick={() => set("diabetesType", "type1")} />
                <Opt on={p.diabetesType === "type2"} em="" title="Type 2" onClick={() => set("diabetesType", "type2")} />
                <Opt on={!p.diabetesType || p.diabetesType === "unsure"} em="" title="Not sure" onClick={() => set("diabetesType", "unsure")} />
              </div>
            </Card3D>
          )}
          {periodEnabled(p) && (
            <Card3D intensity={5} className="pink-card" style={{ marginTop: 14 }}>
              <label style={{ margin: 0 }}>🌸 {t("Period days")}</label>
              <p className="muted" style={{ margin: "4px 0 0" }}>{t("When your period starts, tap “I have my period today” on the Today page and we'll switch to iron-rich meals. Private, and optional.")}</p>
            </Card3D>
          )}
          {needsClinicianReview(p) ? (
            <div className="warn" style={{ marginTop: 16 }}>
              <b>{t("Clinician checkpoint.")}</b> {t(CLINICIAN_CHECKPOINT)}
              {needsStrongReview(p) && " " + t("For your situation we show general meal ideas only.")}
            </div>
          ) : (
            <p className="muted" style={{ marginTop: 16 }}>{t("None? Great. Tap Continue to preview your plan.")}</p>
          )}
        </>}

        {step === "review" && est && <>
          <span className="micro-label">{t("06 · READY TO BEGIN")}</span>
          <h2 className="wiz-q">{t("Here's your starting point")}</h2>
          <p className="muted">{t("Please check these. You can go back and fix anything before we build your plan.")}</p>
          <Card3D dark intensity={7} style={{ marginBottom: 14 }}>
            <div className="grid">
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#ffe6b8" }}>{est.low}–{est.high}</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>{t("daily kcal target (estimate)")}</span>
              </div>
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#ff9e1b" }}>{est.proteinLow}–{est.proteinHigh} g</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>{t("protein range")}</span>
              </div>
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#fffaf2" }}>{est.bmr}</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>{t("resting energy (Mifflin-St Jeor)")}</span>
              </div>
              <div className="stat" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,224,178,0.18)" }}>
                <b style={{ color: "#fffaf2" }}>{est.tdee}</b>
                <span style={{ color: "rgba(255,240,220,0.75)" }}>{t("estimated daily energy use")}</span>
              </div>
            </div>
          </Card3D>
          <Card3D intensity={5}>
            <p>
              <span className="pill amber">{t(p.goal)}</span>
              <span className="pill">{t("{n} yrs", { n: p.age })}</span>
              <span className="pill">{p.heightCm} {t("cm")}</span>
              <span className="pill">{p.weightKg} {t("kg")}</span>
              <span className="pill">{t(`${p.activity} activity`)}</span>
              {p.allergies.map((a) => <span key={a} className="pill">{t(`no ${a}`)}</span>)}
              {(p.customAllergies ?? []).map((a) => <span key={a.id} className="pill">{t("no {x}", { x: locale === "ur" && a.nameUr ? a.nameUr : a.name })}</span>)}
              {p.conditions.map((c) => <span key={c} className="pill">{t(CONDITION_LABELS[c])}</span>)}
              {(p.customConditions ?? []).filter((c) => !(c.canonical && p.conditions.includes(c.canonical))).map((c) => <span key={c.id} className="pill">{locale === "ur" && c.nameUr ? c.nameUr : c.name}</span>)}
            </p>
            {usual.length > 0 && <p className="muted" style={{ marginBottom: 0 }}>{t("Baseline from your typical day: ~{n} kcal (low confidence).", { n: nutrition(usual).kcal })}</p>}
          </Card3D>
          <div className="warn">{t(DISCLAIMER)}</div>
        </>}
        {errs.map((e, k) => <p key={k} className="err">{t(e)}</p>)}
      </div>

      <div className="wiz-foot">
        {i > 0 ? (
          <button type="button" className="ghost" onClick={() => setI(i - 1)}>{t("Back")}</button>
        ) : (
          <button type="button" className="ghost" onClick={() => go(s.profile ? "home" : "welcome")}>{t("Cancel")}</button>
        )}
        {canNext ? (
          <button type="button" className="big" disabled={busy} onClick={next}>{busy ? t("Checking…") : t("Continue →")}</button>
        ) : (
          <button type="button" className="gold big" disabled={busy} onClick={generate}>{t("Generate my 30-day plan ✨")}</button>
        )}
      </div>
    </div>
  );
}
