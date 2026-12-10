"use client";
import { useEffect, useRef, useState } from "react";
import { DISCLAIMER } from "@/lib/safety";
import { Ctx, makeT, useStore } from "./store";
import Onboarding from "./Onboarding";
import { HealthScreen, MealLogger, ProgressScreen } from "./Screens";
import Dashboard from "./Dashboard";
import Settings from "./Settings";
import CheckInScreen from "./CheckIn";
import AuthScreen, { type AuthUser } from "./AuthScreen";
import { ICONS, Logo, ThemeToggle } from "./ui";
import { Card3D, EditorialBackdrop, ExpandTool, PageSplash, ScrollFlow } from "./Motion";

const SCREEN_LABELS: Record<string, string> = {
  welcome: "Welcome",
  auth: "Account",
  onboard: "Personalize Plan",
  home: "Today",
  log: "Log Meal",
  checkin: "Daily Check-in",
  health: "Health & Safety",
  progress: "Progress",
  settings: "Settings",
};

const SCREEN_INDEX: Record<string, string> = {
  welcome: "01",
  onboard: "02",
  home: "01",
  log: "02",
  checkin: "03",
  health: "04",
  progress: "05",
  settings: "06",
};

export default function App() {
  const { s, update, reset, replace, ready } = useStore();
  const [screen, setScreen] = useState("welcome");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const skipSave = useRef(true);
  const [authError, setAuthError] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [splash, setSplash] = useState<{ active: boolean; label: string }>({ active: false, label: "" });
  const splashTimers = useRef<number[]>([]);
  const t = makeT(s.locale);

  function navigate(next: string) {
    if (next === screen) return;
    splashTimers.current.forEach((id) => clearTimeout(id));
    splashTimers.current = [];
    setSplash({ active: true, label: SCREEN_LABELS[next] ?? "" });
    const t1 = window.setTimeout(() => {
      setScreen(next);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }, 200);
    const t2 = window.setTimeout(() => {
      setSplash((prev) => ({ ...prev, active: false }));
    }, 440);
    splashTimers.current = [t1, t2];
  }

  // Returning from Google sign-in
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const err = q.get("auth_error");
    if (q.get("auth") === "google") setScreen("home");
    if (err) {
      const msg: Record<string, string> = {
        google_not_configured: "Google sign-in isn't set up on this server yet.",
        google_cancelled: "Google sign-in was cancelled. Please try again.",
        google_unverified: "That Google account's email isn't verified.",
        google_failed: "Google sign-in failed. Please try again.",
      };
      setAuthError(msg[err] ?? "Sign-in failed.");
      setAuthMode("login");
      setScreen("auth");
    }
    if (q.has("auth") || err) window.history.replaceState({}, "", window.location.pathname);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.user) setUser(j.user);
      })
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null); setSynced(null);
    reset(); // don't leave a signed-out user's health data in this browser
    setScreen("welcome");
  }

  // Load this account's saved data once after sign-in (or push local data up if the account is new).
  useEffect(() => {
    if (!user || !ready || synced === user.id) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch("/api/state");
        const j = r.ok ? await r.json() : null;
        if (cancelled) return;
        if (j?.state?.profile) { skipSave.current = true; replace(j.state); }
        else if (s.profile) await fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state: s }) });
        else setScreen((sc) => (sc === "home" ? "onboard" : sc));
      } catch { if (!cancelled) setSyncing("error"); }
      if (!cancelled) setSynced(user.id);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, ready]);

  // Debounced auto-save to the database while signed in.
  useEffect(() => {
    if (!user || synced !== user.id) return;
    if (skipSave.current) { skipSave.current = false; return; }
    setSyncing("saving");
    const id = setTimeout(async () => {
      try {
        const r = await fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state: s }) });
        setSyncing(r.ok ? "saved" : "error");
      } catch { setSyncing("error"); }
    }, 800);
    return () => clearTimeout(id);
  }, [s, user, synced]);

  function openAuth(mode: "login" | "signup") {
    setAuthMode(mode);
    navigate("auth");
  }

  if (!ready) {
    return (
      <>
        <EditorialBackdrop />
        <main><div className="loading"><div className="spin" /><p className="muted">Awakening Noor Pulse…</p></div></main>
      </>
    );
  }
  const ctx: Ctx = { s, update, t, go: navigate };
  const hasPlan = !!s.profile && s.plan.length > 0;
  const view = screen === "auth" ? "auth" : !hasPlan && screen !== "onboard" ? "welcome" : screen === "welcome" ? "home" : screen;

  return (
    <div className={s.locale === "ur" ? "rtl" : ""}>
      <PageSplash active={splash.active} label={splash.label} />
      <EditorialBackdrop indexLabel={SCREEN_INDEX[view] ?? "01"} />
      <main>
        {view === "welcome" && (
          <div className="fade" style={{ paddingTop: 18 }}>
            <div className="topbar" style={{ marginTop: 0 }}>
              <div className="brand">
                <span className="logo"><Logo /></span>
                <span>Noor Pulse</span>
              </div>
              <div className="row" style={{ gap: 8 }}>
                {user ? (
                  <>
                    <span className="pill amber" style={{ margin: 0 }}>👤 {user.name.split(" ")[0]}</span>
                    <button type="button" className="ghost small" onClick={logout}>Sign out</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="ghost small" onClick={() => openAuth("login")}>Sign in</button>
                    <button type="button" className="gold small" onClick={() => openAuth("signup")}>Sign up</button>
                  </>
                )}
                <ThemeToggle theme={s.theme} onToggle={() => update({ theme: s.theme === "dark" ? "light" : "dark" })} />
                <select
                  aria-label="Language"
                  style={{ width: "auto", padding: "6px 12px", borderRadius: 12 }}
                  value={s.locale}
                  onChange={(e) => update({ locale: e.target.value as "en" | "ur" })}
                >
                  <option value="en">English</option>
                  <option value="ur">اردو</option>
                </select>
              </div>
            </div>

            <div className="hero-editorial">
              <span className="micro-label">A CALMER RAMADAN · BUILT FOR PAKISTAN</span>
              <h1 className="hero-title-fx">
                Noor Pulse<br />
                <span className="amber-ink">is your rhythm.</span>
              </h1>
              <p className="muted" style={{ maxWidth: 460, fontSize: "0.98rem", marginBottom: 18 }}>
                A mindful 30-day Sehri &amp; Iftar companion that adapts to your energy, appetite, and sleep — built around the Pakistani foods you actually eat.
              </p>

              <div className="row" style={{ gap: 16, marginBottom: 24 }}>
                <button className="cta-editorial" onClick={() => navigate("onboard")}>
                  <span className="cta-circle" aria-hidden="true">→</span>
                  <span className="cta-text">Explore the journey · 2 min</span>
                </button>
              </div>
            </div>

            <ScrollFlow>
              <Card3D dark intensity={9} className="hero" style={{ padding: "28px 24px" }}>
                <div className="stars" />
                <div className="row between" style={{ marginBottom: 10 }}>
                  <span className="pill" style={{ background: "rgba(255, 158, 27, 0.2)", color: "#ffe6b8" }}>
                    🌙 Ramadan 2027 · Adaptive Engine
                  </span>
                  <span className="micro-label" style={{ color: "rgba(255,230,184,0.65)" }}>01 / FLOW</span>
                </div>
                <h2 style={{ fontSize: "1.65rem", marginBottom: 8 }}>
                  Your 30-day Ramadan, tuned to <span style={{ color: "#ff9e1b" }}>you</span>.
                </h2>
                <p className="muted" style={{ maxWidth: 470, marginBottom: 16 }}>
                  Profile → 30-day plan → plain-language meal log → evening check-in → transparent daily adjustments.
                </p>
                <div className="row">
                  <button className="gold big" onClick={() => navigate("onboard")}>Build my plan · 2 min</button>
                </div>
              </Card3D>
            </ScrollFlow>

            <div className="feat" style={{ marginBottom: 16 }}>
              <ScrollFlow delay={40}>
                <Card3D intensity={10} style={{ height: "100%", marginBottom: 0 }}>
                  <span className="feat-em">🗓️</span>
                  <span className="micro-label" style={{ display: "block", marginBottom: 4 }}>01 · ADAPTIVE</span>
                  <h3>30-day living plan</h3>
                  <p className="muted">Deterministic rules, never random AI. Every portion shift explains why.</p>
                </Card3D>
              </ScrollFlow>
              <ScrollFlow delay={90}>
                <Card3D intensity={10} style={{ height: "100%", marginBottom: 0 }}>
                  <span className="feat-em">🍛</span>
                  <span className="micro-label" style={{ display: "block", marginBottom: 4 }}>02 · NATURAL</span>
                  <h3>Log in plain words</h3>
                  <p className="muted">&ldquo;2 rotis, daal and dahi&rdquo; — Groq understands, verified catalogue counts.</p>
                </Card3D>
              </ScrollFlow>
              <ScrollFlow delay={140}>
                <Card3D intensity={10} style={{ height: "100%", marginBottom: 0 }}>
                  <span className="feat-em">🩺</span>
                  <span className="micro-label" style={{ display: "block", marginBottom: 4 }}>03 · CLINICAL</span>
                  <h3>Safety first</h3>
                  <p className="muted">Diabetes &amp; BP support that routes medical decisions to your clinician.</p>
                </Card3D>
              </ScrollFlow>
            </div>

            <ExpandTool
              eyebrow="HOW NOOR PULSE WORKS"
              title="Tap to inspect the 5-step rhythm"
              defaultOpen={false}
            >
              <div className="opt-line"><b>1. Mindful Onboarding</b> — Set your goal, activity, allergies, and any health checkpoints in under 2 minutes.</div>
              <div className="opt-line"><b>2. 30-Day Sehri &amp; Iftar</b> — Receive balanced Pakistani meal options with clear kcal &amp; protein estimates.</div>
              <div className="opt-line"><b>3. Natural Meal Logging</b> — Type what you ate in everyday words; review and confirm portions.</div>
              <div className="opt-line"><b>4. Evening Check-in</b> — Rate energy, appetite, sleep, and hydration in 20 seconds.</div>
              <div className="opt-line"><b>5. Transparent Adaptation</b> — Tomorrow&apos;s portions gently adjust with a clear &ldquo;Why am I seeing this?&rdquo; note.</div>
            </ExpandTool>

            <ScrollFlow>
              <div className="warn">{DISCLAIMER}</div>
            </ScrollFlow>
          </div>
        )}

        {view === "auth" && (
          <AuthScreen
            theme={s.theme}
            onToggleTheme={() => update({ theme: s.theme === "dark" ? "light" : "dark" })}
            initialMode={authMode}
            initialError={authError}
            onSuccess={(u) => {
              setUser(u);
              navigate("home"); // sync effect routes brand-new accounts to the survey
            }}
            onBack={() => navigate(hasPlan ? "home" : "welcome")}
          />
        )}

        {hasPlan && view !== "onboard" && view !== "welcome" && view !== "auth" && (
          <div className="topbar">
            <div className="brand">
              <span className="logo"><Logo /></span>
              <span>Noor Pulse</span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              {user ? (
                <span className="pill" style={{ margin: 0 }}>👤 {user.name.split(" ")[0]}</span>
              ) : (
                <button type="button" className="ghost small" onClick={() => openAuth("login")}>Sign in</button>
              )}
              <ThemeToggle theme={s.theme} onToggle={() => update({ theme: s.theme === "dark" ? "light" : "dark" })} />
              <span className="pill amber" style={{ margin: 0 }}>Day {s.day} / 30</span>
            </div>
          </div>
        )}

        {view === "onboard" && <Onboarding ctx={ctx} />}
        {view === "home" && <Dashboard ctx={ctx} />}
        {view === "log" && <MealLogger ctx={ctx} />}
        {view === "checkin" && <CheckInScreen ctx={ctx} />}
        {view === "health" && <HealthScreen ctx={ctx} />}
        {view === "progress" && <ProgressScreen ctx={ctx} />}

        {view === "settings" && (
          <Settings
            ctx={ctx} user={user} syncing={syncing} openAuth={openAuth}
            onUser={(u) => setUser(u)}
            onLogout={logout}
            onWipe={async () => { reset(); if (user) await fetch("/api/state", { method: "DELETE" }).catch(() => {}); setScreen("welcome"); }}
            onDeleted={() => { setUser(null); setSynced(null); reset(); setScreen("welcome"); }}
          />
        )}
      </main>

      {hasPlan && view !== "onboard" && view !== "auth" && (
        <nav className="nav" aria-label="Primary">
          {(["home", "log", "checkin", "health", "progress", "settings"] as const).map((k) => (
            <button key={k} className={view === k ? "on" : ""} onClick={() => navigate(k)}>
              {ICONS[k]}
              {t(k)}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
