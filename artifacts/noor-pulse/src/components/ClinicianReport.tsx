"use client";
import { foodById } from "@/lib/foods";
import { myPeriodDays } from "@/lib/period";
import { nutrition } from "@/lib/rules";
import { CONDITION_LABELS, DISCLAIMER } from "@/lib/safety";
import { makePdf, type PdfBlock } from "@/lib/pdfdoc";
import PdfDownload from "./PdfDownload";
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

  async function buildPdf(): Promise<Blob> {
    const B: PdfBlock[] = [
      { k: "title", text: "Noor Pulse — Ramadan summary for clinician" },
      { k: "sub", text: `Generated ${today} · Ramadan day ${s.day} of 30 · Self-reported data and app estimates` },
      { k: "h2", text: "Profile" },
      { k: "para", text: `${p.age} y · ${p.sex} · ${p.heightCm} cm · ${p.weightKg} kg · diet: ${p.diet === "vegetarian" ? "vegetarian" : "no restriction"} · activity: ${p.activity} · usual sleep ${p.sleepHours} h` },
      { k: "para", text: `Conditions listed: ${conditions.length ? conditions.join("; ") : "none"}${p.diabetesType && p.conditions.includes("diabetes") ? ` (diabetes: ${p.diabetesType})` : ""}` },
      { k: "para", text: `Allergies: ${allergies.length ? allergies.join("; ") : "none listed"}` },
      { k: "para", text: `Discussed with clinician before Ramadan: ${p.clinicianStatus === "discussed" ? "yes" : "not yet"}${p.clinicianNotes ? ` · Notes: ${p.clinicianNotes}` : ""}` },
    ];
    if (usual) B.push({ k: "para", text: `Usual foods: ${usual}` });
    if (pdays.length) B.push({ k: "para", text: `Period days marked during Ramadan: ${pdays.join(", ")} (these days are not fasting days in the app)` });
    B.push({ k: "h2", text: "Energy estimate (app, not prescriptive)" },
      { k: "para", text: `Estimated daily need ≈ ${est.tdee} kcal; Ramadan target ≈ ${est.target} kcal (range ${est.low}–${est.high}); protein ${est.proteinLow}–${est.proteinHigh} g.` },
      { k: "h2", text: "What was logged" },
      { k: "para", text: `Meals logged on ${mealDays.length} day(s), average ≈ ${avg(perDay.map((n) => n.kcal), 0)} kcal · protein ≈ ${avg(perDay.map((n) => n.protein), 0)} g on those days.` },
      { k: "para", text: `Check-ins: ${ci.length} · average energy ${avg(ci.map((c) => c.energy))}/5 · appetite ${avg(ci.map((c) => c.appetite))}/5 · sleep ${avg(ci.map((c) => c.sleep))} h · Sehri missed on ${ci.filter((c) => c.missedSehri && !pdays.includes(c.day)).length} day(s) · water reminders completed on average ${avg(hyd)} of 4 per day.` });
    if (symptoms.length) B.push({ k: "para", text: `Symptoms noted: ${symptoms.map((c) => `day ${c.day}: ${c.symptoms.trim()}`).join("; ")}` });
    if (glu.length || bp.length) {
      B.push({ k: "h2", text: "Readings entered by the user" });
      if (glu.length) B.push({ k: "para", text: `Glucose: ${glu.map((r) => `day ${r.day}: ${r.value} ${r.unit}${r.context ? ` (${r.context})` : ""}`).join("; ")}` });
      if (bp.length) B.push({ k: "para", text: `Blood pressure: ${bp.map((r) => `day ${r.day}: ${r.value}/${r.value2 ?? "?"} ${r.unit}${r.context ? ` (${r.context})` : ""}`).join("; ")}` });
    }
    if (adjustments.length) { B.push({ k: "h2", text: "Recent plan adjustments" }); adjustments.forEach((a) => B.push({ k: "para", text: `• Day ${a.day}: ${a.change}` })); }
    B.push({ k: "foot", text: `${DISCLAIMER} This summary contains self-reported entries and rough estimates; it is not a diagnosis or a medical record.` });
    return makePdf(B, { footer: "Noor Pulse · clinician summary" });
  }

  return (
    <>
      <ExpandTool eyebrow={t("FOR YOUR DOCTOR")} title={t("Clinician summary (PDF)")} defaultOpen={false}>
        <p className="muted" style={{ marginTop: 0 }}>{t("A one-page summary of your profile, meal log, check-ins and readings to bring to a doctor. It is made on your device and works on iPhone, Android and computers. Nothing is uploaded.")}</p>
        <PdfDownload label={t("📄 Download summary (PDF)")} filename="Noor-Pulse-clinician-summary.pdf" build={buildPdf} />
      </ExpandTool>

    </>
  );
}
