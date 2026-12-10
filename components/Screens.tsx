"use client";
import { useState } from "react";
import { FOODS, foodById } from "@/lib/foods";
import { allergyHits, needsClinicianReview, needsStrongReview, nutrition } from "@/lib/rules";
import { CLINICIAN_CHECKPOINT, LOW_SODIUM_SWAPS, URGENT_PANEL } from "@/lib/safety";
import type { CheckIn, MealItem, MealLog, Reading } from "@/lib/types";
import { Bars, LineChart } from "./Charts";
import type { Ctx } from "./store";

export const SLOTS = ["After Iftar", "After Taraweeh", "Before sleep", "At Sehri"];
export const uid = () => Math.random().toString(36).slice(2, 10);
export const fmtItems = (items: MealItem[], scale = 1) =>
  items.map((i) => { const f = foodById(i.foodId); const q = Math.round(i.qty * scale * 10) / 10; return `${q} ${f?.unit ?? ""} ${f?.name ?? i.foodId}`; }).join(", ");

export function MealLogger({ ctx }: { ctx: Ctx }) {
  const { s, update, t } = ctx;
  const p = s.profile!;
  const [text, setText] = useState("");
  const [mealType, setMealType] = useState<MealLog["mealType"]>("sehri");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<MealItem[] | null>(null);
  const [info, setInfo] = useState<{ confidence: MealLog["confidence"]; assumptions: string; clarification: string | null; source: string } | null>(null);
  const [err, setErr] = useState("");

  async function parse() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/meal/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, allergies: p.allergies }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error ?? "Could not parse"); return; }
      setItems(j.items); setInfo({ confidence: j.confidence, assumptions: j.assumptions, clarification: j.clarification, source: j.source });
    } catch {
      setErr("The AI is unavailable. You can add foods manually below."); setItems([]); setInfo({ confidence: "low", assumptions: "", clarification: null, source: "manual" });
    } finally { setBusy(false); }
  }
  const nut = nutrition(items ?? []);
  const hits = items ? allergyHits(items, p.allergies) : [];
  function save() {
    if (!items || !items.length) return;
    const log: MealLog = { id: uid(), day: s.day, mealType, items, text, confidence: info?.confidence ?? "low", confirmed: true };
    update({ meals: [...s.meals, log] });
    setItems(null); setInfo(null); setText("");
  }
  const todays = s.meals.filter((m) => m.day === s.day);

  return (
    <div>
      <div className="card"><h2>{t("log")}</h2>
        <label>Meal</label>
        <select value={mealType} onChange={(e) => setMealType(e.target.value as MealLog["mealType"])}><option value="sehri">Sehri</option><option value="iftar">Iftar</option><option value="snack">Snack / after Iftar</option></select>
        <label>What did you eat?</label>
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="2 rotis, one bowl daal and dahi at Sehri" />
        <div className="row" style={{ marginTop: 8 }}>
          <button disabled={busy || !text.trim()} onClick={parse}>{busy ? "Understanding…" : "Understand meal"}</button>
          <button className="ghost" onClick={() => { setItems([]); setInfo({ confidence: "low", assumptions: "", clarification: null, source: "manual" }); }}>Enter manually</button>
        </div>
        {err && <p className="err">{err}</p>}
      </div>

      {items && info && (
        <div className="card"><h3>Confirm foods &amp; portions</h3>
          {info.clarification && <div className="warn">{info.clarification}</div>}
          {hits.length > 0 && <div className="urgent"><b>Allergy warning:</b> this meal includes {hits.join(", ")}, which you excluded.</div>}
          <table><tbody>
            {items.map((it, i) => { const f = foodById(it.foodId)!; return (
              <tr key={i}><td>{f.name}<br /><span className="muted">per {f.unit}{f.note ? ` · ${f.note}` : ""}</span></td>
                <td style={{ width: 90 }}><input type="number" min={0.25} step={0.25} value={it.qty} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, qty: Math.max(0, Number(e.target.value)) } : x))} /></td>
                <td style={{ width: 40 }}><button className="ghost small" aria-label="remove" onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button></td></tr>); })}
          </tbody></table>
          <label>Add a food</label>
          <select value="" onChange={(e) => e.target.value && setItems([...items, { foodId: e.target.value, qty: 1 }])}><option value="">Choose…</option>{FOODS.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.unit})</option>)}</select>
          <p><b>≈ {nut.kcal} kcal</b> · P {nut.protein} g · C {nut.carbs} g · F {nut.fat} g · confidence: {info.confidence}</p>
          {info.assumptions && <p className="muted">Assumptions: {info.assumptions}</p>}
          <p className="muted">Estimate only; recipe, oil and portion size vary. Parsed by: {info.source === "groq" ? "Groq (validated against catalogue)" : info.source === "fallback" ? "local catalogue matcher" : "manual entry"}.</p>
          <button disabled={!items.length} onClick={save}>Confirm &amp; save</button>
        </div>
      )}

      <div className="card"><h3>Today's meals</h3>
        {todays.length === 0 ? <p className="muted">Nothing logged yet.</p> : todays.map((m) => (
          <p key={m.id}><span className="pill">{m.mealType}</span>{fmtItems(m.items)}<br /><span className="muted">≈ {nutrition(m.items).kcal} kcal · {m.confidence} confidence</span>{" "}
            <button className="ghost small" onClick={() => update({ meals: s.meals.filter((x) => x.id !== m.id) })}>delete</button></p>
        ))}
      </div>
    </div>
  );
}

