"use client";
import { useEffect, useRef, useState } from "react";
import { foodById } from "@/lib/foods";
import { adjText, foodLabel, unitLabel } from "@/lib/i18n";
import { useLocale, useT } from "./LocaleContext";
import { nutrition, needsClinicianReview } from "@/lib/rules";
import { CLINICIAN_CHECKPOINT } from "@/lib/safety";
import { MacroArc, MultiRing } from "./ui";
import { MacroSplitBar } from "./Charts";
import { Card3D, ExpandTool, ScrollFlow } from "./Motion";
import { SLOTS } from "./Screens";
import TimesCard from "./TimesCard";
import PeriodCard from "./PeriodCard";
import RecipeModal from "./RecipeModal";
import { hasRecipe } from "@/lib/recipes";
import { periodEnabled } from "@/lib/period";
import { VERSES } from "@/lib/verses";
import { ramadanDay } from "@/lib/ramadan";
import type { Ctx } from "./store";

const SHOOT = [
  { left: 78, top: 6, len: 230, dur: 9, delay: 1.2 }, { left: 96, top: 30, len: 190, dur: 12, delay: 5.5 },
  { left: 58, top: 3, len: 210, dur: 11, delay: 8.6 },
];
const TWINKLE = [[8, 12], [22, 66], [35, 24], [47, 84], [66, 50], [83, 14], [91, 72], [14, 90], [55, 8], [74, 88]];
/** Elegant comets that glide across the hero now and then (tapered glowing tail, bright head, trailing sparkle), over a field of twinkling stars. */
function ShootingStars() {
  return (
    <div className="hero-fall" aria-hidden="true">
      {TWINKLE.map(([x, y], i) => <i key={i} className="tw" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.7) % 4}s`, animationDuration: `${2.6 + (i % 4) * 0.7}s` }} />)}
      {SHOOT.map((f, i) => (
        <span key={i} className="comet" style={{ left: `${f.left}%`, top: `${f.top}%`, width: f.len, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}>
          <span className="comet-head" /><span className="comet-tail" /><span className="comet-spark" />
        </span>
      ))}
    </div>
  );
}

/** Days 20-29 lead into the nights of the last ten; the odd nights (21, 23, 25, 27, 29) get a gentle reminder and a lighter-plan note. */
function LastTenCard({ day, t }: { day: number; t: (k: string, v?: Record<string, string | number>) => string }) {
  if (day < 20 || day > 29) return null;
  const night = day + 1, odd = night % 2 === 1;
  return (
    <div className={`last10 ${odd ? "odd" : ""}`}>
      <span className="last10-moon" aria-hidden="true">🌙</span>
      <div>
        <span className="micro-label">{t("THE LAST TEN NIGHTS")}</span>
        <h3 style={{ margin: "2px 0 4px" }}>{odd ? t("Tonight is night {n}, an odd night", { n: night }) : t("Night {n} of Ramadan", { n: night })}</h3>
        <p className="muted" style={{ margin: 0 }}>{odd ? t("Many people look for Laylat al-Qadr on the odd nights of the last ten (21, 23, 25, 27, 29). Keep Iftar light and Sehri small so you have energy for night prayers, sip water between Iftar and Sehri, and rest when you can.") : t("The last ten nights are a time for extra worship. A light Iftar, steady water and a short rest help you keep your energy.")}</p>
      </div>
    </div>
  );
}

const PHASES = [
  { id: 0, label: "Learning your pattern", range: "D1–3", maxDay: 3, tip: "Observing your baseline Sehri, Iftar & energy." },
  { id: 1, label: "Fine-tuning portions", range: "D4–7", maxDay: 7, tip: "Gently balancing calories & protein to match your hunger." },
  { id: 2, label: "Spotting patterns", range: "D8–14", maxDay: 14, tip: "Connecting sleep, hydration & afternoon energy." },
  { id: 3, label: "Refining variety", range: "D15–21", maxDay: 21, tip: "Rotating Pakistani staples to keep meals enjoyable." },
  { id: 4, label: "Keeping it steady", range: "D22–30", maxDay: 30, tip: "Locking in sustainable habits through Eid." },
];

export default function Dashboard({ ctx }: { ctx: Ctx }) {
  const { s, update, go } = ctx;
  const t = useT(), locale = useLocale();
  const [focusMacro, setFocusMacro] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<{ id: string; n: number } | null>(null);
  const [previewPhase, setPreviewPhase] = useState<number | null>(null);
  // A different verse on every load (never the same one twice in a row).
  const [verseIdx] = useState(() => {
    let i = Math.floor(Math.random() * VERSES.length);
    try {
      const last = Number(sessionStorage.getItem("noor-verse"));
      if (i === last) i = (i + 1 + Math.floor(Math.random() * (VERSES.length - 1))) % VERSES.length;
      sessionStorage.setItem("noor-verse", String(i));
    } catch {}
    return i;
  });
  const dayRibbonRef = useRef<HTMLDivElement | null>(null);
  const p = s.profile!, est = s.estimate!;
  // Browse past days (read-only): the viewed day `d` is never ahead of today.
  const [vd, setVd] = useState<number | null>(null);
  const [routineOpen, setRoutineOpen] = useState(false);
  const d = vd !== null && vd < s.day ? vd : s.day;
  const past = d < s.day;
  const plan = s.plan[d - 1];
  const today = s.meals.filter((m) => m.day === d && m.confirmed);
  const tot = nutrition(today.flatMap((m) => m.items));
  const hyd = s.hydration[d] ?? SLOTS.map(() => false);
  const hydDone = hyd.filter(Boolean).length;
  const hasCheckin = s.checkins.some((c) => c.day === d);
  const pct = Math.round((tot.kcal / est.target) * 100);
  const remaining = Math.max(0, est.target - tot.kcal);
  const ashra = d <= 10 ? "1st Ashra · Mercy" : d <= 20 ? "2nd Ashra · Forgiveness" : "3rd Ashra · Refuge";
  const loggedDays = new Set([
    ...s.meals.filter((m) => m.confirmed).map((m) => m.day),
    ...s.checkins.map((c) => c.day),
  ]);

  useEffect(() => {
    // Scroll only the ribbon itself. scrollIntoView would also shift the (overflow-hidden) hero card sideways and clip its left edge.
    const box = dayRibbonRef.current;
    const el = box?.querySelector<HTMLButtonElement>(`[data-day="${d}"]`);
    if (box && el) box.scrollTo({ left: Math.max(0, el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2), behavior: "smooth" });
  }, [d]);
  const activePhaseIdx =
    d <= 3 ? 0 :
    d <= 7 ? 1 :
    d <= 14 ? 2 :
    d <= 21 ? 3 : 4;
  const shownPhase = PHASES[previewPhase ?? activePhaseIdx];

  return (
    <div className="fade">
      <ScrollFlow>
        <Card3D dark intensity={7} className="hero pattern-hero">
          <div className="stars" />
          <div className="hero-orb" aria-hidden="true" />
          <ShootingStars />

          <div className="row between" style={{ position: "relative", alignItems: "flex-start" }}>
            <div>
              <div className="row" style={{ gap: 6 }}>
                <span className="phase-badge">
                  <span className="phase-dot" />
                  {t(shownPhase.label)} · {shownPhase.range}
                </span>
                <span className="ashra-badge">{t(ashra)}</span>
              </div>
              <h2 className="hero-day-title">
                {t("day")} <span>{d}</span>
                <small>{t("of 30")}</small>
              </h2>
            </div>

            <div className="day-nav-pill">
              <span className="day-nav-pct">{Math.round((d / 30) * 100)}%</span>
            </div>
          </div>

          {/* Interactive 30-day Ramadan ribbon */}
          <div ref={dayRibbonRef} className="day-ribbon" aria-label="Ramadan days">
            {Array.from({ length: 30 }, (_, idx) => {
              const n = idx + 1;
              const isCur = n === d;
              const hasLog = loggedDays.has(n) || (s.hydration[n]?.some(Boolean) ?? false);
              const canOpen = n <= s.day;
              return (
                <button
                  type="button"
                  key={n}
                  data-day={n}
                  disabled={!canOpen}
                  aria-current={isCur ? "date" : undefined}
                  title={n < s.day ? t("View Day {n} (read-only)", { n }) : n > s.day ? t("Upcoming day") : t("Today")}
                  onClick={() => setVd(n < s.day ? n : null)}
                  className={`day-chip ${isCur ? "is-cur" : ""} ${n === s.day ? "is-today" : ""} ${hasLog ? "has-log" : ""} ${n < s.day ? "is-past" : n > s.day ? "is-future" : ""}`}
                >
                  <span className="dc-num">{n}</span>
                  <span className="dc-dot" />
                </button>
              );
            })}
          </div>

          {/* Interactive 5-phase Ramadan journey bar */}
          <div className="hero-phases" role="tablist" aria-label="Ramadan phases">
            {PHASES.map((ph, idx) => {
              const isCur = idx === activePhaseIdx;
              const isDone = idx < activePhaseIdx;
              const isPreview = previewPhase === idx;
              return (
                <button
                  key={ph.id}
                  type="button"
                  role="tab"
                  aria-selected={isCur || isPreview}
                  className={`hero-phase ${isCur ? "is-cur" : isDone ? "is-done" : ""} ${isPreview ? "is-preview" : ""}`}
                  onClick={() => setPreviewPhase(previewPhase === idx ? null : idx)}
                  title={`${ph.label} (${ph.range})`}
                >
                  <span className="hp-bar" />
                  <span className="hp-lbl">{ph.range}</span>
                </button>
              );
            })}
          </div>

          <div className="hero-body-grid" style={{ position: "relative" }}>
            <div className="hero-gauges">
              <div className="ring-col">
                <MultiRing
                  calPct={pct}
                  proPct={Math.round((tot.protein / Math.max(1, est.proteinHigh)) * 100)}
                  hydPct={Math.round((hydDone / Math.max(1, SLOTS.length)) * 100)}
                >
                  <b>{tot.kcal}</b>
                  <span>{t("of ~{n} kcal", { n: est.target })}</span>
                </MultiRing>
                <div className="ring-legend">
                  <span><i style={{ background: "#ff9e1b" }} />{t("Cal")}</span>
                  <span><i style={{ background: "#ffe6b8" }} />{t("Pro")}</span>
                  <span><i style={{ background: "#60c5ff" }} />{t("Water")}</span>
                </div>
              </div>

              <div className="macro-arcs">
                <MacroArc
                  label={t("Protein")}
                  v={tot.protein}
                  max={est.proteinHigh}
                  color="#ff9e1b"
                  active={focusMacro === "protein"}
                  onSelect={() => setFocusMacro(focusMacro === "protein" ? null : "protein")}
                />
                <MacroArc
                  label={t("Carbs")}
                  v={tot.carbs}
                  max={Math.round((est.target * 0.5) / 4)}
                  color="#ffe6b8"
                  active={focusMacro === "carbs"}
                  onSelect={() => setFocusMacro(focusMacro === "carbs" ? null : "carbs")}
                />
                <MacroArc
                  label={t("Fat")}
                  v={tot.fat}
                  max={Math.round((est.target * 0.3) / 9)}
                  color="#f5820d"
                  active={focusMacro === "fat"}
                  onSelect={() => setFocusMacro(focusMacro === "fat" ? null : "fat")}
                />
              </div>
            </div>

            <div className="hero-stats">
              <button type="button" className="hero-stat" onClick={() => !past && go("log")}>
                <span className="hs-val">{today.length}</span>
                <span className="hs-lbl">{t("Meals logged")}</span>
              </button>
              <div className="hero-stat">
                <span className="hs-val">{remaining}</span>
                <span className="hs-lbl">{t("kcal left")}</span>
              </div>
              <div className="hero-stat">
                <span className="hs-val">{hydDone}/{SLOTS.length}</span>
                <span className="hs-lbl">{t("Hydration")}</span>
              </div>
              <button type="button" className="hero-stat" onClick={() => !past && go("checkin")}>
                <span className="hs-val">{hasCheckin ? "✓" : "–"}</span>
                <span className="hs-lbl">{t("Check-in")}</span>
              </button>
            </div>
          </div>

          <div className="hero-note" style={{ position: "relative" }}>
            <span className="hn-tag">✦ {previewPhase !== null ? t(shownPhase.label) : "Noor Pulse"}</span>
            <p className={previewPhase === null ? "hero-verse" : undefined} style={{ margin: 0 }}>
              {previewPhase !== null ? t(shownPhase.tip) : VERSES[verseIdx][locale === "ur" ? "ur" : "en"]}
            </p>
          </div>
        </Card3D>
      </ScrollFlow>

      {past && (() => {
        const dayMeals = s.meals.filter((m) => m.day === d && m.confirmed);
        const ci = s.checkins.find((c) => c.day === d);
        const reads = s.readings.filter((r) => r.day === d);
        const isPer = periodEnabled(p) && s.period.includes(d);
        const itemTxt = (items: { foodId: string; qty: number }[]) => items.map((it) => { const f = foodById(it.foodId); return `${it.qty} ${f ? unitLabel(f.unit, locale) : ""} ${foodLabel(f, it.foodId, locale)}`.replace(/\s+/g, " "); }).join(", ");
        return (
          <>
            <div className="why past-banner">
              <span>🔒 <b>{t("Day {n}", { n: d })}</b> · {t("Past days are read-only. You can look back, but not change them.")}</span>
              <button type="button" className="gold small" onClick={() => setVd(null)}>{t("Back to today")}</button>
            </div>
            <div className="past-nav">
              <button type="button" className="ghost small" disabled={d <= 1} onClick={() => setVd(d - 1)}>← {t("Day {n}", { n: d - 1 })}</button>
              <button type="button" className="ghost small" onClick={() => setVd(d + 1 < s.day ? d + 1 : null)}>{d + 1 < s.day ? `${t("Day {n}", { n: d + 1 })} →` : `${t("Today")} →`}</button>
            </div>
            <ExpandTool eyebrow={t("WHAT YOU LOGGED")} title={t("Meals")} badge={<span className="pill">{t("{n} kcal", { n: tot.kcal })}</span>} defaultOpen>
              {dayMeals.length === 0 ? <p className="muted" style={{ margin: 0 }}>{t("Nothing was logged on this day.")}</p> : dayMeals.map((m) => (
                <div key={m.id} className="mealcard">
                  <div className="mealcard-top">
                    <span className="pill amber" style={{ margin: 0 }}>{t(m.mealType)}</span>
                    <span className="muted" style={{ fontWeight: 600 }}>≈ {nutrition(m.items).kcal} kcal</span>
                  </div>
                  <div className="meal-chips">{m.items.map((it, i) => { const f = foodById(it.foodId); return <span key={i} className="meal-chip">{it.qty} {f ? unitLabel(f.unit, locale) : ""} {foodLabel(f, it.foodId, locale)}</span>; })}</div>
                </div>
              ))}
            </ExpandTool>
            {!isPer && plan && (
              <ExpandTool eyebrow={t("THE PLAN THAT DAY")} title={t("Planned meals")} defaultOpen={false}>
                {(["sehri", "iftar"] as const).map((k) => (
                  <p key={k} style={{ margin: "0 0 8px" }}><b>{t(k)}:</b> <span className="muted">{plan[k][0] ? itemTxt(plan[k][0].map((x) => ({ ...x, qty: Math.round(x.qty * plan.scale[k] * 10) / 10 }))) : "–"}</span></p>
                ))}
              </ExpandTool>
            )}
            <ExpandTool eyebrow={t("EVENING TO SEHRI")} title={<>💧 {t("hydration")}</>} badge={<span className="pill amber">{t("{done}/{total} done", { done: hydDone, total: SLOTS.length })}</span>} defaultOpen={false}>
              <div className="drops">
                {SLOTS.map((sl, i) => <button key={sl} type="button" disabled className={`drop ${hyd[i] ? "on" : ""}`}><span className="e">💧</span>{t(sl)}</button>)}
              </div>
            </ExpandTool>
            <ExpandTool eyebrow={t("HOW YOU FELT")} title={t("Check-in")} defaultOpen={false}>
              {ci ? (
                <p style={{ margin: 0 }}>{t("Energy")} {ci.energy}/5 · {t("Appetite")} {ci.appetite}/5 · {t("Sleep")} {ci.sleep} h · 💧 {ci.glasses}{ci.missedSehri ? ` · ${t("Missed Sehri")}` : ""}{ci.symptoms ? <><br /><span className="muted">{ci.symptoms}</span></> : null}</p>
              ) : <p className="muted" style={{ margin: 0 }}>{t("No check-in on this day.")}</p>}
              {reads.length > 0 && <p className="muted" style={{ margin: "8px 0 0" }}>{reads.map((r) => `${r.type === "bp" ? `${r.value}/${r.value2}` : r.value} ${r.unit}${r.context ? ` (${r.context})` : ""}`).join(" · ")}</p>}
            </ExpandTool>
            {plan && plan.adjustments.length > 0 && (
              <ExpandTool eyebrow={t("WHY THE PLAN CHANGED")} title={t("Adjustments")} defaultOpen={false}>
                {plan.adjustments.map((a, i) => { const x = adjText(a, t, locale); return <div key={i} className="why"><b>{x.change}</b><br />{x.reason}</div>; })}
              </ExpandTool>
            )}
          </>
        );
      })()}

      {!past && (<>
      {(() => { const rd = ramadanDay(s.startDate); return rd.before > 0 ? <div className="warn">{t("Ramadan starts in {n} days. Today you can look around and prepare; your plan begins on Day 1.", { n: rd.before })}</div> : null; })()}

      <TimesCard ctx={ctx} />

      {!past && <LastTenCard day={s.day} t={t} />}

      <ExpandTool
        eyebrow={t("TODAY'S FUEL BALANCE")}
        title={t("Macro split")}
        badge={<span className="pill">{t("{n} kcal", { n: tot.kcal })}</span>}
        defaultOpen={tot.kcal > 0}
      >
        <MacroSplitBar protein={tot.protein} carbs={tot.carbs} fat={tot.fat} />
      </ExpandTool>

      {plan.adjustments.length > 0 && (
        <ExpandTool
          eyebrow={t("TRANSPARENT RULES")}
          title={t("✨ Adjusted for today")}
          badge={<span className="pill amber">{plan.adjustments.length > 1 ? t("{n} updates", { n: plan.adjustments.length }) : t("{n} update", { n: plan.adjustments.length })}</span>}
          defaultOpen
        >
          {plan.adjustments.map((a, i) => {
            const x = adjText(a, t, locale);
            return (
              <div key={i} className="why">
                <b>{x.change}</b>
                <br />
                {t("Why am I seeing this? {reason}", { reason: x.reason })}
              </div>
            );
          })}
        </ExpandTool>
      )}

      {periodEnabled(p) && <PeriodCard ctx={ctx} today={s.period.includes(s.day)} />}

      {!(periodEnabled(p) && s.period.includes(s.day)) && <div className="grid-2">
        {(["sehri", "iftar"] as const).map((k) => (
          <ExpandTool
            key={k}
            eyebrow={t(k === "sehri" ? "PRE-DAWN FUEL" : "SUNSET NOURISHMENT")}
            title={<>{k === "sehri" ? "🌅" : "🌇"} {t(k)}</>}
            badge={
              plan.scale[k] !== 1 ? (
                <span className="pill amber">{t("portions ×{n}", { n: plan.scale[k] })}</span>
              ) : (
                <span className="pill">{t("{n} options", { n: plan[k].length })}</span>
              )
            }
            defaultOpen
          >
            {plan[k].map((opt, i) => {
              const n = nutrition(opt, plan.scale[k]);
              return (
                <div key={i} className="mealcard">
                  <div className="mealcard-top">
                    <span className="pill amber" style={{ margin: 0 }}>{t("Option {n}", { n: i + 1 })}</span>
                    <span className="muted" style={{ fontWeight: 600 }}>{t("≈ {kcal} kcal · {protein} g protein", { kcal: n.kcal, protein: n.protein })}</span>
                  </div>
                  <div className="meal-chips">
                    {opt.map((item, idx) => {
                      const f = foodById(item.foodId);
                      const q = Math.round(item.qty * plan.scale[k] * 10) / 10;
                      return (
                        hasRecipe(item.foodId)
                          ? <button type="button" key={idx} className="meal-chip recipe-chip" title={t("See recipe")} onClick={() => setRecipe({ id: item.foodId, n: item.qty * plan.scale[k] })}>
                              {q} {f ? unitLabel(f.unit, locale) : ""} {foodLabel(f, item.foodId, locale)} <span aria-hidden="true">📖</span>
                            </button>
                          : <span key={idx} className="meal-chip">
                              {q} {f ? unitLabel(f.unit, locale) : ""} {foodLabel(f, item.foodId, locale)}
                            </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </ExpandTool>
        ))}
      </div>}

      <ExpandTool
        eyebrow={t("EVENING TO SEHRI")}
        title={<>💧 {t("hydration")}</>}
        badge={<span className="pill amber">{t("{done}/{total} done", { done: hyd.filter(Boolean).length, total: SLOTS.length })}</span>}
        defaultOpen
      >
        <p className="muted">{t("Tap when done. Your own reminders between Iftar and Sehri; no fixed volume is prescribed.")}</p>
        <div className="drops">
          {SLOTS.map((sl, i) => (
            <button
              key={sl}
              type="button"
              className={`drop ${hyd[i] ? "on" : ""}`}
              onClick={() => {
                const n = [...hyd];
                n[i] = !n[i];
                update({ hydration: { ...s.hydration, [s.day]: n } });
              }}
            >
              <span className="e">💧</span>
              {t(sl)}
            </button>
          ))}
        </div>
      </ExpandTool>

      <div className="fx-tiles">
        <button type="button" className="fx-tile fx-shop" onClick={() => ctx.go("grocery")}>
          <span className="fx-scene" aria-hidden="true">
            <span className="fx-item i1">🍅</span><span className="fx-item i2">🧅</span><span className="fx-item i3">🍗</span>
            <span className="fx-cart">🛒</span>
          </span>
          <span className="fx-text"><span className="micro-label">{t("SHOPPING")}</span><b>{t("Grocery list")}</b><small className="muted">{t("Your plan as ingredients, with rough costs")}</small></span>
          <span className="fx-go">→</span>
        </button>
        <button type="button" className={`fx-tile fx-rhythm ${routineOpen ? "open" : ""}`} aria-expanded={routineOpen} onClick={() => setRoutineOpen((v) => !v)}>
          <span className="fx-scene" aria-hidden="true">
            <span className="fx-arc" />
            <span className="fx-sun">🌅</span><span className="fx-moon">🌙</span>
            <span className="fx-orbit"><i /></span>
          </span>
          <span className="fx-text"><span className="micro-label">{t("DAILY RHYTHM")}</span><b>{t("🧭 Routine")}</b><small className="muted">{t("Sehri to Iftar, step by step")}</small></span>
          <span className="fx-go">{routineOpen ? "−" : "+"}</span>
        </button>
      </div>
      {routineOpen && (
        <div className="card routine-panel">
          <ol className="routine-steps">
            {plan.routine.map((r, i) => <li key={i} style={{ ["--i" as string]: i } as React.CSSProperties}>{t(r)}</li>)}
          </ol>
        </div>
      )}
      {recipe && <RecipeModal foodId={recipe.id} servings={recipe.n} onClose={() => setRecipe(null)} />}

      {needsClinicianReview(p) && (
        <ScrollFlow>
          <div className="warn">
            <b>{t("🩺 Clinician checkpoint:")}</b> {t(CLINICIAN_CHECKPOINT)}{" "}
            <b>{p.clinicianStatus === "discussed" ? t("(Discussed with clinician)") : t("(Not yet discussed)")}</b>
            <p className="muted" style={{ margin: "8px 0 0", fontSize: "0.88rem" }}>
              {p.clinicianStatus === "discussed"
                ? t("You told us you have already discussed fasting with your clinician. You can change this on the Health & Safety page.")
                : t("Why “not yet discussed”? You listed a health condition, and you haven't marked that you've talked to your clinician about fasting. Once you have, tick it on the Health & Safety page and this note updates.")}
            </p>
          </div>
        </ScrollFlow>
      )}
      </>)}
    </div>
  );
}
