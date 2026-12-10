"use client";
import { useState } from "react";
import { FOODS, foodById } from "@/lib/foods";
import { allergyHits, needsClinicianReview, needsStrongReview, nutrition } from "@/lib/rules";
import { CLINICIAN_CHECKPOINT, LOW_SODIUM_SWAPS, URGENT_PANEL } from "@/lib/safety";
import type { MealItem, MealLog, Reading } from "@/lib/types";
import { Bars, LineChart } from "./Charts";
import { Card3D, ExpandTool, ScrollFlow } from "./Motion";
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
    <div className="fade">
      <ScrollFlow>
        <Card3D intensity={6}>
          <span className="micro-label">PLAIN-LANGUAGE PARSER</span>
          <h2 style={{ marginTop: 4 }}>{t("log")}</h2>
          <label>Meal</label>
          <select value={mealType} onChange={(e) => setMealType(e.target.value as MealLog["mealType"])}>
            <option value="sehri">Sehri</option>
            <option value="iftar">Iftar</option>
            <option value="snack">Snack / after Iftar</option>
          </select>
          <label>What did you eat?</label>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="2 rotis, one bowl daal and dahi at Sehri" />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="gold" disabled={busy || !text.trim()} onClick={parse}>{busy ? "Understanding…" : "Understand meal"}</button>
            <button className="ghost" onClick={() => { setItems([]); setInfo({ confidence: "low", assumptions: "", clarification: null, source: "manual" }); }}>Enter manually</button>
          </div>
          {err && <p className="err">{err}</p>}
        </Card3D>
      </ScrollFlow>

      {items && info && (
        <ScrollFlow>
          <Card3D intensity={5}>
            <h3>Confirm foods &amp; portions</h3>
            {info.clarification && <div className="warn">{info.clarification}</div>}
            {hits.length > 0 && <div className="urgent"><b>Allergy warning:</b> this meal includes {hits.join(", ")}, which you excluded.</div>}
            <table><tbody>
              {items.map((it, i) => {
                const f = foodById(it.foodId)!;
                return (
                  <tr key={i}>
                    <td>{f.name}<br /><span className="muted">per {f.unit}{f.note ? ` · ${f.note}` : ""}</span></td>
                    <td style={{ width: 90 }}>
                      <input type="number" min={0.25} step={0.25} value={it.qty} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, qty: Math.max(0, Number(e.target.value)) } : x))} />
                    </td>
                    <td style={{ width: 40 }}>
                      <button className="ghost small" aria-label="remove" onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody></table>
            <label>Add a food</label>
            <select value="" onChange={(e) => e.target.value && setItems([...items, { foodId: e.target.value, qty: 1 }])}>
              <option value="">Choose…</option>
              {FOODS.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.unit})</option>)}
            </select>
            <p style={{ marginTop: 12 }}><b>≈ {nut.kcal} kcal</b> · P {nut.protein} g · C {nut.carbs} g · F {nut.fat} g · confidence: {info.confidence}</p>
            {info.assumptions && <p className="muted">Assumptions: {info.assumptions}</p>}
            <p className="muted">Estimate only; recipe, oil and portion size vary. Parsed by: {info.source === "groq" ? "Groq (validated against catalogue)" : info.source === "fallback" ? "local catalogue matcher" : "manual entry"}.</p>
            <button disabled={!items.length} onClick={save}>Confirm &amp; save</button>
          </Card3D>
        </ScrollFlow>
      )}

      <ExpandTool
        eyebrow="DAY LOG"
        title="Today's meals"
        badge={<span className="pill amber">{todays.length} logged</span>}
        defaultOpen
      >
        {todays.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Nothing logged yet.</p>
        ) : (
          todays.map((m) => (
            <div key={m.id} className="opt-line">
              <span className="pill">{m.mealType}</span>
              {fmtItems(m.items)}
              <br />
              <span className="muted">≈ {nutrition(m.items).kcal} kcal · {m.confidence} confidence</span>{" "}
              <button className="ghost small" onClick={() => update({ meals: s.meals.filter((x) => x.id !== m.id) })}>delete</button>
            </div>
          ))
        )}
      </ExpandTool>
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
    <div className="fade">
      <ScrollFlow>
        <Card3D intensity={6}>
          <span className="micro-label">CLINICAL GUARDRAILS</span>
          <h2 style={{ marginTop: 4 }}>Health &amp; safety</h2>
          {review ? (
            <div className="warn">
              <b>Clinician checkpoint.</b> {CLINICIAN_CHECKPOINT}
              {needsStrongReview(p) && " Because of your conditions, we show general meal ideas only and no condition-specific meal prescriptions."}
              <label className="chk">
                <input type="checkbox" checked={p.clinicianStatus === "discussed"} onChange={(e) => update({ profile: { ...p, clinicianStatus: e.target.checked ? "discussed" : "not_yet" } })} />
                I have discussed fasting with my clinician
              </label>
              <p className="muted">Ticking this only records your own note. It does not mean the app has cleared you to fast.</p>
            </div>
          ) : (
            <p className="muted">No conditions selected. You can add conditions from &ldquo;Edit profile&rdquo;. General education only; this app does not assess fitness to fast.</p>
          )}
          {review && (
            <>
              <label>Clinician-approved monitoring instructions (optional, entered by you)</label>
              <textarea rows={2} value={p.clinicianNotes} onChange={(e) => update({ profile: { ...p, clinicianNotes: e.target.value } })} placeholder="Copy exactly what your clinician told you. The app does not invent thresholds." />
            </>
          )}
          <div className="urgent" style={{ marginTop: 10, marginBottom: 0 }}><b>When to get help.</b> {URGENT_PANEL}</div>
        </Card3D>
      </ScrollFlow>

      {has("diabetes") && (
        <ExpandTool eyebrow="SELF-MONITORING" title="Glucose log" defaultOpen>
          <p className="muted">Logging and education only. No dose calculations or treatment advice, and no universal thresholds.</p>
          <div className="grid">
            <div><label>Reading</label><input type="number" value={gv} onChange={(e) => setGv(e.target.value)} /></div>
            <div><label>Unit</label><select value={gu} onChange={(e) => setGu(e.target.value)}><option>mg/dL</option><option>mmol/L</option></select></div>
            <div><label>Context (optional)</label><input value={gc} onChange={(e) => setGc(e.target.value)} placeholder="before Iftar" /></div>
          </div>
          <button style={{ marginTop: 10 }} disabled={!gv || Number(gv) <= 0} onClick={() => { add({ type: "glucose", value: Number(gv), unit: gu, context: gc }); setGv(""); setGc(""); }}>Add reading</button>
          <div style={{ marginTop: 12 }}><LineChart label="glucose readings" data={glu.map((r, i) => ({ x: i, y: r.value }))} /></div>
          <p className="muted">Follow your clinician&apos;s plan for what to do with these numbers. Hypoglycaemia, high readings and dehydration need individual guidance from your care team.</p>
        </ExpandTool>
      )}

      {has("hypertension") && (
        <ExpandTool eyebrow="SELF-MONITORING" title="Blood-pressure log" defaultOpen>
          <div className="grid">
            <div><label>Systolic</label><input type="number" value={sys} onChange={(e) => setSys(e.target.value)} /></div>
            <div><label>Diastolic</label><input type="number" value={dia} onChange={(e) => setDia(e.target.value)} /></div>
            <div><label>Context (optional)</label><input value={bc} onChange={(e) => setBc(e.target.value)} placeholder="after Sehri" /></div>
          </div>
          <button style={{ marginTop: 10 }} disabled={!sys || !dia || Number(sys) <= 0 || Number(dia) <= 0} onClick={() => { add({ type: "bp", value: Number(sys), value2: Number(dia), unit: "mmHg", context: bc }); setSys(""); setDia(""); setBc(""); }}>Add reading</button>
          <div style={{ marginTop: 12 }}><LineChart label="systolic readings" data={bp.map((r, i) => ({ x: i, y: r.value }))} /></div>
          <h3 style={{ marginTop: 12 }}>Lower-sodium ideas (general education)</h3>
          <ul>{LOW_SODIUM_SWAPS.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="muted">Discuss fasting and medication timing with your treating clinician before Ramadan. Never change, skip, delay or double medication based on this app.</p>
        </ExpandTool>
      )}

      {has("low_appetite") && (
        <ExpandTool eyebrow="GENTLE NOURISHMENT" title="Low appetite" defaultOpen>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>Choose smaller, flexible portions and nourishing options like khichdi, dahi, milk or fruit chaat.</li>
            <li>Don&apos;t force a large meal.</li>
            <li>If low appetite is new, lasting, or comes with other symptoms, please see a doctor or dietitian.</li>
          </ul>
        </ExpandTool>
      )}

      {s.readings.length > 0 && (
        <ExpandTool eyebrow="LOG HISTORY" title="Reading history" badge={<span className="pill">{s.readings.length}</span>} defaultOpen={false}>
          <table><tbody>
            {[...s.readings].reverse().slice(0, 15).map((r) => (
              <tr key={r.id}>
                <td>Day {r.day}</td>
                <td>{r.type === "bp" ? `${r.value}/${r.value2}` : r.value} {r.unit}</td>
                <td>{r.context}</td>
                <td><button className="ghost small" onClick={() => update({ readings: s.readings.filter((x) => x.id !== r.id) })}>✕</button></td>
              </tr>
            ))}
          </tbody></table>
        </ExpandTool>
      )}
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
  const hydByDay = Object.entries(s.hydration)
    .map(([d, arr]) => ({ x: Number(d), y: arr.filter(Boolean).length }))
    .filter((d) => d.y > 0)
    .sort((a, b) => a.x - b.x);
  const adj = s.plan.flatMap((d) => d.adjustments);
  const avg = (k: "energy" | "appetite" | "sleep") => ci.length ? (ci.reduce((a, c) => a + c[k], 0) / ci.length).toFixed(1) : "–";

  return (
    <div className="fade">
      <ScrollFlow>
        <Card3D intensity={6}>
          <span className="micro-label">RAMADAN OVERVIEW</span>
          <h2 style={{ marginTop: 4 }}>30-day calendar</h2>
          <div className="cal" style={{ marginBottom: 10 }}>
            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
              <div key={d} className={`${logged.has(d) ? "done" : ""} ${d === s.day ? "cur" : ""}`}>{d}</div>
            ))}
          </div>
          <p className="muted" style={{ margin: 0 }}>Filled = you logged a meal or check-in. No streak pressure: your health and clinician&apos;s advice come first.</p>
        </Card3D>
      </ScrollFlow>

      <div className="grid-2">
        <ExpandTool eyebrow="NUTRITION TREND" title="Estimated kcal per logged day" defaultOpen>
          <Bars data={kcalByDay} target={est.target} unit="kcal" />
          <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>Tap or hover a bar for exact kcal. Dashed amber line = your estimated target ({est.target} kcal).</p>
        </ExpandTool>

        <ExpandTool eyebrow="HYDRATION CONSISTENCY" title="Water slots completed" defaultOpen>
          <Bars data={hydByDay} target={4} unit="slots" />
          <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>Shows how many of your 4 hydration reminders (Iftar → Sehri) were completed each day.</p>
        </ExpandTool>
      </div>

      <ExpandTool eyebrow="WELLNESS SIGNALS" title="Energy, appetite & sleep" defaultOpen>
        <div className="grid-2">
          <div>
            <span className="micro-label" style={{ marginBottom: 4 }}>ENERGY (1–5)</span>
            <LineChart label="energy" data={ci.map((c) => ({ x: c.day, y: c.energy }))} unit="/5" />
          </div>
          <div>
            <span className="micro-label" style={{ marginBottom: 4 }}>APPETITE (1–5)</span>
            <LineChart label="appetite" data={ci.map((c) => ({ x: c.day, y: c.appetite }))} unit="/5" />
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <span className="micro-label" style={{ marginBottom: 4 }}>SLEEP (HOURS)</span>
          <LineChart label="sleep" data={ci.map((c) => ({ x: c.day, y: c.sleep }))} unit="h" />
        </div>
        <p className="muted" style={{ margin: "8px 0 0" }}>Averages: energy {avg("energy")}/5 · appetite {avg("appetite")}/5 · sleep {avg("sleep")} h. Self-reported trends, not medical predictions.</p>
      </ExpandTool>

      <ExpandTool eyebrow="ADAPTATION LOG" title="Plan adjustments so far" badge={<span className="pill amber">{adj.length}</span>} defaultOpen>
        {adj.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>None yet. Do a check-in to see how the plan adapts.</p>
        ) : (
          adj.map((a, i) => (
            <div key={i} className="why"><b>Day {a.day}: {a.change}</b><br />{a.reason}</div>
          ))
        )}
      </ExpandTool>

      {s.day >= 22 && (
        <ScrollFlow>
          <Card3D dark intensity={7}>
            <h3>Post-Ramadan transition</h3>
            <p className="muted" style={{ margin: 0 }}>You&apos;ve logged {logged.size} days. Keep the habits that worked (balanced Sehri, regular hydration) and review your plan with a dietitian or your clinician if you have a health condition.</p>
          </Card3D>
        </ScrollFlow>
      )}
    </div>
  );
}