export function HealthScreen({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const p = s.profile!;
  const has = (c: string) => p.conditions.includes(c);
  const [gv, setGv] = useState(""), [gu, setGu] = useState("mg/dL"), [gc, setGc] = useState("");
  const [sys, setSys] = useState(""), [dia, setDia] = useState(""), [bc, setBc] = useState("");
  const add = (r: Omit<Reading, "id" | "day" | "ts">) => update({ readings: [...s.readings, { ...r, id: uid(), day: s.day, ts: Date.now() }] });
  const glu = s.readings.filter((r) => r.type === "glucose"), bp = s.readings.filter((r) => r.type === "bp");
  const review = needsClinicianReview(p);

  return (
    <div>
      <div className="card"><h2>Health &amp; safety</h2>
        {review ? <div className="warn"><b>Clinician checkpoint.</b> {CLINICIAN_CHECKPOINT}{needsStrongReview(p) && " Because of your conditions, we show general meal ideas only and no condition-specific meal prescriptions."}
          <label className="chk"><input type="checkbox" checked={p.clinicianStatus === "discussed"} onChange={(e) => update({ profile: { ...p, clinicianStatus: e.target.checked ? "discussed" : "not_yet" } })} />I have discussed fasting with my clinician</label>
          <p className="muted">Ticking this only records your own note. It does not mean the app has cleared you to fast.</p></div>
          : <p className="muted">No conditions selected. You can add conditions from "Edit profile". General education only; this app does not assess fitness to fast.</p>}
        {review && <><label>Clinician-approved monitoring instructions (optional, entered by you)</label>
          <textarea rows={2} value={p.clinicianNotes} onChange={(e) => update({ profile: { ...p, clinicianNotes: e.target.value } })} placeholder="Copy exactly what your clinician told you. The app does not invent thresholds." /></>}
        <div className="urgent" style={{ marginTop: 10 }}><b>When to get help.</b> {URGENT_PANEL}</div>
      </div>

      {has("diabetes") && (
        <div className="card"><h3>Glucose log</h3>
          <p className="muted">Logging and education only. No dose calculations or treatment advice, and no universal thresholds.</p>
          <div className="grid"><div><label>Reading</label><input type="number" value={gv} onChange={(e) => setGv(e.target.value)} /></div>
            <div><label>Unit</label><select value={gu} onChange={(e) => setGu(e.target.value)}><option>mg/dL</option><option>mmol/L</option></select></div>
            <div><label>Context (optional)</label><input value={gc} onChange={(e) => setGc(e.target.value)} placeholder="before Iftar" /></div></div>
          <button style={{ marginTop: 8 }} disabled={!gv || Number(gv) <= 0} onClick={() => { add({ type: "glucose", value: Number(gv), unit: gu, context: gc }); setGv(""); setGc(""); }}>Add reading</button>
          <LineChart label="glucose readings" data={glu.map((r, i) => ({ x: i, y: r.value }))} />
          <p className="muted">Follow your clinician's plan for what to do with these numbers. Hypoglycaemia, high readings and dehydration need individual guidance from your care team.</p>
        </div>
      )}
      {has("hypertension") && (
        <div className="card"><h3>Blood-pressure log</h3>
          <div className="grid"><div><label>Systolic</label><input type="number" value={sys} onChange={(e) => setSys(e.target.value)} /></div>
            <div><label>Diastolic</label><input type="number" value={dia} onChange={(e) => setDia(e.target.value)} /></div>
            <div><label>Context (optional)</label><input value={bc} onChange={(e) => setBc(e.target.value)} placeholder="after Sehri" /></div></div>
          <button style={{ marginTop: 8 }} disabled={!sys || !dia || Number(sys) <= 0 || Number(dia) <= 0} onClick={() => { add({ type: "bp", value: Number(sys), value2: Number(dia), unit: "mmHg", context: bc }); setSys(""); setDia(""); setBc(""); }}>Add reading</button>
          <LineChart label="systolic readings" data={bp.map((r, i) => ({ x: i, y: r.value }))} />
          <h3 style={{ marginTop: 10 }}>Lower-sodium ideas (general education)</h3>
          <ul>{LOW_SODIUM_SWAPS.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="muted">Discuss fasting and medication timing with your treating clinician before Ramadan. Never change, skip, delay or double medication based on this app.</p>
        </div>
      )}
      {has("low_appetite") && <div className="card"><h3>Low appetite</h3><ul><li>Choose smaller, flexible portions and nourishing options like khichdi, dahi, milk or fruit chaat.</li><li>Don't force a large meal.</li><li>If low appetite is new, lasting, or comes with other symptoms, please see a doctor or dietitian.</li></ul></div>}
      {s.readings.length > 0 && <div className="card"><h3>Reading history</h3><table><tbody>{[...s.readings].reverse().slice(0, 15).map((r) => <tr key={r.id}><td>Day {r.day}</td><td>{r.type === "bp" ? `${r.value}/${r.value2}` : r.value} {r.unit}</td><td>{r.context}</td><td><button className="ghost small" onClick={() => update({ readings: s.readings.filter((x) => x.id !== r.id) })}>✕</button></td></tr>)}</tbody></table></div>}
    </div>
  );
}

export function ProgressScreen({ ctx }: { ctx: Ctx }) {
  const { s } = ctx;
  const est = s.estimate!;
  const logged = new Set([...s.meals.map((m) => m.day), ...s.checkins.map((c) => c.day)]);
  const kcalByDay = Array.from(new Set(s.meals.filter((m) => m.confirmed).map((m) => m.day))).sort((a, b) => a - b)
    .map((d) => ({ x: d, y: nutrition(s.meals.filter((m) => m.day === d && m.confirmed).flatMap((m) => m.items)).kcal }));
  const ci = [...s.checkins].sort((a, b) => a.day - b.day);
  const adj = s.plan.flatMap((d) => d.adjustments);
  const avg = (k: "energy" | "appetite" | "sleep") => ci.length ? (ci.reduce((a, c) => a + c[k], 0) / ci.length).toFixed(1) : "–";
  return (
    <div>
      <div className="card"><h2>30-day calendar</h2>
        <div className="cal">{Array.from({ length: 30 }, (_, i) => i + 1).map((d) => <div key={d} className={`${logged.has(d) ? "done" : ""} ${d === s.day ? "cur" : ""}`}>{d}</div>)}</div>
        <p className="muted">Green = you logged a meal or check-in. No streak pressure: your health and clinician's advice come first.</p></div>
      <div className="card"><h3>Estimated kcal per logged day</h3><Bars data={kcalByDay} target={est.target} /><p className="muted">Dashed line = your estimated target ({est.target} kcal).</p></div>
      <div className="card"><h3>Energy &amp; appetite trends</h3>
        <LineChart label="energy" data={ci.map((c) => ({ x: c.day, y: c.energy }))} /><LineChart label="appetite" data={ci.map((c) => ({ x: c.day, y: c.appetite }))} />
        <p className="muted">Averages: energy {avg("energy")}/5 · appetite {avg("appetite")}/5 · sleep {avg("sleep")} h. Self-reported trends, not medical predictions.</p></div>
      <div className="card"><h3>Plan adjustments so far</h3>{adj.length === 0 ? <p className="muted">None yet. Do a check-in to see how the plan adapts.</p> : adj.map((a, i) => <div key={i} className="why"><b>Day {a.day}: {a.change}</b><br />{a.reason}</div>)}</div>
      {s.day >= 22 && <div className="card"><h3>Post-Ramadan transition</h3><p>You've logged {logged.size} days. Keep the habits that worked (balanced Sehri, regular hydration) and review your plan with a dietitian or your clinician if you have a health condition.</p></div>}
    </div>
  );
}
