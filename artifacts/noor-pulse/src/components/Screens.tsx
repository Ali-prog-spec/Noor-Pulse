"use client";
import { useEffect, useRef, useState } from "react";
import { FOODS, foodById } from "@/lib/foods";
import { cityById, nowMinutesPKT, timesFor } from "@/lib/prayer";
import { isPeriodDay, myPeriodDays, periodEnabled } from "@/lib/period";
import { allergenSet, allergyHits, needsClinicianReview, needsStrongReview, nutrition } from "@/lib/rules";
import { GROUP_LABELS, STRONG_REVIEW_GROUPS, CLINICIAN_CHECKPOINT, LOW_SODIUM_SWAPS, URGENT_PANEL } from "@/lib/safety";
import type { MealItem, MealLog, Reading } from "@/lib/types";
import { Bars, LineChart } from "./Charts";
import { Card3D, ExpandTool, ScrollFlow } from "./Motion";
import { useLocale, useT } from "./LocaleContext";
import { foodLabel, unitLabel, adjText, type Locale } from "@/lib/i18n";
import type { Ctx } from "./store";
import { NumField } from "./ui";
import WeeklySummary from "./WeeklySummary";
import EidPlan from "./EidPlan";
import DocReader from "./DocReader";
import { PeriodToggle } from "./PeriodCard";
import ClinicianReport from "./ClinicianReport";

export const SLOTS = ["After Iftar", "After Taraweeh", "Before sleep", "At Sehri"];
export const uid = () => Math.random().toString(36).slice(2, 10);
export const fmtItems = (items: MealItem[], locale: Locale, scale = 1) =>
  items.map((i) => { const f = foodById(i.foodId); const q = Math.round(i.qty * scale * 10) / 10; return `${q} ${f ? unitLabel(f.unit, locale) : ""} ${foodLabel(f, i.foodId, locale)}`; }).join(locale === "ur" ? "، " : ", ");

