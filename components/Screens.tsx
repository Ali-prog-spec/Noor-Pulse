"use client";
import { useState } from "react";
import { FOODS, foodById } from "@/lib/foods";
import { allergyHits, needsClinicianReview, needsStrongReview, nutrition } from "@/lib/rules";
import { CLINICIAN_CHECKPOINT, LOW_SODIUM_SWAPS, URGENT_PANEL } from "@/lib/safety";
import type { CheckIn, MealItem, MealLog, Reading } from "@/lib/types";
import { Bars, LineChart } from "./Charts";
import type { Ctx } from "./store";

const SLOTS = ["After Iftar", "After Taraweeh", "Before sleep", "At Sehri"];
const uid = () => Math.random().toString(36).slice(2, 10);
const fmtItems = (items: MealItem[], scale = 1) =>
  items.map((i) => { const f = foodById(i.foodId); const q = Math.round(i.qty * scale * 10) / 10; return `${q} ${f?.unit ?? ""} ${f?.name ?? i.foodId}`; }).join(", ");

export function Dashboard({ ctx }: { ctx: Ctx }) {
  const { s, update, t, go } = ctx;
  const p = s.profile!, est = s.estimate!;
  const plan = s.plan[s.day - 1];
  const today = s.meals.filter((m) => m.day === s.day && m.confirmed);
  const tot = nutrition(today.flatMap((m) => m.items));
  const hyd = s.hydration[s.day] ?? SLOTS.map(() => false);
  const pct = Math.min(100, Math.round((tot.kcal / est.target) * 100));
  const needsCheck = needsClinicianReview(p);

  return (
    <div>
      <div className="card hero">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>{t("day")} {s.day} / 30</h2>
          <div className="row">
            <button className="ghost small" disabled={s.day <= 1} onClick={() => update({ day: s.day - 1 })}>◀</button>
            <button className="ghost small" disabled={s.day >= 30} onClick={() => update({ day: s.day + 1 })}>Next day ▶</button>
          </div>
        </div>
        <p className="muted">{s.summary}</p>
      </div>
      {needsCheck && <div className="warn"><b>Clinician checkpoint:</b> {CLINICIAN_CHECKPOINT} Status: <b>{p.clinicianStatus === "discussed" ? "Discussed with clinician" : "Not yet discussed"}</b>. This app does not determine fitness to fast.</div>}

      <div className="card">
        <h3>Estimated intake today</h3>
        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
        <p>{tot.kcal} kcal of ~{est.low}–{est.high} · protein {tot.protein} g (range {est.proteinLow}–{est.proteinHigh} g) · carbs {tot.carbs} g · fat {tot.fat} g</p>
        <p className="muted">Estimates from a curated catalogue and your confirmed portions.</p>
        <button onClick={() => go("log")}>Log a meal</button>
      </div>

      {plan.adjustments.length > 0 && (
        <div className="card"><h3>Adjusted for today</h3>
          {plan.adjustments.map((a, i) => <div key={i} className="why"><b>{a.change}</b><br />Why am I seeing this? {a.reason}</div>)}
        </div>
      )}

      {(["sehri", "iftar"] as const).map((k) => (
        <div className="card" key={k}>
          <h3>{t(k)} options{plan.scale[k] !== 1 ? ` (portions ×${plan.scale[k]})` : ""}</h3>
          {plan[k].map((opt, i) => (
            <p key={i}><span className="pill">Option {i + 1}</span>{fmtItems(opt, plan.scale[k])}<br /><span className="muted">≈ {nutrition(opt, plan.scale[k]).kcal} kcal · {nutrition(opt, plan.scale[k]).protein} g protein</span></p>
          ))}
        </div>
      ))}

      <div className="card"><h3>{t("hydration")}</h3>
        <p className="muted">Your own reminders between Iftar and Sehri; no fixed volume is prescribed.</p>
        {SLOTS.map((sl, i) => <label key={sl} className="chk"><input type="checkbox" checked={!!hyd[i]} onChange={() => { const n = [...hyd]; n[i] = !n[i]; update({ hydration: { ...s.hydration, [s.day]: n } }); }} />{sl}</label>)}
      </div>
      <div className="card"><h3>Routine</h3><ul>{plan.routine.map((r, i) => <li key={i}>{r}</li>)}</ul></div>
    </div>
  );
}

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

export function CheckInScreen({ ctx }: { ctx: Ctx }) {
  const { s, update, t } = ctx;
  const existing = s.checkins.find((c) => c.day === s.day);
  const hydCount = (s.hydration[s.day] ?? []).filter(Boolean).length;
  const [c, setC] = useState<CheckIn>(existing ?? { day: s.day, energy: 3, appetite: 3, sleep: 7, glasses: hydCount, symptoms: "", missedSehri: false });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string[] | null>(null);
  const [err, setErr] = useState("");

  async function submit() {
    setBusy(true); setErr("");
    const checkins = [...s.checkins.filter((x) => x.day !== s.day), { ...c, day: s.day }];
    let result: { scale: { sehri: number; iftar: number }; adjustments: any[] } | null = null;
    try {
      const r = await fetch("/api/plan/adapt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day: s.day, checkins }) });
      if (r.ok) result = await r.json();
    } catch {}
    if (!result) setErr("Saved your check-in, but couldn't adapt tomorrow's plan right now. Prebuilt suggestions stay in place.");
    const plan = s.plan.map((d) => d.day === s.day + 1 && result ? { ...d, scale: { ...d.scale, ...result.scale }, adjustments: result.adjustments } : d);
    update({ checkins, plan });
    setMsg(result ? (result.adjustments.length ? result.adjustments.map((a) => `${a.change} — ${a.reason}`) : ["Nothing needs to change. Tomorrow stays as planned."]) : []);
    setBusy(false);
  }
  const sel = (k: "energy" | "appetite") => (
    <select value={c[k]} onChange={(e) => setC({ ...c, [k]: Number(e.target.value) })}>
      {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} – {["very low", "low", "okay", "good", "great"][n - 1]}</option>)}
    </select>
  );
  return (
    <div className="card"><h2>{t("checkin")} · {t("day")} {s.day}</h2>
      <div className="grid">
        <div><label>{t("energy")}</label>{sel("energy")}</div>
        <div><label>{t("appetite")}</label>{sel("appetite")}</div>
        <div><label>{t("sleep")}</label><input type="number" min={0} max={14} step={0.5} value={c.sleep} onChange={(e) => setC({ ...c, sleep: Number(e.target.value) })} /></div>
        <div><label>Glasses of fluid between Iftar and Sehri</label><input type="number" min={0} value={c.glasses} onChange={(e) => setC({ ...c, glasses: Number(e.target.value) })} /></div>
      </div>
      <label className="chk"><input type="checkbox" checked={c.missedSehri} onChange={(e) => setC({ ...c, missedSehri: e.target.checked })} />I missed Sehri today</label>
      <label>Symptoms (optional, stays on this device)</label>
      <input value={c.symptoms} onChange={(e) => setC({ ...c, symptoms: e.target.value })} placeholder="e.g. headache" />
      {c.symptoms.trim() && <div className="urgent" style={{ marginTop: 8 }}>{URGENT_PANEL}</div>}
      <div style={{ marginTop: 10 }}><button disabled={busy} onClick={submit}>{busy ? "Adapting…" : "Save & adapt tomorrow"}</button></div>
      {err && <p className="err">{err}</p>}
      {msg && <div style={{ marginTop: 10 }}><h3>Tomorrow's adjustments</h3>{msg.map((m, i) => <div key={i} className="why">Why am I seeing this? {m}</div>)}</div>}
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
