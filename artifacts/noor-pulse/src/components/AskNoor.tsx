"use client";
import { useState } from "react";
import { foodById } from "@/lib/foods";
import { foodLabel } from "@/lib/i18n";
import { targetSlots, type AskDay, type AskResult } from "@/lib/ask";
import { periodEnabled, periodPlan, periodSwitch } from "@/lib/period";
import type { MealItem } from "@/lib/types";
import { useLocale, useT } from "./LocaleContext";
import { nutrition } from "@/lib/rules";
import { Card3D, ScrollFlow } from "./Motion";
import type { Ctx } from "./store";

const PERIOD_EXAMPLE = "I have period cramps and feel tired. What should I eat?";
const PERIOD_FOOD_EXAMPLE = "I have my period today and want to eat cake";
// "I have my period", "got my period", "period started", Roman Urdu "mahwari / period aa gaya / period hain"
const PERIOD_INTENT = /\b(i have (my |a )?(period|periods)|i('| a)?m on (my )?(period|periods)|got (my |a )?period|period (started|began|today)|my period (is|has|started)|on my period|mahwari|maahwari|period (aa|a) (gaya|gayi|gai)|(mujhe|meri) (period|periods|mahwari))/i;
const EXAMPLES = ["I'm going out with friends for Sehri and will probably eat nahari", "I don't want egg at Sehri today", "Biryani instead of daal at Iftar", "Something lighter for Iftar", "No chicken from now on"];

export default function AskNoor({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT(), locale = useLocale();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<AskResult | null>(null);
  const [done, setDone] = useState(false);
  const p = s.profile!;
  const female = periodEnabled(p);
  const [before, setBefore] = useState<AskDay | null>(null);
  // Plan days from today on; period days carry their regular meals (period data is sent only so Noor can suggest suitable meals).
  const todayMarked = s.period.includes(s.day);
  // "I have my period" + a food wish: today becomes a period day first (what she asked for earlier is carried over or left out with a reason).
  const switchFor = () => periodSwitch(s.plan.find((d) => d.day === s.day), s.day, p, s.periodMeals?.[s.day], t, (id) => foodLabel(foodById(id), id, locale));
  const [willMark, setWillMark] = useState<ReturnType<typeof periodSwitch> | null>(null);
  const sendDays = (mark?: ReturnType<typeof periodSwitch> | null): AskDay[] => s.plan.slice(s.day - 1).map((d) => {
    const per = female && (s.period.includes(d.day) || (!!mark && d.day === s.day));
    const meals = mark && d.day === s.day && !s.period.includes(d.day) ? mark.meals : s.periodMeals?.[d.day] ?? periodPlan(p);
    return { day: d.day, sehri: d.sehri, iftar: d.iftar, ...(per ? { isPeriod: true, period: meals } : {}) };
  });
  const slotOf = (d: AskDay, k: string): MealItem[][] => (d.isPeriod ? (d.period as any)?.[k] ?? [] : (d as any)[k] ?? []);
  const name = (id: string) => foodLabel(foodById(id), id, locale);

  async function ask(q = text) {
    const query = q.trim();
    if (!query || busy) return;
    if (!female && PERIOD_INTENT.test(query)) { setRes(null); setDone(false); setErr(t("Period tracking isn't turned on for this profile. It's for women, and for anyone who turns it on in Settings. You can still ask about any other change to your plan.")); return; }
    setBusy(true); setErr(""); setRes(null); setDone(false);
    const mark = female && !todayMarked && PERIOD_INTENT.test(query) ? switchFor() : null;
    setWillMark(mark);
    const sent = sendDays(mark);
    setBefore(sent[0]);
    try {
      const r = await fetch("/api/plan/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: query, locale,
          profile: { allergies: p.allergies, customAllergies: p.customAllergies, conditions: p.conditions, diet: p.diet },
          days: sent,
          periodToday: !!mark,
        }),
      });
      const j = await r.json();
      if (!r.ok) setErr(t(j.error ?? "Noor couldn't answer right now. Please try again."));
      else setRes(j);
    } catch { setErr(t("Noor couldn't answer right now. Please try again.")); }
    setBusy(false);
  }

  function apply() {
    if (!res) return;
    const byDay = new Map(res.days.map((d) => [d.day, d]));
    const rm = res.change.remove.map(name).join(", ");
    const ad = res.change.add.map((a) => name(a.foodId)).join(", ");
    const change = res.change.replace?.length ? t("Ask Noor: new {meal} options", { meal: t(res.change.meal) }) : rm && ad ? t("Ask Noor: {a} → {b}", { a: rm, b: ad }) : rm ? t("Ask Noor: removed {a}", { a: rm }) : t("Ask Noor: added {a}", { a: ad });
    const mark = willMark;
    const asked: MealItem[] = [...res.change.add, ...(res.change.replace?.[0] ?? [])];
    update((st) => {
      const periodMeals = { ...(st.periodMeals ?? {}) };
      if (mark) periodMeals[st.day] = mark.meals;
      for (const nd of res.days) if (nd.isPeriod && nd.period) periodMeals[nd.day] = nd.period;
      const addsAsk = res.days.length > 0;
      return {
        periodMeals,
        ...(mark && !st.period.includes(st.day) ? { period: [...st.period, st.day].sort((a, b) => a - b) } : {}),
        plan: st.plan.map((d) => {
          const nd = byDay.get(d.day);
          const today = d.day === st.day;
          let adj = d.adjustments;
          if (mark && today) adj = [...adj.filter((a) => a.ruleId !== "period_switch"), ...mark.adjustments];
          if (addsAsk && today) adj = [...adj, { day: d.day, ruleId: "ask_noor", change, reason: res.reply, asked, meal: res.change.meal }];
          if (!nd) return adj === d.adjustments ? d : { ...d, adjustments: adj };
          return nd.isPeriod ? { ...d, adjustments: adj } : { ...d, sehri: nd.sehri, iftar: nd.iftar, adjustments: adj };
        }),
      };
    });
    setWillMark(null);
    setDone(true); setRes(null); setText("");
  }

  const changed = !!res && (res.days.length > 0 || !!willMark);
  const after = res?.days[0];
  const meals: string[] = res && after ? targetSlots(res.change.meal, !!after.isPeriod) : [];

  return (
    <div className="fade">
    <ScrollFlow>
    <Card3D intensity={4}>
      <div className="row between">
        <div>
          <span className="micro-label">{t("ASK NOOR")}</span>
          <h2 style={{ margin: "2px 0 0" }}>✨ {t("Change my plan")}</h2>
        </div>
        <span className="pill amber">AI</span>
      </div>
      <p className="muted">{t("Tell Noor what you want instead: skip a food, swap a dish, or ask for something lighter. You review it before anything changes.")}</p>
      {female && s.period.length > 0 && <p className="muted" style={{ fontSize: "0.8rem", marginTop: -6 }}>{t("If you've marked period days, Noor uses them (and nothing else about your cycle) to suggest suitable meals.")}</p>}
      <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="ask-form">
        <textarea rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("e.g. I don't want egg at Sehri today")} />
        <button type="submit" className="gold" disabled={busy || !text.trim()}>{busy ? t("Noor is thinking…") : t("Ask Noor →")}</button>
      </form>
      <div className="ask-chips">
        {(female ? [PERIOD_EXAMPLE, PERIOD_FOOD_EXAMPLE, ...EXAMPLES] : EXAMPLES).map((e) => <button key={e} type="button" className="food-chip" disabled={busy} onClick={() => { setText(t(e)); ask(t(e)); }}>{t(e)}</button>)}
      </div>

      {err && <div className="urgent" style={{ marginTop: 12 }}>{err}</div>}
      {done && <div className="why" style={{ marginTop: 12 }}><b>{t("Plan updated ✓")}</b> {t("Your meals have been changed. See Today's plan below.")}</div>}

      {res && (
        <div className="ask-result">
          <div className="why"><b>Noor:</b> {res.reply}</div>
          {willMark && (
            <div className="why pink-why">
              <b>🌸 {t("Today will be marked as a period day")}</b>
              {willMark.adjustments.slice(1).map((a, i) => <div key={i} style={{ marginTop: 4 }}><b>{a.change}.</b> {a.reason}</div>)}
            </div>
          )}
          {changed && (
            <>
              <div className="ask-diff">
                {res.change.replace && after && res.change.meal !== "both" && meals[0] && (
                  <div style={{ display: "grid", gap: 8 }}>
                    {slotOf(after, meals[0]).map((opt, i) => (
                      <div key={i} className="mealcard">
                        <div className="mealcard-top">
                          <span className="pill amber" style={{ margin: 0 }}>{t(meals[0])} · {t("Option {n}", { n: i + 1 })}</span>
                          <span className="muted" style={{ fontWeight: 600 }}>{t("≈ {kcal} kcal · {protein} g protein", { kcal: nutrition(opt).kcal, protein: nutrition(opt).protein })}</span>
                        </div>
                        <div className="meal-chips">
                          {opt.map((it, k) => <span key={k} className="meal-chip">{name(it.foodId)} × {it.qty}</span>)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {res.change.remove.length > 0 && <div><span className="pill">{t("Removed")}</span> {res.change.remove.map(name).join(", ")}</div>}
                {res.change.add.length > 0 && <div><span className="pill amber">{t("Added")}</span> {res.change.add.map((a) => name(a.foodId)).join(", ")}</div>}
                <div className="muted">{res.change.scope === "rest" ? t("Applies to today and the rest of Ramadan.") : t("Applies to today only.")}</div>
              </div>
              {after && before && meals.map((m) => (
                <div key={m} className="muted" style={{ fontSize: "0.85rem" }}>
                  {t(m)}: {slotOf(before, m).map((o, i) => `${t("Option {n}", { n: i + 1 })} ≈ ${nutrition(o).kcal} → ${nutrition(slotOf(after, m)[i] ?? o).kcal} kcal`).join(" · ")}
                </div>
              ))}
            </>
          )}
          {res.skipped.map((k) => (
            <div key={k.id} className="warn" style={{ marginTop: 8 }}>{t("Not added: {food} (it conflicts with your allergy, diet or sodium settings).", { food: name(k.id) })}</div>
          ))}
          {!changed && <p className="muted">{t("No change to your plan.")}</p>}
          <div className="row" style={{ gap: 8, marginTop: 10 }}>
            {changed && <button className="gold" onClick={apply}>{t("Apply to my plan")}</button>}
            <button className="ghost small" onClick={() => setRes(null)}>{t("Dismiss")}</button>
          </div>
        </div>
      )}
    </Card3D>
    </ScrollFlow>
    </div>
  );
}
