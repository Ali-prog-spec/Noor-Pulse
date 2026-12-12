"use client";
import { useEffect, useRef, useState } from "react";
import { DISCLAIMER } from "@/lib/safety";
import { Ctx, makeT, useStore } from "./store";
import { LocaleContext } from "./LocaleContext";
import Onboarding from "./Onboarding";
import { HealthScreen, MealLogger, ProgressScreen } from "./Screens";
import Dashboard from "./Dashboard";
import Settings from "./Settings";
import CheckInScreen from "./CheckIn";
import AskNoor from "./AskNoor";
import { useReminders } from "./useReminders";
import { isoDate, ramadanDay, startForDay } from "@/lib/ramadan";
import { myPeriodDays } from "@/lib/period";
import { demoState } from "@/lib/demo";
import GroceryList from "./GroceryList";
import AuthScreen, { type AuthUser } from "./AuthScreen";
import { ICONS, LocaleToggle, Logo, ThemeToggle, UserMenu } from "./ui";
import { Card3D, EditorialBackdrop, PageSplash, ScrollFlow } from "./Motion";

const NAV = ["home", "ask", "log", "grocery", "checkin", "health", "progress", "settings"] as const;

const SCREEN_LABELS: Record<string, string> = {
  welcome: "Welcome",
  auth: "Account",
  onboard: "Personalize Plan",
  home: "Today",
  ask: "Ask Noor",
  log: "Log Meal",
  grocery: "Grocery List",
  checkin: "Daily Check-in",
  health: "Health & Safety",
  progress: "Progress",
  settings: "Settings",
};

const SCREEN_INDEX: Record<string, string> = {
  welcome: "01",
  onboard: "02",
  home: "01",
  ask: "02",
  log: "02",
  grocery: "03",
  checkin: "03",
  health: "04",
  progress: "05",
  settings: "06",
};

