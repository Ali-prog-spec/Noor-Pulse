"use client";
import ShareCard from "./ShareCard";
import { useState } from "react";
import { myPeriodDays } from "@/lib/period";
import { fillTpl, weeklyStats } from "@/lib/weekly";
import { useLocale, useT } from "./LocaleContext";
import { ExpandTool } from "./Motion";
import type { Ctx } from "./store";

export default function WeeklySummary({ ctx }: { ctx: Ctx }) {
  const { s } = ctx;
  const t = useT(), locale = useLocale();
  const [week, setWeek] = useState(Math.min(5, Math.ceil(s.day / 7)));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const st = weeklyStats(week, s.checkins, s.meals, s.hydration, s.estimate!, myPeriodDays(s));
  const has = st.insights.length > 0;

  async function write() {
    setBusy(true); setErr(""); setText("");
    try {
      const r = await fetch("/api/summary", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale, facts: st.insights.map((i) => fillTpl(i.tpl, i.vars)) }) });
      const j = await r.json();
      if (!r.ok) setErr(t(j.error ?? "Couldn't write the summary right now.")); else setText(j.text);
    } catch { setErr(t("Couldn't write the summary right now.")); }
    setBusy(false);
  }
  const weeks = [1, 2, 3, 4, 5];

  return (
    <ExpandTool eyebrow={t("WEEKLY SUMMARY")} title={t("Your week in plain words")} badge={<span className="pill amber">{t("Days {a}–{b}", { a: st.from, b: st.to })}</span>} defaultOpen>
      <div className="row" style={{ gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {weeks.map((w) => (
          <button key={w} type="button" className={w === week ? "small" : "ghost small"} onClick={() => { setWeek(w); setText(""); setErr(""); }}>{t("Week {n}", { n: w })}</button>
        ))}
      </div>
      {!has ? (
        <p className="muted" style={{ margin: 0 }}>{t("Log meals and do daily check-ins this week and your summary will appear here.")}</p>
      ) : (
        <>
          <div className="week-stats">
            <div><span className="muted">{t("Energy")}</span><b>{st.energy ?? "–"}/5</b></div>
            <div><span className="muted">{t("Sleep (hours)")}</span><b>{st.sleep ?? "–"}</b></div>
            <div><span className="muted">{t("Water reminders")}</span><b>{st.glasses ?? "–"}/4</b></div>
            <div><span className="muted">{t("Avg kcal")}</span><b>{st.kcal !== null ? Math.round(st.kcal) : "–"}</b></div>
          </div>
          {st.insights.map((i, k) => (
            <div key={k} className="why" style={{ borderInlineStartColor: i.tone === "watch" ? "var(--amber)" : undefined }}>
              {i.tone === "good" ? "✅ " : i.tone === "watch" ? "👀 " : "ℹ️ "}{t(i.tpl, i.vars)}
            </div>
          ))}
          <div className="row" style={{ marginTop: 10, gap: 8 }}>
            <button className="gold small" disabled={busy} onClick={write}>{busy ? t("Writing…") : t("✨ Write my summary")}</button>
          </div>
          <ShareCard st={st} day={s.day} />
          {text && <div className="why" style={{ marginTop: 10 }}><b>Noor:</b> {text}</div>}
          {err && <p className="err">{err}</p>}
          <p className="muted" style={{ fontSize: "0.8rem", marginBottom: 0 }}>{t("Based only on what you logged. Self-reported trends, not medical advice.")}</p>
        </>
      )}
    </ExpandTool>
  );
}
