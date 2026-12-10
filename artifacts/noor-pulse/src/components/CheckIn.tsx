"use client";
import { useState } from "react";
import { URGENT_PANEL } from "@/lib/safety";
import type { CheckIn } from "@/lib/types";
import { isPeriodDay } from "@/lib/period";
import type { Ctx } from "./store";
import { Card3D, ScrollFlow } from "./Motion";
import { useLocale } from "./LocaleContext";
import { adjText } from "@/lib/i18n";

function Scale({ v, onChange, faces, lo, hi }: { v: number; onChange: (n: number) => void; faces: string[]; lo: string; hi: string }) {
  return (
    <>
      <div className="scale">
        {faces.map((f, i) => (
          <button key={i} type="button" className={v === i + 1 ? "on" : ""} onClick={() => onChange(i + 1)}>
            {f}
          </button>
        ))}
      </div>
      <div className="scale-l"><span>{lo}</span><span>{hi}</span></div>
    </>
  );
}

export default function CheckInScreen({ ctx }: { ctx: Ctx }) {
  const { s, update, t } = ctx;
  const locale = useLocale();
  const existing = s.checkins.find((c) => c.day === s.day);
  const hydCount = (s.hydration[s.day] ?? []).filter(Boolean).length;
  const [c, setC] = useState<CheckIn>(existing ?? { day: s.day, energy: 3, appetite: 3, sleep: 7, glasses: hydCount, symptoms: "", missedSehri: false });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string[] | null>(null);
  const [err, setErr] = useState("");
  const [waterUnit, setWaterUnit] = useState<"glasses" | "liters">("glasses");

  async function submit() {
    setBusy(true); setErr("");
    const checkins = [...s.checkins.filter((x) => x.day !== s.day), { ...c, day: s.day, missedSehri: isPeriodDay(s, s.day) ? false : c.missedSehri }]; // Sehri is not part of a period day
    let result: { scale: { sehri: number; iftar: number }; adjustments: any[] } | null = null;
    try {
      const r = await fetch("/api/plan/adapt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day: s.day, checkins }) });
      if (r.ok) result = await r.json();
    } catch {}
    if (!result) setErr(t("Saved your check-in, but couldn't adapt tomorrow's plan right now. Prebuilt suggestions stay in place."));
    const plan = s.plan.map((d) => d.day === s.day + 1 && result ? { ...d, scale: { ...d.scale, ...result.scale }, adjustments: result.adjustments } : d);
    update({ checkins, plan });
    setMsg(result ? (result.adjustments.length ? result.adjustments.map((a) => { const x = adjText(a, t, locale); return `${x.change} — ${x.reason}`; }) : [t("Nothing needs to change. Tomorrow stays as planned.")]) : []);
    setBusy(false);
  }

  return (
    <div className="fade">
      <ScrollFlow>
        <Card3D dark intensity={7} className="hero">
          <div className="stars" />
          <span className="micro-label" style={{ color: "rgba(255, 210, 145, 0.78)" }}>{t("DAILY REFLECTION")}</span>
          <h2 style={{ position: "relative", marginTop: 4 }}>{t("Evening check-in")} · {t("day")} {s.day}</h2>
          <p className="muted" style={{ position: "relative", margin: 0 }}>{t("Takes 20 seconds. Tomorrow's plan adapts to how today went.")}</p>
        </Card3D>
      </ScrollFlow>

      <ScrollFlow>
        <Card3D intensity={6}>
          <label style={{ marginTop: 0 }}>⚡ {t("energy")}</label>
          <Scale v={c.energy} onChange={(n) => setC({ ...c, energy: n })} faces={["😩", "😕", "😐", "🙂", "😄"]} lo={t("Very low")} hi={t("Great")} />
        </Card3D>
      </ScrollFlow>

      <ScrollFlow>
        <Card3D intensity={6}>
          <label style={{ marginTop: 0 }}>🍽️ {t("appetite")}</label>
          <Scale v={c.appetite} onChange={(n) => setC({ ...c, appetite: n })} faces={["🥣", "😶", "😐", "🙂", "😋"]} lo={t("None")} hi={t("Hungry")} />
        </Card3D>
      </ScrollFlow>

      <ScrollFlow>
        <Card3D intensity={5}>
          <label style={{ marginTop: 0 }}>😴 {t("sleep")}: <b>{c.sleep}{t("h")}</b></label>
          <input type="range" min={0} max={12} step={0.5} value={c.sleep} onChange={(e) => setC({ ...c, sleep: Number(e.target.value) })} />
          <div className="row between" style={{ marginTop: 12, marginBottom: 4 }}>
            <label style={{ margin: 0 }}>
              💧 {t("Fluid between Iftar and Sehri:")}{" "}
              <b>
                {waterUnit === "glasses"
                  ? `${c.glasses} ${t("glasses")} (≈ ${(c.glasses * 0.25).toFixed(2)} L)`
                  : `${(c.glasses * 0.25).toFixed(2)} L (≈ ${c.glasses} ${t("glasses")})`}
              </b>
            </label>
            <div className="auth-tabs" style={{ width: "auto", padding: 3, gap: 4 }}>
              <button
                type="button"
                className={waterUnit === "glasses" ? "on" : ""}
                style={{ padding: "4px 10px", fontSize: "0.72rem" }}
                onClick={() => setWaterUnit("glasses")}
              >
                {t("Glasses")}
              </button>
              <button
                type="button"
                className={waterUnit === "liters" ? "on" : ""}
                style={{ padding: "4px 10px", fontSize: "0.72rem" }}
                onClick={() => setWaterUnit("liters")}
              >
                {t("Liters")}
              </button>
            </div>
          </div>
          {waterUnit === "glasses" ? (
            <input type="range" min={0} max={16} value={c.glasses} onChange={(e) => setC({ ...c, glasses: Number(e.target.value) })} />
          ) : (
            <input
              type="range"
              min={0}
              max={4}
              step={0.25}
              value={c.glasses * 0.25}
              onChange={(e) => setC({ ...c, glasses: Math.round(Number(e.target.value) / 0.25) })}
            />
          )}
          {!isPeriodDay(s, s.day) && <label className="chk" style={{ marginTop: 12 }}>
            <input type="checkbox" checked={c.missedSehri} onChange={(e) => setC({ ...c, missedSehri: e.target.checked })} />
            {t("I missed Sehri today")}
          </label>}
          <label>{t("Any symptoms?")} <span className="muted">{t("(optional, stays on this device)")}</span></label>
          <input value={c.symptoms} onChange={(e) => setC({ ...c, symptoms: e.target.value })} placeholder={t("e.g. headache")} />
          {c.symptoms.trim() && <div className="urgent" style={{ marginTop: 10, marginBottom: 0 }}>{t(URGENT_PANEL)}</div>}
        </Card3D>
      </ScrollFlow>

      <ScrollFlow>
        <button className="gold big" style={{ width: "100%", marginBottom: 14 }} disabled={busy} onClick={submit}>
          {busy ? t("Adapting tomorrow…") : t("Save & adapt tomorrow ✨")}
        </button>
      </ScrollFlow>

      {err && <p className="err">{err}</p>}
      {msg && (
        <ScrollFlow>
          <Card3D intensity={6} className="fade">
            <h3>{t("Tomorrow's adjustments")}</h3>
            {msg.map((m, i) => (
              <div key={i} className="why"><b>{t("Why am I seeing this?")}</b> {m}</div>
            ))}
          </Card3D>
        </ScrollFlow>
      )}
    </div>
  );
}
