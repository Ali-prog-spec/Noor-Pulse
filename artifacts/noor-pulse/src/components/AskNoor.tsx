"use client";
import { useRef, useState } from "react";
import { foodById } from "@/lib/foods";
import { foodLabel } from "@/lib/i18n";
import { targetSlots, type AskDay, type AskResult } from "@/lib/ask";
import { periodEnabled, periodPlan, periodSwitch } from "@/lib/period";
import type { MealItem } from "@/lib/types";
import { useLocale, useT } from "./LocaleContext";
import { nutrition } from "@/lib/rules";
import { applyMoves, planRotation, type Move } from "@/lib/rotate";
import { groceryList } from "@/lib/grocery";
import { Card3D, ScrollFlow } from "./Motion";
import { useVoice, type VoiceLang } from "./Voice";
import type { AskEntry, Ctx } from "./store";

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
  const [voiceLang, setVoiceLang] = useState<VoiceLang>(locale === "ur" ? "ur-PK" : "en-IN");
  const p = s.profile!;
  const hist = s.askHistory ?? [];
  const [histOpen, setHistOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const curId = useRef<string | null>(null);
  const box = useRef<HTMLTextAreaElement | null>(null);
  const addEntry = (q: string, a: string, status: AskEntry["status"]) => {
    const id = `a${Date.now()}`; curId.current = id;
    update((st) => ({ askHistory: [...(st.askHistory ?? []), { id, ts: Date.now(), day: st.day, q: q.slice(0, 300), a: a.slice(0, 400), status }].slice(-40) }));
  };
  const setStatus = (status: AskEntry["status"]) => { const id = curId.current; if (id) update((st) => ({ askHistory: (st.askHistory ?? []).map((e) => e.id === id ? { ...e, status } : e) })); };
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
          profile: { allergies: p.allergies, customAllergies: p.customAllergies, conditions: p.conditions, customConditions: (p.customConditions ?? []).map((c) => ({ name: c.name, group: c.group, summary: c.summary })), diabetesType: p.diabetesType, diet: p.diet },
          days: sent,
          periodToday: !!mark,
          history: (() => { const i = replyTo ? hist.findIndex((e) => e.id === replyTo) : hist.length - 1; return hist.slice(Math.max(0, i - 2), i + 1).map((e) => ({ q: e.q, a: e.a })); })(),
        }),
      });
      const j = await r.json();
      if (!r.ok) setErr(t(j.error ?? "Noor couldn't answer right now. Please try again."));
      else {
        setRes(j);
        addEntry(query, j.reply ?? "", (j.days?.length ?? 0) > 0 || mark ? "pending" : "info");
      }
      setReplyTo(null);
    } catch { setErr(t("Noor couldn't answer right now. Please try again.")); }
    setBusy(false);
  }

  // Speak instead of typing (English or Urdu): the live words fill the box, and Noor is asked as soon as you stop talking.
  const voice = useVoice(voiceLang, (x) => setText(x.slice(0, 300)), (x) => { const q = x.slice(0, 300); setText(q); if (q.trim()) ask(q); });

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
      const rotated = moves; // planned against this same plan
      return {
        periodMeals,
        ...(mark && !st.period.includes(st.day) ? { period: [...st.period, st.day].sort((a, b) => a - b) } : {}),
        plan: applyMoves(st.plan.map((d) => {
          const nd = byDay.get(d.day);
          const today = d.day === st.day;
          let adj = d.adjustments;
          if (mark && today) adj = [...adj.filter((a) => a.ruleId !== "period_switch"), ...mark.adjustments];
          if (addsAsk && today) adj = [...adj, { day: d.day, ruleId: "ask_noor", change, reason: res.reply, asked, meal: res.change.meal }];
          if (!nd) return adj === d.adjustments ? d : { ...d, adjustments: adj };
          return nd.isPeriod ? { ...d, adjustments: adj } : { ...d, sehri: nd.sehri, iftar: nd.iftar, adjustments: adj };
        }), rotated, name),
      };
    });
    setStatus("applied");
    setWillMark(null);
    setDone(true); setRes(null); setText("");
  }

  const slotsFor = (m: string): ("sehri" | "iftar")[] => (m === "both" ? ["sehri", "iftar"] : m === "sehri" || m === "iftar" ? [m] : []);
  // A swap for today ("karahi instead of biryani") moves the skipped dish to a later day instead of losing it.
  const moves: Move[] = res && res.change.scope !== "rest" && res.change.add.length && res.change.remove.length && !res.change.replace?.length && !willMark && !todayMarked
    ? planRotation(s.plan, s.day, res.change.remove, res.change.add.map((a) => a.foodId).filter((id) => !res.skipped.some((k) => k.id === id)), slotsFor(res.change.meal), female ? s.period : [])
    : [];
  const afterPlan = res ? applyMoves(s.plan.map((d) => { const nd = res.days.find((x) => x.day === d.day); return nd && !nd.isPeriod ? { ...d, sehri: nd.sehri, iftar: nd.iftar } : d; }), moves, name) : null;
  const weekTo = Math.min(30, s.day + 6), haveSet = new Set(s.pantry ?? []);
  const weekCost = (pl: typeof s.plan) => groceryList(pl, s.day, weekTo, p, s.period, s.periodMeals).filter((l) => !haveSet.has(l.foodId)).reduce((a, l) => a + l.cost, 0);
  const costNow = res && afterPlan ? weekCost(s.plan) : 0, costAfter = res && afterPlan ? weekCost(afterPlan) : 0;
  const delta = costAfter - costNow;
  // Only a real difference counts: the server returns today even when every proposed food was blocked (e.g. samosa with hypertension).
  const sentNow = res ? sendDays(willMark) : [];
  const changed = !!res && (!!willMark || res.days.some((d) => { const o = sentNow.find((x) => x.day === d.day); return !o || JSON.stringify([d.sehri, d.iftar, d.period]) !== JSON.stringify([o.sehri, o.iftar, o.period]); }));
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
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className={`hist-btn ${histOpen ? "on" : ""}`} aria-expanded={histOpen} onClick={() => setHistOpen((v) => !v)}>🕘 {t("History")}{hist.length > 0 && <span className="hist-count">{hist.length}</span>}</button>
          <span className="pill amber">AI</span>
        </div>
      </div>
      {histOpen && (
        <div className="hist-panel">
          {hist.length === 0 ? <p className="muted" style={{ margin: 0 }}>{t("No chats yet. Ask Noor something and it will appear here.")}</p> : (
            <>
              <ul className="hist-list">
                {[...hist].reverse().map((e) => (
                  <li key={e.id}>
                    <button type="button" className={`hist-row ${viewId === e.id ? "on" : ""}`} onClick={() => { setViewId(e.id); setHistOpen(false); setRes(null); setDone(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                      <span className="hist-q">{e.q}</span>
                      <span className="hist-when muted">{t("Day {n}", { n: e.day })}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="row" style={{ justifyContent: "flex-end", marginTop: 6 }}>
                <button type="button" className="ghost small" onClick={() => { if (confirm(t("Clear your Ask Noor history?"))) { update({ askHistory: [] }); setReplyTo(null); setViewId(null); } }}>{t("Clear")}</button>
              </div>
            </>
          )}
        </div>
      )}
      {(() => { const e = viewId ? hist.find((x) => x.id === viewId) : null; return e ? (
        <div className="hist-open">
          <div className="row between"><span className="ask-meta muted">{t("Day {n}", { n: e.day })} · {new Date(e.ts).toLocaleTimeString(locale === "ur" ? "ur-PK" : "en-GB", { hour: "2-digit", minute: "2-digit" })}</span><button type="button" className="ghost small" aria-label={t("Close")} onClick={() => setViewId(null)}>✕</button></div>
          <div className="bubble me">{e.q}</div>
          <div className="bubble noor"><b>Noor:</b> {e.a}</div>
          <div className="ask-foot">
            <span className={`pill ${e.status === "applied" ? "amber" : ""}`}>{e.status === "applied" ? t("Applied ✓") : e.status === "pending" ? t("Not applied") : e.status === "dismissed" ? t("Dismissed") : t("Answer only")}</span>
            <button type="button" className="gold small" onClick={() => { setReplyTo(e.id); setViewId(null); box.current?.focus(); }}>{t("Continue this chat")}</button>
            <button type="button" className="ghost small" disabled={busy} onClick={() => { setText(e.q); setReplyTo(null); setViewId(null); box.current?.focus(); }}>{t("Ask again")}</button>
          </div>
        </div>
      ) : null; })()}
      <p className="muted">{t("Tell Noor what you want instead: skip a food, swap a dish, or ask for something lighter. You review it before anything changes.")}</p>
      {female && s.period.length > 0 && <p className="muted" style={{ fontSize: "0.8rem", marginTop: -6 }}>{t("If you've marked period days, Noor uses them (and nothing else about your cycle) to suggest suitable meals.")}</p>}
      {replyTo && (() => { const e = hist.find((x) => x.id === replyTo); return e ? <div className="ask-replying"><span>↩ {t("Continuing from")}: “{e.q.slice(0, 60)}{e.q.length > 60 ? "…" : ""}”</span><button type="button" className="ghost small" onClick={() => setReplyTo(null)}>✕</button></div> : null; })()}
      <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="ask-form">
        <textarea ref={box} rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("e.g. I don't want egg at Sehri today")} />
        <button type="submit" className="gold" disabled={busy || !text.trim()}>{busy ? t("Noor is thinking…") : t("Ask Noor →")}</button>
        <div className="ask-voice row" style={{ gap: 8, flexBasis: "100%", alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" className={`ghost mic-btn ${voice.listening ? "listening" : ""}`} disabled={busy} onClick={voice.toggle} aria-label={voice.listening ? t("Listening… tap to stop") : t("Speak")}>{voice.listening ? `⏹ ${t("Listening… tap to stop")}` : `🎤 ${t("Speak")}`}</button>
          <select aria-label={t("Voice language")} value={voiceLang} onChange={(e) => setVoiceLang(e.target.value as VoiceLang)} disabled={voice.listening} style={{ width: "auto", padding: "8px 10px" }}>
            <option value="en-IN">English</option>
            <option value="ur-PK">اردو</option>
          </select>
          <span className="muted" style={{ fontSize: "0.82rem" }}>{t("Can't type? Say it in English or Urdu.")}</span>
        </div>
        {voice.error && <p className="voice-err" role="status" style={{ flexBasis: "100%", margin: 0 }}>{voice.error}</p>}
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
                {res.change.add.some((a) => !res.skipped.some((k) => k.id === a.foodId)) && <div><span className="pill amber">{t("Added")}</span> {res.change.add.filter((a) => !res.skipped.some((k) => k.id === a.foodId)).map((a) => name(a.foodId)).join(", ")}</div>}
                <div className="muted">{res.change.scope === "rest" ? t("Applies to today and the rest of Ramadan.") : t("Applies to today only.")}</div>
                {moves.map((m) => (
                  <div key={`${m.toDay}-${m.slot}`} className="why rotate-why">↻ <b>{name(m.foodId)}</b> {t("moves to Day {n}", { n: m.toDay })} ({t(m.slot)}), {t("in place of")} {name(m.outId)}. {t("You still get it, just later, so your plan stays varied.")}</div>
                ))}
                <div className="muted">🛒 {t("Grocery estimate, next 7 days")}: <b>{delta === 0 ? t("no change") : `${delta > 0 ? "+" : "−"}Rs ${Math.abs(delta).toLocaleString("en-PK")}`}</b> (≈ Rs {costAfter.toLocaleString("en-PK")})</div>
                {s.budget ? (costAfter > s.budget ? <div className="warn" style={{ marginTop: 6 }}>{t("This would put your week about Rs {n} over your budget of Rs {b}. Cheaper options: daal, chana, khichdi.", { n: (costAfter - s.budget).toLocaleString("en-PK"), b: s.budget.toLocaleString("en-PK") })}</div> : <div className="muted">✓ {t("Within your weekly budget of Rs {b}.", { b: s.budget.toLocaleString("en-PK") })}</div>) : null}
              </div>
              {after && before && meals.map((m) => (
                <div key={m} className="muted" style={{ fontSize: "0.85rem" }}>
                  {t(m)}: {slotOf(before, m).map((o, i) => `${t("Option {n}", { n: i + 1 })} ≈ ${nutrition(o).kcal} → ${nutrition(slotOf(after, m)[i] ?? o).kcal} kcal`).join(" · ")}
                </div>
              ))}
            </>
          )}
          {res.skipped.map((k) => (
            <div key={k.id} className="warn" style={{ marginTop: 8 }}>{t(k.why === "sodium" ? "Not added: {food}. It is high in sodium, and your profile includes high blood pressure." : k.why === "diet" ? "Not added: {food}. It doesn't fit your vegetarian diet." : "Not added: {food}. It conflicts with an allergy or food you avoid.", { food: name(k.id) })}</div>
          ))}
          {(res.headsUp ?? []).map((h, i) => (
            <div key={i} className="heads-up"><b>💡 {t("Heads-up")}</b> {h}</div>
          ))}
          {!changed && <p className="muted">{t("No change to your plan.")}</p>}
          <div className="row" style={{ gap: 8, marginTop: 10 }}>
            {changed && <button className="gold" onClick={apply}>{t("Apply to my plan")}</button>}
            <button className="ghost small" onClick={() => { setStatus("dismissed"); setRes(null); }}>{t("Dismiss")}</button>
          </div>
        </div>
      )}
    </Card3D>
    </ScrollFlow>
    </div>
  );
}