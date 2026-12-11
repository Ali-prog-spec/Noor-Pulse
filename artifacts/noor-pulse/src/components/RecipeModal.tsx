"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { foodById } from "@/lib/foods";
import { foodLabel, unitLabel } from "@/lib/i18n";
import { nutrition } from "@/lib/rules";
import { recipeFor } from "@/lib/recipes";
import { useLocale, useT } from "./LocaleContext";
import { StepBtn } from "./ui";

/** A dish's ingredients (scaled to the number of servings), rough cost and a short method. */
export default function RecipeModal({ foodId, servings = 1, onClose }: { foodId: string; servings?: number; onClose: () => void }) {
  const t = useT(), locale = useLocale();
  const [n, setN] = useState(Math.min(8, Math.max(1, Math.round(servings))));
  const f = foodById(foodId);
  const r = recipeFor(foodId, n);
  const nut = nutrition([{ foodId, qty: 1 }]);
  if (!f || !r) return null;
  const unitText = (u: string, text: string) => u === "pack" ? `${text} ${t(text === "1" ? "packet" : "packets")}` : u === "pc" ? `${text} ${t(text === "1" ? "piece" : "pieces")}` : text;
  return createPortal(
    <div className="cam-modal" role="dialog" aria-modal="true" aria-label={t("Recipe")} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cam-box recipe-box">
        <div className="row between" style={{ alignItems: "flex-start" }}>
          <div>
            <span className="micro-label">{t("RECIPE")}</span>
            <h3 style={{ margin: "2px 0 0" }}>📖 {foodLabel(f, foodId, locale)}</h3>
            <p className="muted" style={{ margin: "2px 0 0" }}>{t("≈ {kcal} kcal · {protein} g protein", { kcal: nut.kcal, protein: nut.protein })} · {t("per {unit}", { unit: unitLabel(f.unit, locale) })}</p>
          </div>
          <button type="button" className="ghost small" onClick={onClose} aria-label={t("Close")}>✕</button>
        </div>
        <div className="recipe-serv">
          <b>{t("Servings")}</b>
          <div className="stepper" style={{ margin: 0 }}>
            <StepBtn dir={-1} label={t("less")} disabled={n <= 1} onStep={() => setN((x) => Math.max(1, x - 1))} />
            <div className="n" style={{ minWidth: 40 }}>{n}</div>
            <StepBtn dir={1} label={t("more")} disabled={n >= 8} onStep={() => setN((x) => Math.min(8, x + 1))} />
          </div>
        </div>
        <h4 style={{ margin: "14px 0 6px" }}>{t("Ingredients")}</h4>
        <ul className="recipe-ing">
          {r.ingredients.map((i) => (
            <li key={i.id}><span>{t(i.name)}</span><span className="muted">{unitText(i.unit, i.text)}</span><span className="gro-cost">Rs {i.cost.toLocaleString("en-PK")}</span></li>
          ))}
        </ul>
        <p className="muted" style={{ margin: "6px 0 0", fontSize: 12.5 }}>≈ Rs {(r.costPerServing * n).toLocaleString("en-PK")} {t("for {n} serving(s)", { n })} · {t("Estimates only; prices vary from place to place.")}</p>
        <h4 style={{ margin: "14px 0 6px" }}>{t("Method")}</h4>
        {r.method.length ? <ol className="recipe-steps">{r.method.map((m, i) => <li key={i}>{t(m)}</li>)}</ol> : <p className="muted">{t("Cook it the way you usually do. We've listed what goes in.")}</p>}
        <div className="row" style={{ justifyContent: "center", marginTop: 14 }}><button className="gold" onClick={onClose}>{t("Close")}</button></div>
      </div>
    </div>,
    document.body
  );
}
