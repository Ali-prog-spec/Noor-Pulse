"use client";
import { useMemo, useState } from "react";
import { foodById } from "@/lib/foods";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { GROCERY_CATS, fmtAmount, groceryList, type GroceryLine } from "@/lib/grocery";
import { myPeriodDays } from "@/lib/period";
import { useLocale, useT } from "./LocaleContext";
import { Card3D, ExpandTool, ScrollFlow } from "./Motion";
import RecipeModal from "./RecipeModal";
import { hasRecipe } from "@/lib/recipes";
import type { Ctx } from "./store";

const RANGES = [{ id: "3", days: 3, label: "Next 3 days" }, { id: "7", days: 7, label: "Next 7 days" }, { id: "rest", days: 30, label: "Rest of Ramadan" }] as const;

/** Shopping list built from the plan itself (no AI, no tokens): totals per food, grouped by aisle, with a rough cost in rupees. */
export default function GroceryList({ ctx, page = false }: { ctx: Ctx; page?: boolean }) {
  const { s, update } = ctx;
  const t = useT(), locale = useLocale();
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("7");
  const [copied, setCopied] = useState(false);
  const days = RANGES.find((r) => r.id === range)!.days;
  const to = Math.min(30, s.day + days - 1);
  const lines = useMemo(() => groceryList(s.plan, s.day, to, s.profile!, myPeriodDays(s), s.periodMeals, s.household ?? 1), [s.plan, s.day, to, s.profile, s.period, s.periodMeals, s.household]); // eslint-disable-line react-hooks/exhaustive-deps
  const [recipe, setRecipe] = useState<string | null>(null);
  const done = new Set(s.grocery ?? []);
  const have = new Set(s.pantry ?? []);
  const need = lines.filter((l) => !have.has(l.foodId));
  const total = need.reduce((a, l) => a + l.cost, 0);
  const left = need.filter((l) => !done.has(l.foodId)).reduce((a, l) => a + l.cost, 0);
  const saved = lines.filter((l) => have.has(l.foodId)).reduce((a, l) => a + l.cost, 0);
  const label = (l: GroceryLine) => l.name ? t(l.name) : foodLabel(foodById(l.foodId), l.foodId, locale);
  const qtyText = (l: GroceryLine) => {
    const a = fmtAmount(l.unit, l.qty);
    if (l.unit === "pack") return `${l.qty} ${t(l.qty === 1 ? "packet" : "packets")}`;
    if (l.unit === "pc") return `${l.qty} ${t(l.qty === 1 ? "piece" : "pieces")}`;
    return a ?? `${l.qty} ${unitLabel(foodById(l.foodId)?.unit ?? "", locale)}`;
  };
  const usesList = (l: GroceryLine) => (l.uses ?? []).slice(0, 3).map((id, i, a) => (
    <span key={id}>{hasRecipe(id) ? <button type="button" className="gro-link" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setRecipe(id); }}>{foodLabel(foodById(id), id, locale)}</button> : foodLabel(foodById(id), id, locale)}{i < a.length - 1 ? ", " : ""}</span>
  ));
  const toggleHave = (id: string) => update({ pantry: have.has(id) ? (s.pantry ?? []).filter((x) => x !== id) : [...(s.pantry ?? []), id], grocery: (s.grocery ?? []).filter((x) => x !== id) });
  const toggle = (id: string) => update({ grocery: done.has(id) ? (s.grocery ?? []).filter((x) => x !== id) : [...(s.grocery ?? []), id] });
  const text = () => `🛒 Noor Pulse · ${(s.household ?? 1) > 1 ? `👨‍👩‍👧 ${s.household} · ` : ""}${t(RANGES.find((r) => r.id === range)!.label)} (${t("Day {n}", { n: s.day })}–${to})\n` +
    GROCERY_CATS.flatMap((c) => { const ls = need.filter((l) => l.cat === c); return ls.length ? [`\n${t(c)}`, ...ls.map((l) => `• ${label(l)} × ${qtyText(l)}`)] : []; }).join("\n") +
    `\n\n≈ Rs ${total.toLocaleString("en-PK")}`;
  const copy = async () => { try { await navigator.clipboard.writeText(text()); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} };

  const badge = <span className="pill amber">{t("≈ Rs {n}", { n: total.toLocaleString("en-PK") })}</span>;
  const body = (
    <>
      <p className="muted" style={{ marginTop: 0 }}>{t("Your plan broken down into ingredients, added up for you. Costs are rough estimates for budgeting; prices vary by shop and city.")}</p>
      <div className="quick" style={{ marginTop: 0 }}>
        {RANGES.map((r) => (
          <button key={r.id} type="button" style={range === r.id ? { background: "var(--amber)", color: "#fffaf2" } : undefined} onClick={() => setRange(r.id)}>{t(r.label)}</button>
        ))}
      </div>
      {lines.length === 0 ? <p className="muted">{t("Nothing to buy for these days.")}</p> : GROCERY_CATS.map((c) => {
        const ls = lines.filter((l) => l.cat === c);
        if (!ls.length) return null;
        return (
          <div key={c} className="gro-cat">
            <span className="micro-label">{t(c)}</span>
            {ls.map((l) => (
              <label key={l.foodId} className={`gro-row ${done.has(l.foodId) || have.has(l.foodId) ? "done" : ""} ${have.has(l.foodId) ? "have" : ""}`}>
                <input type="checkbox" checked={done.has(l.foodId) || have.has(l.foodId)} disabled={have.has(l.foodId)} onChange={() => toggle(l.foodId)} />
                <span className="gro-name">{label(l)}{l.uses?.length ? <small className="muted gro-uses">{t("for")} {usesList(l)}{(l.uses?.length ?? 0) > 3 ? "…" : ""}</small> : null}</span>
                <span className="muted gro-qty">× {qtyText(l)}</span>
                <span className="gro-cost">{have.has(l.foodId) ? "—" : `Rs ${l.cost.toLocaleString("en-PK")}`}</span>
                <button type="button" className={`gro-have ${have.has(l.foodId) ? "on" : ""}`} title={t("I already have this")} aria-pressed={have.has(l.foodId)} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleHave(l.foodId); }}>🏠 {have.has(l.foodId) ? t("Have it") : t("I have this")}</button>
              </label>
            ))}
          </div>
        );
      })}
      {lines.length > 0 && (
        <>
          <p className="muted" style={{ fontSize: 12.5, margin: "10px 0 0" }}>ⓘ {t("All costs are estimates only. Prices may vary from place to place, shop to shop and season to season.")}</p>
          <div className="row between" style={{ marginTop: 12 }}>
            <b>{t("Still to buy")}: Rs {left.toLocaleString("en-PK")}</b>
            <span className="muted">{t("Total")}: Rs {total.toLocaleString("en-PK")}</span>
          </div>
          {saved > 0 && <p className="muted" style={{ margin: "4px 0 0", fontSize: 12.5 }}>🏠 {t("Already at home: Rs {n} saved", { n: saved.toLocaleString("en-PK") })}</p>}
          <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <button className="small" onClick={copy}>{copied ? t("Copied ✓") : t("Copy list")}</button>
            <a className="ghost-link" href={`https://wa.me/?text=${encodeURIComponent(text())}`} target="_blank" rel="noopener noreferrer">{t("Send on WhatsApp")}</a>
            {done.size > 0 && <button className="ghost small" onClick={() => update({ grocery: [] })}>{t("Clear ticks")}</button>}
          </div>
        </>
      )}
      {recipe && <RecipeModal foodId={recipe} onClose={() => setRecipe(null)} />}
    </>
  );
  if (page) {
    const CAT_EMOJI: Record<string, string> = { "Meat & fish": "🍗", "Rice, flour & lentils": "🌾", "Vegetables & fruit": "🥬", "Dairy & eggs": "🥛", "Oil, spices & masala": "🌶️", "Tea, sugar & pantry": "🍵", "Ready-made & drinks": "🥤" };
    const ticked = need.filter((l) => done.has(l.foodId)).length;
    const pct = need.length ? Math.round((ticked / need.length) * 100) : 0;
    const R = 46, C = 2 * Math.PI * R;
    return (
      <div className="fade grocery-page">
        <div className="ai-banner" role="note"><span aria-hidden="true">🤖</span><span><b>{t("Everything here is estimated by AI.")}</b> {t("Quantities and prices are approximate and may vary from place to place, shop to shop and season to season.")}</span></div>
        <ScrollFlow>
          <Card3D dark intensity={5} className="gp-hero">
            <div className="gp-hero-top">
              <div>
                <span className="micro-label">{t("SHOPPING")}</span>
                <h2 className="gp-title"><span className="gp-cart" aria-hidden="true">🛒</span> {t("Grocery list")}</h2>
                <p className="gp-sub">{t("Your plan broken down into ingredients, added up for you. Costs are rough estimates for budgeting; prices vary by shop and city.")}</p>
              </div>
              <div className="gp-ring" role="img" aria-label={`${pct}%`}>
                <svg viewBox="0 0 110 110"><circle cx="55" cy="55" r={R} className="gp-ring-bg" /><circle cx="55" cy="55" r={R} className="gp-ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} /></svg>
                <b>{pct}%</b><span>{t("bought")}</span>
              </div>
            </div>
            <div className="gp-seg" role="tablist">
              {RANGES.map((r) => <button key={r.id} type="button" role="tab" aria-selected={range === r.id} className={range === r.id ? "on" : ""} onClick={() => setRange(r.id)}>{t(r.label)}</button>)}
            </div>
            <div className="gp-budget gp-household">
              <label>👨‍👩‍👧 {t("Cooking for")}
                <span className="gp-stepper">
                  <button type="button" aria-label={t("Decrease")} disabled={(s.household ?? 1) <= 1} onClick={() => update({ household: Math.max(1, (s.household ?? 1) - 1) })}>−</button>
                  <b>{s.household ?? 1}</b>
                  <button type="button" aria-label={t("Increase")} disabled={(s.household ?? 1) >= 12} onClick={() => update({ household: Math.min(12, (s.household ?? 1) + 1) })}>+</button>
                  <span className="gp-people">{(s.household ?? 1) === 1 ? t("person") : t("people")}</span>
                </span>
              </label>
            </div>
            <div className="gp-budget">
              <label>{t("Weekly budget (optional)")}
                <span className="gp-budget-in">Rs <input type="number" inputMode="numeric" min={0} max={1000000} step={100} value={s.budget ?? ""} placeholder="e.g. 5000" onChange={(e) => { const n = Math.round(Number(e.target.value)); update({ budget: Number.isFinite(n) && n > 0 ? Math.min(1000000, n) : null }); }} /></span>
              </label>
              {s.budget ? (() => { const wk = groceryList(s.plan, s.day, Math.min(30, s.day + 6), s.profile!, myPeriodDays(s), s.periodMeals, s.household ?? 1).filter((l) => !have.has(l.foodId)).reduce((a, l) => a + l.cost, 0); const r = Math.min(100, Math.round((wk / s.budget) * 100)); return (
                <div className="gp-budget-bar"><div className={`gp-budget-fill ${wk > s.budget ? "over" : ""}`} style={{ width: `${r}%` }} /><small>{t("Next 7 days: Rs {a} of Rs {b}", { a: wk.toLocaleString("en-PK"), b: s.budget.toLocaleString("en-PK") })}{wk > s.budget ? ` · ${t("over by Rs {n}", { n: (wk - s.budget).toLocaleString("en-PK") })}` : ""}</small></div>
              ); })() : null}
            </div>
            <div className="gro-stats gp-stats">
              <div><b>{ticked}/{need.length}</b><span>{t("items")}</span></div>
              <div><b>Rs {left.toLocaleString("en-PK")}</b><span>{t("Still to buy")}</span></div>
              <div><b>Rs {saved.toLocaleString("en-PK")}</b><span>{t("Already at home")}</span></div>
            </div>
          </Card3D>
        </ScrollFlow>

        {lines.length === 0 ? <div className="card"><p className="muted" style={{ margin: 0 }}>{t("Nothing to buy for these days.")}</p></div> : GROCERY_CATS.map((c, ci) => {
          const ls = lines.filter((l) => l.cat === c);
          if (!ls.length) return null;
          const sub = ls.filter((l) => !have.has(l.foodId)).reduce((a, l) => a + l.cost, 0);
          return (
            <ScrollFlow key={c}>
              <section className="gp-cat" style={{ ["--ci" as string]: ci } as React.CSSProperties}>
                <header className="gp-cat-head">
                  <span className="gp-cat-ic" aria-hidden="true">{CAT_EMOJI[c] ?? "🛍️"}</span>
                  <span className="gp-cat-name"><b>{t(c)}</b><small className="muted">{ls.length} {t("items")}</small></span>
                  <span className="pill amber">Rs {sub.toLocaleString("en-PK")}</span>
                </header>
                {ls.map((l) => {
                  const h = have.has(l.foodId), d = done.has(l.foodId) || h;
                  return (
                    <label key={l.foodId} className={`gp-item ${d ? "done" : ""} ${h ? "have" : ""}`}>
                      <input type="checkbox" checked={d} disabled={h} onChange={() => toggle(l.foodId)} />
                      <span className="gp-check" aria-hidden="true">✓</span>
                      <span className="gp-main">
                        <span className="gp-name">{label(l)}</span>
                        {l.uses?.length ? <small className="muted gro-uses">{t("for")} {usesList(l)}{(l.uses?.length ?? 0) > 3 ? "…" : ""}</small> : null}
                      </span>
                      <span className="gp-qty">{qtyText(l)}</span>
                      <span className="gp-cost">{h ? "—" : `Rs ${l.cost.toLocaleString("en-PK")}`}</span>
                      <button type="button" className={`gro-have ${h ? "on" : ""}`} title={t("I already have this")} aria-pressed={h} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleHave(l.foodId); }}>🏠 {h ? t("Have it") : t("I have this")}</button>
                    </label>
                  );
                })}
              </section>
            </ScrollFlow>
          );
        })}

        {lines.length > 0 && (
          <>
            <p className="muted" style={{ fontSize: 12.5, margin: "14px 4px 0" }}>ⓘ {t("All costs are estimates only. Prices may vary from place to place, shop to shop and season to season.")}</p>
            <div className="gp-bar">
              <div><span className="muted">{t("Still to buy")}</span><b>Rs {left.toLocaleString("en-PK")}</b><small className="muted">{t("Total")}: Rs {total.toLocaleString("en-PK")}</small></div>
              <div className="gp-bar-btns">
                <button className="small" onClick={copy}>{copied ? t("Copied ✓") : t("Copy list")}</button>
                <a className="ghost-link" href={`https://wa.me/?text=${encodeURIComponent(text())}`} target="_blank" rel="noopener noreferrer">{t("Send on WhatsApp")}</a>
                {done.size > 0 && <button className="ghost small" onClick={() => update({ grocery: [] })}>{t("Clear ticks")}</button>}
              </div>
            </div>
          </>
        )}
        {recipe && <RecipeModal foodId={recipe} onClose={() => setRecipe(null)} />}
      </div>
    );
  }
  return (
    <ExpandTool eyebrow={t("SHOPPING")} title={<>🛒 {t("Grocery list")}</>} badge={badge} defaultOpen={false}>
      {body}
    </ExpandTool>
  );
}
