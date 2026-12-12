"use client";
import { foodById } from "@/lib/foods";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { DISCLAIMER } from "@/lib/safety";
import { nutrition } from "@/lib/rules";
import { groceryList } from "@/lib/grocery";
import { periodEnabled, periodPlan } from "@/lib/period";
import { ramadanDay } from "@/lib/ramadan";
import { makePdf, type PdfBlock, type PdfRow } from "@/lib/pdfdoc";
import PdfDownload from "./PdfDownload";
import { useLocale, useT } from "./LocaleContext";
import type { MealItem } from "@/lib/types";
import type { Ctx } from "./store";

/** Settings card: export the whole 30-day plan as a PDF (the browser's "Save as PDF"), so it can be used without the website. Nothing is uploaded. */
export default function PlanExport({ ctx }: { ctx: Ctx }) {
  const { s } = ctx;
  const t = useT(), locale = useLocale();
  const ur = locale === "ur";
  const p = s.profile, est = s.estimate;
  if (!p || !est || !s.plan.length) return null;

  const lab = (id: string) => foodLabel(foodById(id), id, locale);
  const line = (items: MealItem[], scale = 1) => items.map((i) => { const f = foodById(i.foodId); return `${Math.round(i.qty * scale * 10) / 10} ${f ? unitLabel(f.unit, locale) : ""} ${lab(i.foodId)}`.replace(/\s+/g, " "); }).join(" · ");
  const kcal = (items: MealItem[], scale = 1) => nutrition(items, scale).kcal;
  const perDay = periodEnabled(p) ? new Set(s.period) : new Set<number>();
  const start = s.startDate ? new Date(s.startDate + "T00:00:00") : null;
  const dateOf = (d: number) => start ? new Date(start.getTime() + (d - 1) * 86400000).toLocaleDateString(ur ? "ur-PK" : "en-GB", { day: "numeric", month: "short" }) : "";
  const weeks = [[1, 7], [8, 14], [15, 21], [22, 30]];
  const today = new Date().toLocaleDateString(ur ? "ur-PK" : "en-GB", { day: "numeric", month: "long", year: "numeric" });

  async function buildPdf(): Promise<Blob> {
    {
      const blocks: PdfBlock[] = [
        { k: "title", text: t("Noor Pulse — my 30-day Ramadan plan") },
        { k: "sub", text: `${t("Created {date}", { date: today })} · ${t("Daily target ≈ {n} kcal", { n: est!.target })}${ramadanDay(s.startDate).before > 0 ? "" : ` · ${t("Day {n}", { n: s.day })}`}` },
        { k: "note", text: `${t("Everything here is estimated by AI.")} ${t("Quantities, calories and prices are approximate. This is not medical advice.")}` },
      ];
      for (const [a, b] of weeks) {
        const g = groceryList(s.plan, a, b, p!, [...perDay], s.periodMeals);
        const cost = g.reduce((x, l) => x + l.cost, 0);
        blocks.push({ k: "h2", text: t("Days {a}–{b}", { a, b }), side: `≈ ${t("groceries Rs {n}", { n: cost.toLocaleString("en-PK") })}` });
        for (const d of s.plan.filter((x) => x.day >= a && x.day <= b)) {
          const per = perDay.has(d.day);
          const pm = per ? (s.periodMeals?.[d.day] ?? periodPlan(p!)) : null;
          const head = `${t("Day {n}", { n: d.day })}${dateOf(d.day) ? " · " + dateOf(d.day) : ""}${per ? " · " + t("period day") : ""}`;
          const rows: PdfRow[] = [];
          if (pm) (["breakfast", "lunch", "dinner", "snack"] as const).forEach((k) => { if (pm[k][0]) rows.push({ label: t(k), text: line(pm[k][0]), side: `≈ ${kcal(pm[k][0])} kcal` }); });
          else (["sehri", "iftar"] as const).forEach((k) => d[k].slice(0, 2).forEach((opt, i) => rows.push({ label: `${t(k)}${d[k].length > 1 ? ` ${i + 1}` : ""}`, text: line(opt, d.scale[k]), side: `≈ ${kcal(opt, d.scale[k])} kcal` })));
          blocks.push({ k: "group", head, rows });
        }
      }
      blocks.push({ k: "foot", text: `${DISCLAIMER} ${t("Plans adapt as you log meals and check in on the website; this PDF is a snapshot from {date}.", { date: today })}` });
      return makePdf(blocks, { rtl: ur, footer: "Noor Pulse" });
    }
  }

  return (
    <>
      <div className="card">
        <h3>📄 {t("Export my 30-day plan (PDF)")}</h3>
        <p className="muted" style={{ marginTop: 0 }}>{t("Get your whole Ramadan plan as a PDF to keep on your phone or print, so you can follow it without the website. It is made on your device and works on iPhone, Android and computers. Nothing is uploaded.")}</p>
        <PdfDownload label={t("📄 Create plan PDF")} filename="Noor-Pulse-30-day-plan.pdf" build={buildPdf} />
      </div>
    </>
  );
}
