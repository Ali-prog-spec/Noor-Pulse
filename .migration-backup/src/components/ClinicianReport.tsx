"use client";
import { foodById } from "@/lib/foods";
import { myPeriodDays } from "@/lib/period";
import { nutrition } from "@/lib/rules";
import { CONDITION_LABELS, DISCLAIMER } from "@/lib/safety";
import { useT } from "./LocaleContext";
import { ExpandTool } from "./Motion";
import type { Ctx } from "./store";

const avg = (xs: number[], d = 1) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(d) : "n/a");

/** One-page printable summary for a doctor (browser "Save as PDF"). Written in English for the clinician; nothing is uploaded. */
export default function ClinicianReport({ ctx }: { ctx: Ctx }) {
  const { s } = ctx;
  const t = useT();
  const p = s.profile!, est = s.estimate!;
  const ci = [...s.checkins].sort((a, b) => a.day - b.day);
  const mealDays = Array.from(new Set(s.meals.filter((m) => m.confirmed).map((m) => m.day)));
  const perDay = mealDays.map((d) => nutrition(s.meals.filter((m) => m.day === d && m.confirmed).flatMap((m) => m.items)));
  const hyd = Object.values(s.hydration).map((a) => a.filter(Boolean).length);
  const conditions = [...p.conditions.map((c) => CONDITION_LABELS[c] ?? c), ...(p.customConditions ?? []).map((c) => c.medicalName ? `${c.name} (${c.medicalName})` : c.name)];
  const allergies = [...p.allergies, ...(p.customAllergies ?? []).map((a) => a.name)];
  const adjustments = s.plan.flatMap((d) => d.adjustments).slice(-6);
  const symptoms = ci.filter((c) => c.symptoms?.trim()).slice(-5);
  const glu = s.readings.filter((r) => r.type === "glucose").slice(-6), bp = s.readings.filter((r) => r.type === "bp").slice(-6);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const pdays = myPeriodDays(s);
  const usual = (p.usualFoods ?? []).map((i) => foodById(i.foodId)?.name).filter(Boolean).join(", ");

  return (
    <>
      <ExpandTool eyebrow={t("FOR YOUR DOCTOR")} title={t("Clinician summary (PDF)")} defaultOpen={false}>
        <p className="muted" style={{ marginTop: 0 }}>{t("A one-page summary of your profile, meal log, check-ins and readings to bring to a doctor. It opens your browser's print dialog: choose “Save as PDF”. Nothing is uploaded.")}</p>
        <button className="gold" onClick={() => window.print()}>{t("📄 Download summary (PDF)")}</button>
      </ExpandTool>

      <div className="print-report" aria-hidden="true">
        <h1>Noor Pulse — Ramadan summary for clinician</h1>
        <p className="pr-sub">Generated {today} · Ramadan day {s.day} of 30 · Self-reported data and app estimates</p>

        <h2>Profile</h2>
        <p>{p.age} y · {p.sex} · {p.heightCm} cm · {p.weightKg} kg · diet: {p.diet === "vegetarian" ? "vegetarian" : "no restriction"} · activity: {p.activity} · usual sleep {p.sleepHours} h</p>
        <p><b>Conditions listed:</b> {conditions.length ? conditions.join("; ") : "none"}{p.diabetesType && p.conditions.includes("diabetes") ? ` (diabetes: ${p.diabetesType})` : ""}</p>
        <p><b>Allergies:</b> {allergies.length ? allergies.join("; ") : "none listed"}</p>
        <p><b>Discussed with clinician before Ramadan:</b> {p.clinicianStatus === "discussed" ? "yes" : "not yet"}{p.clinicianNotes ? ` · Notes: ${p.clinicianNotes}` : ""}</p>
        {usual && <p><b>Usual foods:</b> {usual}</p>}
        {pdays.length > 0 && <p><b>Period days marked during Ramadan:</b> {pdays.join(", ")} (these days are not fasting days in the app)</p>}

        <h2>Energy estimate (app, not prescriptive)</h2>
        <p>Estimated daily need ≈ {est.tdee} kcal; Ramadan target ≈ {est.target} kcal (range {est.low}–{est.high}); protein {est.proteinLow}–{est.proteinHigh} g.</p>

        <h2>What was logged</h2>
        <p>Meals logged on {mealDays.length} day(s), average ≈ {avg(perDay.map((n) => n.kcal), 0)} kcal · protein ≈ {avg(perDay.map((n) => n.protein), 0)} g on those days.</p>
        <p>Check-ins: {ci.length} · average energy {avg(ci.map((c) => c.energy))}/5 · appetite {avg(ci.map((c) => c.appetite))}/5 · sleep {avg(ci.map((c) => c.sleep))} h · Sehri missed on {ci.filter((c) => c.missedSehri && !pdays.includes(c.day)).length} day(s) · water reminders completed on average {avg(hyd)} of 4 per day.</p>
        {symptoms.length > 0 && <p><b>Symptoms noted:</b> {symptoms.map((c) => `day ${c.day}: ${c.symptoms.trim()}`).join("; ")}</p>}

        {(glu.length > 0 || bp.length > 0) && (
          <>
            <h2>Readings entered by the user</h2>
            {glu.length > 0 && <p><b>Glucose:</b> {glu.map((r) => `day ${r.day}: ${r.value} ${r.unit}${r.context ? ` (${r.context})` : ""}`).join("; ")}</p>}
            {bp.length > 0 && <p><b>Blood pressure:</b> {bp.map((r) => `day ${r.day}: ${r.value}/${r.value2 ?? "?"} ${r.unit}${r.context ? ` (${r.context})` : ""}`).join("; ")}</p>}
          </>
        )}

        {adjustments.length > 0 && (
          <>
            <h2>Recent plan adjustments</h2>
            <ul>{adjustments.map((a, i) => <li key={i}>Day {a.day}: {a.change}</li>)}</ul>
          </>
        )}
        <p className="pr-foot">{DISCLAIMER} This summary contains self-reported entries and rough estimates; it is not a diagnosis or a medical record.</p>
      </div>
    </>
  );
}
