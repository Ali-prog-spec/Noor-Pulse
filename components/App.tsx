"use client";
import { useState } from "react";
import { DISCLAIMER } from "@/lib/safety";
import { Ctx, makeT, useStore } from "./store";
import Onboarding from "./Onboarding";
import { HealthScreen, MealLogger, ProgressScreen } from "./Screens";
import Dashboard from "./Dashboard";
import CheckInScreen from "./CheckIn";
import { ICONS, Logo } from "./ui";

export default function App() {
  const { s, update, reset, ready } = useStore();
  const [screen, setScreen] = useState("welcome");
  const t = makeT(s.locale);
  if (!ready) return <main><p className="muted">Loading…</p></main>;
  const ctx: Ctx = { s, update, t, go: setScreen };
  const hasPlan = !!s.profile && s.plan.length > 0;
  const view = !hasPlan && screen !== "onboard" ? "welcome" : screen === "welcome" ? "home" : screen;

  return (
    <div className={s.locale === "ur" ? "rtl" : ""}>
      <main>
        {view === "welcome" && (
          <div className="fade" style={{ paddingTop: 18 }}>
            <div className="row between" style={{ marginBottom: 16 }}>
              <div className="brand"><span className="logo"><Logo /></span>Ramadan Sync</div>
              <select style={{ width: "auto", padding: "7px 12px" }} value={s.locale} onChange={(e) => update({ locale: e.target.value as "en" | "ur" })}><option value="en">English</option><option value="ur">اردو</option></select>
            </div>
            <div className="card hero" style={{ padding: "34px 24px" }}>
              <div className="stars" />
              <p className="pill" style={{ background: "rgba(243,220,160,.2)", color: "#f3dca0", position: "relative" }}>🌙 Built for Pakistan · Ramadan 2027</p>
              <h1 style={{ position: "relative" }}>Your 30-day Ramadan,<br />tuned to <span style={{ color: "#f3dca0" }}>you</span>.</h1>
              <p style={{ position: "relative", maxWidth: 440, color: "#d7ece5" }}>A personal Sehri &amp; Iftar plan that adapts to your energy, appetite and sleep, built around the food you actually eat.</p>
              <div className="row" style={{ position: "relative", marginTop: 18 }}>
                <button className="gold big" onClick={() => setScreen("onboard")}>Build my plan · 2 min</button>
              </div>
              <p className="muted" style={{ position: "relative", marginTop: 12 }}>profile → plan → log → learn → adjust</p>
            </div>
            <div className="feat" style={{ marginBottom: 14 }}>
              <div><span className="em">🗓️</span><h3>Adaptive 30-day plan</h3><p className="muted">Transparent rules, not random AI. Every change explains why.</p></div>
              <div><span className="em">🍛</span><h3>Log in plain words</h3><p className="muted">"2 rotis, daal and dahi": Groq understands, verified data counts.</p></div>
              <div><span className="em">🩺</span><h3>Safety first</h3><p className="muted">Diabetes &amp; BP support that routes decisions to your clinician.</p></div>
            </div>
            <div className="warn">{DISCLAIMER}</div>
          </div>
        )}
        {hasPlan && view !== "onboard" && view !== "welcome" && <div className="topbar"><div className="brand"><span className="logo"><Logo /></span>Ramadan Sync</div><span className="pill" style={{ margin: 0 }}>Day {s.day} / 30</span></div>}
        {view === "onboard" && <Onboarding ctx={ctx} />}
        {view === "home" && <Dashboard ctx={ctx} />}
        {view === "log" && <MealLogger ctx={ctx} />}
        {view === "checkin" && <CheckInScreen ctx={ctx} />}
        {view === "health" && <HealthScreen ctx={ctx} />}
        {view === "progress" && <ProgressScreen ctx={ctx} />}
        {hasPlan && view !== "onboard" && (
          <div className="card muted" style={{ boxShadow: "none" }}>
            <div className="row"><select style={{ width: "auto" }} value={s.locale} onChange={(e) => update({ locale: e.target.value as "en" | "ur" })}><option value="en">English</option><option value="ur">اردو</option></select>
              <button className="ghost small" onClick={() => setScreen("onboard")}>Edit profile / regenerate plan</button>
              <button className="ghost small" onClick={() => { if (confirm("Delete all demo data on this device?")) { reset(); setScreen("welcome"); } }}>Delete my data</button></div>
            <p>Privacy: everything is stored only in this browser. Only meal text, allergies and coarse signals are sent to the AI. {DISCLAIMER}</p>
          </div>
        )}
      </main>
      {hasPlan && view !== "onboard" && (
        <nav className="nav">
          {(["home", "log", "checkin", "health", "progress"] as const).map((k) => (
            <button key={k} className={view === k ? "on" : ""} onClick={() => setScreen(k)}>{ICONS[k]}{t(k)}</button>
          ))}
        </nav>
      )}
    </div>
  );
}