export function MealLogger({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT(), locale = useLocale();
  const p = s.profile!;
  const [text, setText] = useState("");
  const period = isPeriodDay(s, s.day); // women only: on period days meals are breakfast / lunch / dinner
  const [mealType, setMealType] = useState<MealLog["mealType"]>(period ? "breakfast" : "sehri");
  useEffect(() => {
    setMealType((m) => (period ? (m === "sehri" ? "breakfast" : m === "iftar" ? "dinner" : m) : m === "breakfast" ? "sehri" : m === "dinner" ? "iftar" : m === "lunch" ? "snack" : m));
  }, [period]);
  const mealChoices: MealLog["mealType"][] = period ? ["breakfast", "lunch", "dinner", "snack"] : ["sehri", "iftar", "snack"];
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<MealItem[] | null>(null);
  const [info, setInfo] = useState<{ confidence: MealLog["confidence"]; assumptions: string; clarification: string | null; noItems?: boolean; unknown?: string[]; source: string } | null>(null);
  const [err, setErr] = useState("");
  const [photo, setPhoto] = useState<string | null>(null); // preview only; never stored
  const [dish, setDish] = useState("");

  // Downsize on the device first (faster upload, and the full-resolution photo never leaves the phone).
  function shrink(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 768 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
      img.src = url;
    });
  }
  async function onPhoto(file?: File) {
    if (!file) return;
    try { await analyse(await shrink(file)); } catch { setErr(t("Couldn't read the photo right now. You can type the meal instead.")); }
  }

  // Live camera (works on desktop webcams and phones; needs https or localhost)
  const [cam, setCam] = useState(false);
  const [camErr, setCamErr] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stopCam = () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()); streamRef.current = null; setCam(false); };
  useEffect(() => () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()); }, []);
  async function openCam() {
    setCamErr("");
    if (!navigator.mediaDevices?.getUserMedia) { setCamErr(t("Camera isn't available here. Use “Choose from device” instead.")); setCam(true); return; }
    setCam(true);
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = st;
      setTimeout(() => { if (videoRef.current) { videoRef.current.srcObject = st; videoRef.current.play().catch(() => {}); } }, 0);
    } catch { setCamErr(t("Couldn't open the camera. Allow camera access in your browser, or use “Choose from device”.")); }
  }
  async function snap() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const k = Math.min(1, 768 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    const image = c.toDataURL("image/jpeg", 0.82);
    stopCam();
    await analyse(image);
  }

  async function analyse(image: string) {
    setBusy(true); setErr(""); setItems(null); setInfo(null); setDish("");
    try {
      setPhoto(image);
      const r = await fetch("/api/meal/photo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image, locale }) });
      const j = await r.json();
      if (r.status === 429 && j.error === "busy") { setErr(t("The AI is busy right now. Please try again in about {n} seconds.", { n: j.wait ?? 20 })); return; }
      if (!r.ok) { setErr(t(j.error ?? "Couldn't read the photo right now. You can type the meal instead.")); return; }
      if (j.notFood) { setErr(t("That doesn't look like food. Try another photo.")); return; }
      setDish(j.dish ?? "");
      { // suggest the meal from the time of day (you can change it before saving)
        const tm = timesFor(new Date(), cityById(s.city)), now = nowMinutesPKT();
        setMealType(period ? (now < 11 * 60 ? "breakfast" : now < 16 * 60 ? "lunch" : "dinner") : now < tm.fajr + 45 ? "sehri" : now >= tm.maghrib - 20 && now < tm.maghrib + 120 ? "iftar" : "snack");
      }
      setItems(j.items);
      setInfo({ confidence: j.confidence, assumptions: j.assumptions, clarification: null, noItems: !j.items?.length, unknown: j.unknown ?? [], source: "photo" });
      if (!j.items?.length) setErr(t("We couldn't recognise the foods in this photo. Add them manually below."));
    } catch { setErr(t("Couldn't read the photo right now. You can type the meal instead.")); }
    finally { setBusy(false); }
  }

  // Voice: the browser's own speech recognition (free, no AI tokens) turns speech into text, then the normal parser reads it.
  const SR: any = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en-IN" | "ur-PK">(locale === "ur" ? "ur-PK" : "en-IN");
  const recRef = useRef<any>(null);
  useEffect(() => () => { try { recRef.current?.abort(); } catch {} }, []);
  function startVoice() {
    if (!SR) { setErr(t("Voice input isn't supported in this browser. Try Chrome or Edge, or type the meal.")); return; }
    if (listening) { recRef.current?.stop(); return; }
    setErr("");
    const rec = new SR();
    rec.lang = voiceLang; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    let heard = "";
    rec.onresult = (e: any) => { let txt = ""; for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript; heard = txt; setText(txt); };
    rec.onerror = (e: any) => {
      setListening(false);
      setErr(e.error === "not-allowed" || e.error === "service-not-allowed" ? t("Microphone permission was blocked. Allow it in your browser, or type the meal.") : e.error === "no-speech" ? t("I didn't hear anything. Tap the mic and try again.") : t("Voice input failed. You can type the meal instead."));
    };
    rec.onend = () => { setListening(false); if (heard.trim()) parse(heard.trim()); };
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { setListening(false); }
  }

  async function parse(override?: string) {
    const q = override ?? text;
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/meal/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: q, allergies: allergenSet(p).tags, allergyKeywords: allergenSet(p).keywords, allergyFoodIds: allergenSet(p).foodIds }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error ? t(j.error) : t("Could not parse")); return; }
      setItems(j.items); setInfo({ confidence: j.confidence, assumptions: j.assumptions, clarification: j.clarification, noItems: !j.items?.length, unknown: j.unknown ?? [], source: j.source });
    } catch {
      setErr(t("The AI is unavailable. You can add foods manually below.")); setItems([]); setInfo({ confidence: "low", assumptions: "", clarification: null, source: "manual" });
    } finally { setBusy(false); }
  }
  const nut = nutrition(items ?? []);
  const hits = items ? allergyHits(items, allergenSet(p).tags, allergenSet(p).keywords, allergenSet(p).foodIds) : [];
  const target = s.estimate?.target ?? 0;
  const eatenToday = nutrition(s.meals.filter((m) => m.day === s.day && m.confirmed).flatMap((m) => m.items)).kcal;
  const reached = target > 0 && eatenToday >= target;
  const willPass = target > 0 && !reached && eatenToday + nut.kcal > target;
  const [warnOpen, setWarnOpen] = useState(false);
  function save(force = false) {
    if (!items || !items.length) return;
    if (reached && !force) { setWarnOpen(true); return; }
    setWarnOpen(false);
    const log: MealLog = { id: uid(), day: s.day, mealType, items, text: text || dish, confidence: info?.confidence ?? "low", confirmed: true };
    update({ meals: [...s.meals, log] });
    setItems(null); setInfo(null); setText(""); setPhoto(null); setDish("");
  }
  const todays = s.meals.filter((m) => m.day === s.day);

  return (
    <div className="fade">
      <ScrollFlow>
        <Card3D intensity={6}>
          <span className="micro-label">{t("PLAIN-LANGUAGE PARSER")}</span>
          <h2 style={{ marginTop: 4 }}>{t("log")}</h2>
          <label>{t("Meal")}</label>
          <select value={mealType} onChange={(e) => setMealType(e.target.value as MealLog["mealType"])}>
            {mealChoices.map((m) => <option key={m} value={m}>{m === "snack" ? t(period ? "Snack" : "Snack / after Iftar") : t(m === "sehri" ? "Sehri" : m === "iftar" ? "Iftar" : m)}</option>)}
          </select>
          <label>{t("What did you eat?")}</label>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("2 rotis, one bowl daal and dahi at Sehri")} />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="gold" disabled={busy || !text.trim()} onClick={() => parse()}>{busy ? t("Understanding…") : t("Understand meal")}</button>
            <button type="button" className={`ghost mic-btn ${listening ? "listening" : ""}`} disabled={busy} onClick={startVoice}>{listening ? `⏹ ${t("Listening… tap to stop")}` : `🎤 ${t("Speak")}`}</button>
            <select aria-label={t("Voice language")} value={voiceLang} onChange={(e) => setVoiceLang(e.target.value as "en-IN" | "ur-PK")} disabled={listening} style={{ width: "auto", padding: "8px 10px" }}>
              <option value="en-IN">English</option>
              <option value="ur-PK">اردو</option>
            </select>
            <button type="button" className="ghost" disabled={busy} onClick={openCam}>📷 {t("Take a photo")}</button>
            <button type="button" className="ghost" disabled={busy} onClick={() => fileRef.current?.click()}>🖼️ {t("Choose from device")}</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
            <button className="ghost" onClick={() => { setItems([]); setInfo({ confidence: "low", assumptions: "", clarification: null, source: "manual" }); }}>{t("Enter manually")}</button>
          </div>
          <p className="muted" style={{ fontSize: "0.8rem", margin: "8px 0 0" }}>{t("Photos are sent to the AI only to identify the food and are not saved.")}</p>
          {err && <p className="err">{err}</p>}
        </Card3D>
      </ScrollFlow>

      {warnOpen && (
        <div className="cam-modal" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setWarnOpen(false)}>
          <div className="cam-box">
            <h3 style={{ marginTop: 0 }}>{t("🎯 Daily target reached")}</h3>
            <p>{t("You've already eaten about {eaten} kcal today, and your target is about {n} kcal. Do you still want to add this meal?", { eaten: eatenToday, n: target })}</p>
            <div className="row" style={{ justifyContent: "center", gap: 10 }}>
              <button className="ghost" onClick={() => setWarnOpen(false)}>{t("Go back")}</button>
              <button className="gold" onClick={() => save(true)}>{t("Add anyway")}</button>
            </div>
          </div>
        </div>
      )}

      {cam && (
        <div className="cam-modal" role="dialog" aria-modal="true" aria-label={t("Take a photo")} onClick={(e) => e.target === e.currentTarget && stopCam()}>
          <div className="cam-box">
            {camErr ? <p className="err" style={{ margin: 0 }}>{camErr}</p> : <video ref={videoRef} playsInline muted />}
            <div className="row" style={{ justifyContent: "center", gap: 10, marginTop: 12 }}>
              {!camErr && <button className="gold" onClick={snap}>{t("📸 Capture")}</button>}
              <button className="ghost" onClick={stopCam}>{t("Cancel")}</button>
            </div>
          </div>
        </div>
      )}

      {items && info && (
        <ScrollFlow>
          <Card3D intensity={5}>
            <h3>{t("Confirm foods & portions")}</h3>
            <label>{t("Which meal was this?")}</label>
            <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              {mealChoices.map((m) => (
                <button key={m} type="button" className={mealType === m ? "small" : "ghost small"} onClick={() => setMealType(m)}>
                  {m === "snack" ? t(period ? "Snack" : "Snack / after Iftar") : t(m)}
                </button>
              ))}
            </div>
            {photo && (
              <div className="photo-result">
                <img src={photo} alt={t("Your meal photo")} />
                <div>
                  {dish && <p style={{ margin: 0 }}><b>{t("This looks like:")}</b> {dish}</p>}
                  <p className="muted" style={{ margin: "4px 0 0" }}>{t("Check the foods and quantities below. Change anything that's off.")}</p>
                </div>
              </div>
            )}
            {info.clarification && (
              <div className="warn">
                {info.noItems || !info.unknown?.length
                  ? t("We couldn't recognise those foods. Please add items manually from the catalogue.")
                  : t("We couldn't find: {list}. Please pick the closest food or skip it.", { list: info.unknown.join(locale === "ur" ? "، " : ", ") })}
              </div>
            )}
            {hits.length > 0 && <div className="urgent"><b>{t("Allergy warning:")}</b> {t("this meal includes {list}, which you excluded.", { list: hits.map((h) => t(h)).join(locale === "ur" ? "، " : ", ") })}</div>}
            <table><tbody>
              {items.map((it, i) => {
                const f = foodById(it.foodId)!;
                return (
                  <tr key={i}>
                    <td>{foodLabel(f, it.foodId, locale)}<br /><span className="muted">{t("per {unit}", { unit: unitLabel(f.unit, locale) })}{f.note ? ` · ${t(f.note)}` : ""}</span></td>
                    <td style={{ width: 90 }}>
                      <NumField min={0.25} step={0.25} width={64} value={it.qty} onChange={(v) => setItems(items.map((x, j) => j === i ? { ...x, qty: Math.max(0, Number(v)) } : x))} />
                    </td>
                    <td style={{ width: 40 }}>
                      <button className="ghost small" aria-label={t("remove")} onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody></table>
            <label>{t("Add a food")}</label>
            <select value="" onChange={(e) => e.target.value && setItems([...items, { foodId: e.target.value, qty: 1 }])}>
              <option value="">{t("Choose…")}</option>
              {FOODS.map((f) => <option key={f.id} value={f.id}>{foodLabel(f, f.id, locale)} ({unitLabel(f.unit, locale)})</option>)}
            </select>
            <p style={{ marginTop: 12 }}><b>{t("≈ {kcal} kcal", { kcal: nut.kcal })}</b>{t(" · P {p} g · C {c} g · F {f} g · confidence: {conf}", { p: nut.protein, c: nut.carbs, f: nut.fat, conf: t(info.confidence) })}</p>
            {info.assumptions && (locale === "en" || t(info.assumptions) !== info.assumptions) && <p className="muted">{t("Assumptions: {text}", { text: t(info.assumptions) })}</p>}
            <p className="muted">{t("Estimate only; recipe, oil and portion size vary. Parsed by: {source}.", { source: t(info.source === "photo" ? "Groq vision (validated against catalogue)" : info.source === "groq" ? "Groq (validated against catalogue)" : info.source === "fallback" ? "local catalogue matcher" : "manual entry") })}</p>
            {reached && <div className="warn" style={{ marginTop: 10 }}>{t("⚠️ Your daily target is already reached ({eaten} of ~{n} kcal). Adding more is up to you, but consider stopping here.", { eaten: eatenToday, n: target })}</div>}
            {willPass && <div className="warn" style={{ marginTop: 10 }}>{t("⚠️ This meal takes you past today's target (~{n} kcal): {eaten} + {add} kcal.", { n: target, eaten: eatenToday, add: nut.kcal })}</div>}
            <button disabled={!items.length} onClick={() => save()}>{reached ? t("Add anyway") : t("Confirm & save")}</button>
          </Card3D>
        </ScrollFlow>
      )}

      <ExpandTool
        eyebrow={t("DAY LOG")}
        title={t("Today's meals")}
        badge={<span className="pill amber">{t("{n} logged", { n: todays.length })}</span>}
        defaultOpen
      >
        {todays.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>{t("Nothing logged yet.")}</p>
        ) : (
          todays.map((m) => (
            <div key={m.id} className="opt-line">
              <span className="pill">{t(m.mealType)}</span>
              {fmtItems(m.items, locale)}
              <br />
              <span className="muted">{t("≈ {kcal} kcal · {conf} confidence", { kcal: nutrition(m.items).kcal, conf: t(m.confidence) })}</span>{" "}
              <button className="ghost small" onClick={() => update({ meals: s.meals.filter((x) => x.id !== m.id) })}>{t("delete")}</button>
            </div>
          ))
        )}
      </ExpandTool>
    </div>
  );
}

export function HealthScreen({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT(), locale = useLocale();
  const p = s.profile!;
  const has = (c: string) => p.conditions.includes(c);
  const [gv, setGv] = useState(""), [gu, setGu] = useState("mg/dL"), [gc, setGc] = useState("");
  // Demo account: sample values are pre-filled so judges can press "Add reading" straight away.
  const demo = s.readings.some((r) => r.id.startsWith("demo-"));
  const [sys, setSys] = useState(demo ? "126" : ""), [dia, setDia] = useState(demo ? "80" : ""), [bc, setBc] = useState(demo ? "before Iftar" : "");
  const add = (r: Omit<Reading, "id" | "day" | "ts">) => update({ readings: [...s.readings, { ...r, id: uid(), day: s.day, ts: Date.now() }] });
  const glu = s.readings.filter((r) => r.type === "glucose"), bp = s.readings.filter((r) => r.type === "bp");
  const review = needsClinicianReview(p);

  return (
    <div className="fade">
      <ScrollFlow>
        <Card3D intensity={6}>
          <span className="micro-label">{t("CLINICAL GUARDRAILS")}</span>
          <h2 style={{ marginTop: 4 }}>{t("Health & safety")}</h2>
          {review ? (
            <div className="warn">
              <b>{t("Clinician checkpoint.")}</b> {t(CLINICIAN_CHECKPOINT)}
              {needsStrongReview(p) && " " + t("Because of your conditions, we show general meal ideas only and no condition-specific meal prescriptions.")}
              <label className="chk">
                <input type="checkbox" checked={p.clinicianStatus === "discussed"} onChange={(e) => update({ profile: { ...p, clinicianStatus: e.target.checked ? "discussed" : "not_yet" } })} />
                {t("I have discussed fasting with my clinician")}
              </label>
              <p className="muted">{t("Ticking this only records your own note. It does not mean the app has cleared you to fast.")}</p>
            </div>
          ) : (
            <p className="muted">{t("No conditions selected. You can add conditions from “Edit profile”. General education only; this app does not assess fitness to fast.")}</p>
          )}
          {(p.customConditions ?? []).length > 0 && (
            <div style={{ marginTop: 12 }}>
              <b>{t("Other health notes you shared")}</b>
              <div className="allergy-grid">
                {(p.customConditions ?? []).map((c) => (
                  <div key={c.id} className={`allergy-card ${STRONG_REVIEW_GROUPS.includes(c.group) ? "severe" : ""}`}>
                    <span className="allergy-em" aria-hidden="true">🩺</span>
                    <b>{locale === "ur" && c.nameUr ? c.nameUr : c.name}</b>
                    <div className="allergy-meta">
                      {c.medicalName && c.medicalName.toLowerCase() !== c.name.toLowerCase() && <span className="pill">{c.medicalName}</span>}
                      <span className="pill">{t(GROUP_LABELS[c.group] ?? "Other")}</span>
                    </div>
                    <span className="muted allergy-kw">{locale === "ur" ? (c.summaryUr ?? t("A health condition you described. Please discuss fasting and eating with your clinician.")) : c.summary}</span>
                    <span className="muted allergy-kw">👩‍⚕️ {t("Discuss fasting and eating with your clinician.")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {review && (
            <>
              <label>{t("Clinician-approved monitoring instructions (optional, entered by you)")}</label>
              <textarea rows={2} value={p.clinicianNotes} onChange={(e) => update({ profile: { ...p, clinicianNotes: e.target.value } })} placeholder={t("Copy exactly what your clinician told you. The app does not invent thresholds.")} />
            </>
          )}
          <div className="urgent" style={{ marginTop: 10, marginBottom: 0 }}><b>{t("When to get help.")}</b> {t(URGENT_PANEL)}</div>
        </Card3D>
      </ScrollFlow>

      {has("diabetes") && (
        <ExpandTool eyebrow={t("SELF-MONITORING")} title={t("Glucose log")} defaultOpen>
          <p className="muted">{t("Logging and education only. No dose calculations or treatment advice, and no universal thresholds.")}</p>
          <div className="grid">
            <div><label>{t("Reading")}</label><NumField min={0} step={1} value={gv} width={84} onChange={setGv} /></div>
            <div><label>{t("Unit")}</label><select value={gu} onChange={(e) => setGu(e.target.value)}><option>mg/dL</option><option>mmol/L</option></select></div>
            <div><label>{t("Context (optional)")}</label><input value={gc} onChange={(e) => setGc(e.target.value)} placeholder={t("before Iftar")} /></div>
          </div>
          <button style={{ marginTop: 10 }} disabled={!gv || Number(gv) <= 0} onClick={() => { add({ type: "glucose", value: Number(gv), unit: gu, context: gc }); setGv(""); setGc(""); }}>{t("Add reading")}</button>
          <div style={{ marginTop: 12 }}><LineChart label="glucose readings" data={glu.map((r, i) => ({ x: i, y: r.value }))} /></div>
          <p className="muted">{t("Follow your clinician's plan for what to do with these numbers. Hypoglycaemia, high readings and dehydration need individual guidance from your care team.")}</p>
        </ExpandTool>
      )}

      {has("hypertension") && (
        <ExpandTool eyebrow={t("SELF-MONITORING")} title={t("Blood-pressure log")} defaultOpen>
          <div className="grid">
            <div><label>{t("Systolic")}</label><NumField min={0} step={1} value={sys} width={72} onChange={setSys} /></div>
            <div><label>{t("Diastolic")}</label><NumField min={0} step={1} value={dia} width={72} onChange={setDia} /></div>
            <div><label>{t("Context (optional)")}</label><input value={bc} onChange={(e) => setBc(e.target.value)} placeholder={t("after Sehri")} /></div>
          </div>
          <button style={{ marginTop: 10 }} disabled={!sys || !dia || Number(sys) <= 0 || Number(dia) <= 0} onClick={() => { add({ type: "bp", value: Number(sys), value2: Number(dia), unit: "mmHg", context: bc }); setSys(""); setDia(""); setBc(""); }}>{t("Add reading")}</button>
          <div style={{ marginTop: 12 }}><LineChart label="systolic readings" data={bp.map((r, i) => ({ x: i, y: r.value }))} /></div>
          <h3 style={{ marginTop: 12 }}>{t("Lower-sodium ideas (general education)")}</h3>
          <ul>{LOW_SODIUM_SWAPS.map((x) => <li key={x}>{t(x)}</li>)}</ul>
          <p className="muted">{t("Discuss fasting and medication timing with your treating clinician before Ramadan. Never change, skip, delay or double medication based on this app.")}</p>
        </ExpandTool>
      )}

      {has("low_appetite") && (
        <ExpandTool eyebrow={t("GENTLE NOURISHMENT")} title={t("Low appetite")} defaultOpen>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>{t("Choose smaller, flexible portions and nourishing options like khichdi, dahi, milk or fruit chaat.")}</li>
            <li>{t("Don't force a large meal.")}</li>
            <li>{t("If low appetite is new, lasting, or comes with other symptoms, please see a doctor or dietitian.")}</li>
          </ul>
        </ExpandTool>
      )}

      {s.readings.length > 0 && (
        <ExpandTool eyebrow={t("LOG HISTORY")} title={t("Reading history")} badge={<span className="pill">{s.readings.length}</span>} defaultOpen={false}>
          <table><tbody>
            {[...s.readings].reverse().slice(0, 15).map((r) => (
              <tr key={r.id}>
                <td>{t("Day {n}", { n: r.day })}</td>
                <td>{r.type === "bp" ? `${r.value}/${r.value2}` : r.value} {r.unit}</td>
                <td>{r.context}</td>
                <td><button className="ghost small" onClick={() => update({ readings: s.readings.filter((x) => x.id !== r.id) })}>✕</button></td>
              </tr>
            ))}
          </tbody></table>
        </ExpandTool>
      )}
      {periodEnabled(p) && (
        <ScrollFlow>
          <Card3D intensity={5} className="pink-card">
            <span className="micro-label">{t("PERIOD TRACKER")}</span>
            <h3 style={{ marginTop: 4 }}>🌸 {t("Period days")}</h3>
            <p className="muted" style={{ marginTop: 0 }}>{t("When your period starts, tap “I have my period today” on the Today page and we'll switch to iron-rich meals. Private, and optional.")}</p>
            <PeriodToggle ctx={ctx} />
          </Card3D>
        </ScrollFlow>
      )}
      <DocReader ctx={ctx} />
      <ClinicianReport ctx={ctx} />
    </div>
  );
}

export function ProgressScreen({ ctx }: { ctx: Ctx }) {
  const { s } = ctx;
  const t = useT(), locale = useLocale();
  const est = s.estimate!;
  const pdays = myPeriodDays(s);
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
          <span className="micro-label">{t("RAMADAN OVERVIEW")}</span>
          <h2 style={{ marginTop: 4 }}>{t("30-day calendar")}</h2>
          <div className="cal" style={{ marginBottom: 10 }}>
            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
              <div key={d} className={`${logged.has(d) ? "done" : ""} ${d === s.day ? "cur" : ""} ${pdays.includes(d) ? "period" : ""}`}>{d}</div>
            ))}
          </div>
          <p className="muted" style={{ margin: 0 }}>{t("Filled = you logged a meal or check-in. No streak pressure: your health and clinician's advice come first.")}{pdays.length > 0 && <> {t("Rose outline = period days.")}</>}</p>
        </Card3D>
      </ScrollFlow>

      <WeeklySummary ctx={ctx} />

      <div className="grid-2">
        <ExpandTool eyebrow={t("NUTRITION TREND")} title={t("Estimated kcal per logged day")} defaultOpen>
          <Bars data={kcalByDay} target={est.target} unit="kcal" />
          <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>{t("Tap or hover a bar for exact kcal. Dashed amber line = your estimated target ({n} kcal).", { n: est.target })}</p>
        </ExpandTool>

        <ExpandTool eyebrow={t("HYDRATION CONSISTENCY")} title={t("Water slots completed")} defaultOpen>
          <Bars data={hydByDay} target={4} unit="slots" />
          <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>{t("Shows how many of your 4 hydration reminders (Iftar → Sehri) were completed each day.")}</p>
        </ExpandTool>
      </div>

      <ExpandTool eyebrow={t("WELLNESS SIGNALS")} title={t("Energy, appetite & sleep")} defaultOpen>
        <div className="grid-2">
          <div>
            <span className="micro-label" style={{ marginBottom: 4 }}>{t("ENERGY (1–5)")}</span>
            <LineChart label="energy" data={ci.map((c) => ({ x: c.day, y: c.energy }))} unit="/5" />
          </div>
          <div>
            <span className="micro-label" style={{ marginBottom: 4 }}>{t("APPETITE (1–5)")}</span>
            <LineChart label="appetite" data={ci.map((c) => ({ x: c.day, y: c.appetite }))} unit="/5" />
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <span className="micro-label" style={{ marginBottom: 4 }}>{t("SLEEP (HOURS)")}</span>
          <LineChart label="sleep" data={ci.map((c) => ({ x: c.day, y: c.sleep }))} unit="h" />
        </div>
        <p className="muted" style={{ margin: "8px 0 0" }}>{t("Averages: energy {e}/5 · appetite {a}/5 · sleep {s} h. Self-reported trends, not medical predictions.", { e: avg("energy"), a: avg("appetite"), s: avg("sleep") })}</p>
      </ExpandTool>

      <EidPlan ctx={ctx} />

      <ExpandTool eyebrow={t("ADAPTATION LOG")} title={t("Plan adjustments so far")} badge={<span className="pill amber">{adj.length}</span>} defaultOpen>
        {adj.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>{t("None yet. Do a check-in to see how the plan adapts.")}</p>
        ) : (
          adj.map((a, i) => {
            const x = adjText(a, t, locale);
            return <div key={i} className="why"><b>{t("Day {n}", { n: a.day })}: {x.change}</b><br />{x.reason}</div>;
          })
        )}
      </ExpandTool>

      {s.day >= 22 && (
        <ScrollFlow>
          <Card3D dark intensity={7}>
            <h3>{t("Post-Ramadan transition")}</h3>
            <p className="muted" style={{ margin: 0 }}>{t("You've logged {n} days. Keep the habits that worked (balanced Sehri, regular hydration) and review your plan with a dietitian or your clinician if you have a health condition.", { n: logged.size })}</p>
          </Card3D>
        </ScrollFlow>
      )}
    </div>
  );
}
