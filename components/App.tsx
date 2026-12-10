"use client";
import { useState } from "react";
import { DISCLAIMER } from "@/lib/safety";
import { Ctx, makeT, useStore } from "./store";
import Onboarding from "./Onboarding";
import { CheckInScreen, Dashboard, HealthScreen, MealLogger, ProgressScreen } from "./Screens";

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
          <>
            <div className="card hero">
              <h1>Ramadan Sync</h1>
              <p>AI-powered Ramadan energy, nutrition &amp; health companion for Pakistani users.</p>
              <p className="muted">profile → plan → log → learn → adjust</p>
              <div className="row">
                <button style={{ background: "#c8962b", borderColor: "#c8962b" }} onClick={() => setScreen("onboard")}>Start (2–3 minutes)</button>
                <select style={{ width: "auto" }} value={s.locale} onChange={(e) => update({ locale: e.target.value as "en" | "ur" })}><option value="en">English</option><option value="ur">اردو</option></select>
              </div>
            </div>
            <div className="warn">{DISCLAIMER}</div>
            <div className="card"><h3>What you get</h3><ul><li>A structured 30-day Sehri &amp; Iftar plan built from transparent rules</li><li>Natural-language meal logging with Pakistani foods (powered by Groq)</li><li>Daily check-ins that adapt tomorrow — with a visible “why”</li><li>Diabetes / blood-pressure tracking with clinician-first safety guidance</li></ul></div>
          </>
        )}
        {view === "onboard" && <Onboarding ctx={ctx} />}
        {view === "home" && <Dashboard ctx={ctx} />}
        {view === "log" && <MealLogger ctx={ctx} />}
        {view === "checkin" && <CheckInScreen ctx={ctx} />}
        {view === "health" && <HealthScreen ctx={ctx} />}
        {view === "progress" && <ProgressScreen ctx={ctx} />}
        {hasPlan && view !== "onboard" && (
          <div className="card muted">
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
            <button key={k} className={view === k ? "on" : ""} onClick={() => setScreen(k)}>{t(k)}</button>
          ))}
        </nav>
      )}
    </div>
  );
}