export default function App() {
  const { s, update, reset, replace, ready } = useStore();
  const [screen, setScreen] = useState("welcome");
  // Live share of requests answered without AI on this server (shown only once there is enough traffic to mean something).
  const [aiStat, setAiStat] = useState<number | null>(null);
  useEffect(() => {
    fetch("/api/usage").then((r) => (r.ok ? r.json() : null)).then((u) => {
      if (!u) return; const all = (u.local ?? 0) + (u.cached ?? 0) + (u.aiCalls ?? 0);
      if (all >= 8) setAiStat(Math.round((((u.local ?? 0) + (u.cached ?? 0)) / all) * 100));
    }).catch(() => {});
  }, []);
  // A short branded intro the first time the app opens in a tab (skipped on refresh within the same tab).
  const [introDone, setIntroDone] = useState(() => { try { return sessionStorage.getItem("noor-intro") === "1"; } catch { return true; } });
  useEffect(() => {
    if (introDone) return;
    const id = window.setTimeout(() => { try { sessionStorage.setItem("noor-intro", "1"); } catch {} setIntroDone(true); }, 2000);
    return () => clearTimeout(id);
  }, [introDone]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  // Guest mode: no account, data stays on this device and is wiped when the guest exits.
  const [guest, setGuest] = useState(() => { try { return localStorage.getItem("noor-guest") === "1"; } catch { return false; } });
  const markGuest = (on: boolean) => { setGuest(on); try { on ? localStorage.setItem("noor-guest", "1") : localStorage.removeItem("noor-guest"); } catch {} };
  const [syncing, setSyncing] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const skipSave = useRef(true);
  const [authError, setAuthError] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [splash, setSplash] = useState<{ active: boolean; label: string }>({ active: false, label: "" });
  const [morphing, setMorphing] = useState(false);
  const splashTimers = useRef<number[]>([]);
  const topbarRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const t = makeT(s.locale);

  useEffect(() => {
    let lastY = window.scrollY;
    let acc = 0; // distance scrolled in the current direction (hysteresis)
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const el = slotRef.current;
        const dy = y - lastY;
        lastY = y;
        if (!el || dy === 0) return;
        acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
        const compact = el.dataset.compact === "true";
        const next = y <= 24 ? false : !compact && y > 90 && acc > 36 ? true : compact && acc < -60 ? false : compact;
        if (next !== compact) el.dataset.compact = String(next);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  function navigate(next: string) {
    if (next === screen) return;
    splashTimers.current.forEach((id) => clearTimeout(id));
    splashTimers.current = [];
    setSplash({ active: true, label: SCREEN_LABELS[next] ? t(SCREEN_LABELS[next]) : "" });
    const t1 = window.setTimeout(() => {
      try { window.history.pushState({ noor: 1, screen: next }, ""); } catch {} // so the browser Back button walks through the app's own pages
      setScreen(next);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }, 200);
    const t2 = window.setTimeout(() => {
      setSplash((prev) => ({ ...prev, active: false }));
    }, 440);
    splashTimers.current = [t1, t2];
  }

  // Browser Back/Forward move between the app's screens and never leave the app (e.g. back into a Google sign-in page).
  const screenRef = useRef(screen);
  screenRef.current = screen;
  useEffect(() => {
    try {
      window.history.replaceState({ noor: 1, root: 1 }, "");
      window.history.pushState({ noor: 1, screen: screenRef.current }, "");
    } catch {}
    const onPop = (e: PopStateEvent) => {
      const st = e.state as { noor?: number; root?: number; screen?: string } | null;
      if (!st?.noor || st.root || !st.screen) {
        try { window.history.pushState({ noor: 1, screen: screenRef.current }, ""); } catch {} // already at the first screen: stay here
        return;
      }
      setScreen(st.screen);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // Screens changed without navigate() (sign-out, restore after refresh…) update the current history entry instead of adding one.
  useEffect(() => {
    try { if (window.history.state?.noor && window.history.state.screen !== screen) window.history.replaceState({ noor: 1, screen }, ""); } catch {}
  }, [screen]);

  function switchLocale(next: "en" | "ur") {
    if (next === s.locale) return;
    splashTimers.current.forEach((id) => clearTimeout(id));
    splashTimers.current = [];
    setMorphing(false);
    setSplash({ active: true, label: next === "ur" ? "اردو · Urdu" : "English" });
    const t1 = window.setTimeout(() => {
      update({ locale: next });
      setMorphing(true);
    }, 200);
    const t2 = window.setTimeout(() => {
      setSplash((prev) => ({ ...prev, active: false }));
    }, 440);
    const t3 = window.setTimeout(() => {
      setMorphing(false);
    }, 760);
    splashTimers.current = [t1, t2, t3];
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
      setAuthError(t(msg[err] ?? "Sign-in failed."));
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
    try { sessionStorage.removeItem("noor-screen"); } catch {}
    setUser(null); setSynced(null);
    reset(); // don't leave a signed-out user's health data in this browser
    setScreen("welcome");
  }

  function startGuest() {
    markGuest(true);
    navigate(hasPlan ? "home" : "onboard");
  }
  function startDemo() {
    markGuest(true);
    replace(demoState({ locale: s.locale, theme: s.theme, city: s.city }));
    navigate("home");
  }
  function exitGuest() {
    markGuest(false);
    try { sessionStorage.removeItem("noor-screen"); } catch {}
    reset();
    setScreen("welcome");
  }

  // Returns an error message, or null when the account was deleted.
  async function deleteAccountFromMenu(secret: string): Promise<string | null> {
    try {
      const r = await fetch("/api/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify(user?.google ? { confirmEmail: secret } : { password: secret }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return j.error ?? "Could not delete account.";
      setUser(null); setSynced(null); reset(); try { sessionStorage.removeItem("noor-screen"); } catch {} setScreen("welcome");
      return null;
    } catch { return "Network error. Please try again."; }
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
        // Changes made on this device that never reached the server (app closed or phone locked before the save went out) must win over the older copy there.
        const dk = `noor-dirty:${user.id}`;
        let dirty: string | null = null; try { dirty = localStorage.getItem(dk); } catch {}
        if (dirty && s.profile) {
          const ok = await fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state: s }) }).then((x) => x.ok).catch(() => false);
          if (ok) { try { if (localStorage.getItem(dk) === dirty) localStorage.removeItem(dk); } catch {} }
          if (!ok) setSyncing("error");
        }
        else if (j?.state?.profile) { skipSave.current = true; replace(j.state); }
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
    // Mark "not yet saved" right away (survives the app being closed); cleared only once the server has confirmed this exact version.
    const dk = `noor-dirty:${user.id}`, stamp = String(Date.now());
    try { localStorage.setItem(dk, stamp); } catch {}
    const send = async (keepalive = false) => {
      try {
        const body = JSON.stringify({ state: s });
        const r = await fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body, keepalive: keepalive && body.length < 60000 });
        if (r.ok) { try { if (localStorage.getItem(dk) === stamp) localStorage.removeItem(dk); } catch {} }
        setSyncing(r.ok ? "saved" : "error");
      } catch { setSyncing("error"); }
    };
    const id = setTimeout(() => send(), 800);
    // Phones freeze timers when you switch away or lock the screen: send right now instead of waiting.
    const hide = () => { if (document.visibilityState === "hidden") { clearTimeout(id); send(true); } };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", hide);
    return () => { clearTimeout(id); document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", hide); };
  }, [s, user, synced]);

  function openAuth(mode: "login" | "signup") {
    setAuthMode(mode);
    navigate("auth");
  }

  function startJourney() {
    if (user || guest) {
      navigate("onboard");
    } else {
      openAuth("signup");
    }
  }

  // The bar is absolutely positioned inside a fixed-height slot, so shrinking it never reflows the page.
  useEffect(() => {
    const bar = topbarRef.current, slot = slotRef.current;
    if (!bar || !slot) return;
    const measure = () => { slot.style.height = bar.offsetHeight + "px"; };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [ready, screen, user, s.plan.length, s.locale]);

  // The day follows the real calendar (from the Day 1 date) and moves forward by itself.
  useEffect(() => {
    if (!ready || !s.profile) return;
    const sync = () => {
      if (!s.startDate) { update({ startDate: startForDay(s.day) }); return; } // older data: keep today as the current day
      const d = ramadanDay(s.startDate).day;
      if (d !== s.day) update({ day: d });
    };
    sync();
    const id = window.setInterval(sync, 60_000);
    const vis = () => { if (!document.hidden) sync(); };
    document.addEventListener("visibilitychange", vis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, [ready, s.profile, s.startDate, s.day, update]);

  // Stay on the same page after a refresh (remembered for this browser tab).
  const restored = useRef(false);
  useEffect(() => {
    if (!ready || restored.current) return;
    restored.current = true;
    try {
      const saved = sessionStorage.getItem("noor-screen");
      if (saved && (NAV as readonly string[]).includes(saved) && s.profile && s.plan.length) setScreen((sc) => (sc === "welcome" ? saved : sc));
    } catch {}
  }, [ready, s.profile, s.plan.length]);
  useEffect(() => {
    if (!ready || !restored.current) return;
    try { if ((NAV as readonly string[]).includes(screen)) sessionStorage.setItem("noor-screen", screen); } catch {}
  }, [screen, ready]);

  useReminders(s.notify, s.city, t, { start: s.startDate, period: myPeriodDays(s) });

  if (!ready || !introDone) {
    return (
      <LocaleContext.Provider value={{ locale: s.locale, t }}>
        <PageSplash active intro label={t("Awakening Noor Pulse…")} />
      </LocaleContext.Provider>
    );
  }
  const ctx: Ctx = { s, update, t, go: navigate };
  const hasPlan = !!s.profile && s.plan.length > 0;
  const view =
    screen === "auth" || (screen === "onboard" && !user && !guest)
      ? "auth"
      : !hasPlan && screen !== "onboard"
        ? "welcome"
        : screen === "welcome"
          ? "home"
          : screen;

  return (
    <LocaleContext.Provider value={{ locale: s.locale, t }}>
    <div className={`${s.locale === "ur" ? "rtl" : ""} ${morphing ? "locale-morph" : ""}`.trim()}>
      <PageSplash active={splash.active} label={splash.label} />
      <EditorialBackdrop indexLabel={SCREEN_INDEX[view] ?? "01"} />
      <main>
        {view === "welcome" && (
          <div className="fade" style={{ paddingTop: 18 }}>
            <div className="topbar" style={{ marginTop: 0 }}>
              <div className="brand">
                <span className="logo"><Logo /></span>
                <span>{t("Noor Pulse")}</span>
              </div>
              <div className="row" style={{ gap: 8 }}>
                {user ? (
                  <>
                    <span className="pill amber" style={{ margin: 0 }}>👤 {user.name.split(" ")[0]}</span>
                    <button type="button" className="ghost small" onClick={logout}>{t("Sign out")}</button>
                  </>
                ) : (
                  <>
                    {guest && <span className="pill amber" style={{ margin: 0 }}>👤 {t("Guest")}</span>}
                    <button type="button" className="ghost small" onClick={() => openAuth("login")}>{t("Sign in")}</button>
                    <button type="button" className="gold small" onClick={() => openAuth("signup")}>{t("Sign up")}</button>
                  </>
                )}
                <ThemeToggle theme={s.theme} onToggle={() => update({ theme: s.theme === "dark" ? "light" : "dark" })} />
                <LocaleToggle locale={s.locale} onChange={switchLocale} />
              </div>
            </div>

            <div className="hero-editorial">
              <span className="micro-label">{t("A CALMER RAMADAN · BUILT FOR PAKISTAN")}</span>
              <h1 className="hero-title-fx">
                {t("Noor Pulse")}<br />
                <span className="amber-ink">{t("is your rhythm.")}</span>
              </h1>
              <p className="muted" style={{ maxWidth: 460, fontSize: "0.98rem", marginBottom: 18 }}>
                {t("A mindful 30-day Sehri & Iftar companion that adapts to your energy, appetite, and sleep — built around the Pakistani foods you actually eat.")}
              </p>

              <div className="row" style={{ gap: 16, marginBottom: 24 }}>
                <button className="cta-editorial" onClick={startJourney}>
                  <span className="cta-circle" aria-hidden="true">→</span>
                  <span className="cta-text">{user || guest ? t("Explore the journey · 2 min") : t("Sign up or sign in to begin")}</span>
                </button>
              </div>
            </div>

            <ScrollFlow>
              <Card3D dark intensity={9} className="hero" style={{ padding: "28px 24px" }}>
                <div className="stars" />
                <div className="row between" style={{ marginBottom: 10 }}>
                  <span className="pill" style={{ background: "rgba(255, 158, 27, 0.2)", color: "#ffe6b8" }}>
                    {t("🌙 Ramadan 2027 · Adaptive Engine")}
                  </span>
                  <span className="micro-label" style={{ color: "rgba(255,230,184,0.65)" }}>{t("01 / FLOW")}</span>
                </div>
                <h2 style={{ fontSize: "1.65rem", marginBottom: 8 }}>
                  {s.locale === "ur" ? t("Your 30-day Ramadan, tuned to you.") : <>Your 30-day Ramadan, tuned to <span style={{ color: "#ff9e1b" }}>you</span>.</>}
                </h2>
                <p className="muted" style={{ maxWidth: 470, marginBottom: 16 }}>
                  {user
                    ? t("Profile → 30-day plan → plain-language meal log → evening check-in → transparent daily adjustments.")
                    : t("Sign in or create your account first, then build your personalized 30-day Sehri & Iftar plan.")}
                </p>
                <div className="row">
                  {user || guest ? (
                    <button className="gold big" onClick={startJourney}>{t("Build my plan · 2 min")}</button>
                  ) : (
                    <>
                      <button className="gold big" onClick={() => openAuth("signup")}>{t("Sign up & build my plan ✨")}</button>
                      <button className="ghost big" onClick={() => openAuth("login")}>{t("Sign in")}</button>
                    </>
                  )}
                </div>
              </Card3D>
            </ScrollFlow>

            <ScrollFlow>
              <div className="land-stats">
                {([
                  ["30", "days, one rhythm"],
                  ["88+", "Pakistani foods"],
                  ["2", "languages · EN / اردو"],
                  ["0", "medical claims"],
                ] as const).map(([n, l]) => (
                  <div key={l} className="land-stat"><b>{n}</b><span>{t(l)}</span></div>
                ))}
              </div>
            </ScrollFlow>

            <ScrollFlow><h2 className="land-h">{t("Everything a calmer Ramadan needs")}</h2></ScrollFlow>
            <div className="land-stack">
              {([
                ["🗓️", "ADAPTIVE", "30-day living plan", "Deterministic rules, never random AI. Every portion shift explains why."],
                ["🍛", "NATURAL", "Log in plain words", "“2 rotis, daal and dahi” — understood in English, اردو or Roman Urdu and checked against a verified food list."],
                ["🎤", "VOICE", "Just say it", "Speak your meal, your allergies or your body details. It becomes cards you can check before anything is saved."],
                ["📸", "PHOTO", "Snap your plate", "Take a photo of your meal and get the dish, portion and macros in seconds."],
                ["💬", "ASK NOOR", "Replan in a sentence", "“Going out, eating nahari” — your plan changes, and you review it first. Your chats are saved so you can pick them up again."],
                ["🛒", "SHOPPING", "Grocery list & recipes", "Your plan broken into ingredients with rough costs, an “I already have this” tick and simple recipes. All estimated by AI."],
                ["💰", "BUDGET", "Swaps that stay balanced", "Swap a dish and the skipped one moves to a later day. See the grocery cost change first and set an optional weekly budget."],
                ["🌸", "HER HEALTH", "Period-aware plans", "Iron-rich meals on period days. Private, optional, and open to anyone who wants it."],
                ["🩺", "CLINICAL", "Safety first", "Diabetes & BP support that routes medical decisions to your clinician."],
                ["📄", "PRESCRIPTION", "Keep your clinician's notes", "Snap a page and keep the written instructions handy. Noor never changes medication."],
                ["🕌", "TIMES", "Sehri, Iftar & reminders", "City-based timings, a live countdown and water reminders between Iftar and Sehri."],
                ["📊", "WEEKLY", "Summary & clinician report", "A kind weekly recap and a one-page report you can share with your doctor."],
                ["🎉", "EID", "Eid-ready", "A gentle plan for Eid days so the celebration doesn't undo your rhythm."],
                ["🕰️", "HISTORY", "Look back, never rewrite", "Browse any past day read-only: meals, check-ins, hydration. Past days stay locked so your record stays honest."],
                ["📥", "TAKE IT OFFLINE", "Your plan as a PDF", "Export the whole 30-day plan to keep on your phone or print, so you can follow it without the website."],
              ] as const).map(([em, tag, title, body], i, all) => (
                <article key={tag} className="stack-card" style={{ "--i": i, "--n": all.length } as React.CSSProperties}>
                  <span className="stack-num">{String(i + 1).padStart(2, "0")}<small>/{all.length}</small></span>
                  <span className="feat-em">{em}</span>
                  <div>
                    <span className="micro-label" style={{ display: "block", marginBottom: 4 }}>{t(tag)}</span>
                    <h3>{t(title)}</h3>
                    <p className="muted">{t(body)}</p>
                  </div>
                </article>
              ))}
            </div>

            <ScrollFlow>
              <h2 className="land-h">{t("How Noor Pulse works")}</h2>
              <ol className="land-steps">
                {([
                  ["Mindful Onboarding", "Set your goal, activity, allergies, and any health checkpoints in under 2 minutes."],
                  ["30-Day Sehri & Iftar", "Receive balanced Pakistani meal options with clear kcal & protein estimates."],
                  ["Natural Meal Logging", "Type, speak or photograph what you ate; review and confirm portions."],
                  ["Evening Check-in", "Rate energy, appetite, sleep, and hydration in 20 seconds."],
                  ["Transparent Adaptation", "Tomorrow's portions gently adjust with a clear “Why am I seeing this?” note."],
                  ["Shop & take it with you", "Get your grocery list and budget, then export the plan as a PDF whenever you like."],
                ] as const).map(([h, d], i) => (
                  <li key={h}>
                    <span className="land-n">{i + 1}</span>
                    <div><b>{t(h)}</b><p className="muted">{t(d)}</p></div>
                  </li>
                ))}
              </ol>
            </ScrollFlow>

            <ScrollFlow>
              <section className="ai-panel" aria-labelledby="ai-h">
                <span className="micro-label">{t("TRANSPARENT BY DESIGN")}</span>
                <h2 id="ai-h" className="land-h" style={{ marginTop: 4 }}>{t("How Noor Pulse uses AI")}</h2>
                <p className="muted" style={{ marginTop: 0 }}>{t("AI is used sparingly and never decides anything about your health. Here is exactly what happens to a request.")}</p>
                <ol className="ai-flow">
                  {([
                    ["🗣️", "You ask", "Type, speak or snap a photo."],
                    ["🧭", "Rules answer first", "Simple requests are handled by our own rules and a 30-minute memory, with no AI call at all."],
                    ["✨", "AI only reads & rewords", "When needed, only that one sentence goes out, never your name or email."],
                    ["🛡️", "Checked before you see it", "Foods must exist in our verified list, quantities are capped, unsafe or off-topic text is dropped."],
                    ["✅", "You confirm", "Nothing changes your plan until you review and apply it."],
                  ] as const).map(([em, h, d], i) => (
                    <li key={h} style={{ ["--i" as string]: i } as React.CSSProperties}>
                      <span className="ai-em">{em}</span>
                      <div><b>{t(h)}</b><p className="muted">{t(d)}</p></div>
                    </li>
                  ))}
                </ol>
                <div className="ai-chips">
                  {aiStat && <span className="pill amber">{t("{n}% of requests handled without AI", { n: aiStat })}</span>}
                  <span className="pill">{t("Prompt-injection guarded")}</span>
                  <span className="pill">{t("No medical claims")}</span>
                  <span className="pill">{t("Verified food catalogue")}</span>
                </div>
              </section>
            </ScrollFlow>

            <ScrollFlow>
              <div className="land-trust">
                <div><span className="micro-label">{t("RULES DECIDE")}</span><p>{t("Portions, safety limits and plan changes come from transparent rules you can inspect.")}</p></div>
                <div><span className="micro-label">{t("AI EXPLAINS")}</span><p>{t("The AI only understands your words, voice and photos, and rewords advice. It never prescribes.")}</p></div>
                <div><span className="micro-label">{t("YOU STAY IN CONTROL")}</span><p>{t("Every AI suggestion is shown for review before it touches your plan.")}</p></div>
                <div><span className="micro-label">{t("PRIVATE & GUARDED")}</span><p>{t("Only the sentence you type goes to the AI, never your name or email. Instructions hidden in a photo or message can't change the rules.")}</p></div>
              </div>
            </ScrollFlow>

            <ScrollFlow>
              <div className="warn">{t(DISCLAIMER)}</div>
            </ScrollFlow>
          </div>
        )}

        {view === "auth" && (
          <AuthScreen
            theme={s.theme}
            onToggleTheme={() => update({ theme: s.theme === "dark" ? "light" : "dark" })}
            initialMode={authMode}
            initialError={authError}
            onGuest={startGuest}
            onDemo={startDemo}
            onSuccess={(u) => {
              markGuest(false);
              setUser(u);
              navigate("home"); // sync effect routes brand-new accounts to the survey
            }}
            onBack={() => navigate(hasPlan ? "home" : "welcome")}
          />
        )}

        {hasPlan && view !== "onboard" && view !== "welcome" && view !== "auth" && (
          <div ref={slotRef} className="topbar-slot" data-compact="false">
            {/* Two full-width bars cross-fade with opacity/transform only (compositor), so fast scrolling can't trigger layout. */}
            {([false, true] as const).map((compact) => (
              <div key={String(compact)} ref={compact ? undefined : topbarRef} className={`topbar topbar-app ${compact ? "bar-compact" : "bar-wide"}`}>
                <div className="brand">
                  <span className="logo"><Logo /></span>
                  <span className="brand-name">{t("Noor Pulse")}</span>
                </div>

                <nav className="top-nav" aria-label={t("Primary")}>
                  {NAV.map((k) => (
                    <button key={k} type="button" title={compact ? t(k) : undefined} className={view === k ? "on" : ""} onClick={() => navigate(k)}>
                      {ICONS[k]}
                      {!compact && <span className="top-nav-label">{t(k)}</span>}
                    </button>
                  ))}
                </nav>

                <div className="row topbar-right" style={{ gap: 8 }}>
                  {user ? (
                    <UserMenu name={user.name.split(" ")[0]} google={user.google} onSignOut={logout} onDelete={deleteAccountFromMenu} />
                  ) : guest ? (
                    <UserMenu name={t("Guest")} guest onSignOut={exitGuest} onCreate={() => openAuth("signup")} onDelete={async () => null} />
                  ) : (
                    <button type="button" className="ghost small" onClick={() => openAuth("login")}>{t("Sign in")}</button>
                  )}
                  <ThemeToggle theme={s.theme} onToggle={() => update({ theme: s.theme === "dark" ? "light" : "dark" })} />
                  <LocaleToggle locale={s.locale} onChange={switchLocale} />
                  <span className="pill amber" style={{ margin: 0 }}>{t("Day {n} / 30", { n: s.day })}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {view === "onboard" && <Onboarding ctx={ctx} />}
        {view === "home" && <Dashboard ctx={ctx} />}
        {view === "ask" && <AskNoor ctx={ctx} />}
        {view === "log" && <MealLogger ctx={ctx} />}
        {view === "grocery" && <GroceryList ctx={ctx} page />}
        {view === "checkin" && <CheckInScreen ctx={ctx} />}
        {view === "health" && <HealthScreen ctx={ctx} />}
        {view === "progress" && <ProgressScreen ctx={ctx} />}

        {view === "settings" && (
          <Settings
            ctx={ctx} user={user} syncing={syncing} openAuth={openAuth}
            onUser={(u) => setUser(u)}
            onLogout={logout}
            onWipe={async () => { reset(); try { sessionStorage.removeItem("noor-screen"); } catch {} if (user) await fetch("/api/state", { method: "DELETE" }).catch(() => {}); setScreen("welcome"); }}
            onDeleted={() => { setUser(null); setSynced(null); reset(); try { sessionStorage.removeItem("noor-screen"); } catch {} setScreen("welcome"); }}
          />
        )}
      </main>
      {hasPlan && view !== "onboard" && view !== "welcome" && view !== "auth" && (
        <nav className="bottom-nav" aria-label={t("Primary")}>
          {NAV.map((k) => (
            <button key={k} type="button" className={view === k ? "on" : ""} onClick={() => navigate(k)} aria-label={t(k)}>
              {ICONS[k]}
              <span>{t(k)}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
    </LocaleContext.Provider>
  );
}
