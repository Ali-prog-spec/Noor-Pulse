"use client";
import { useState } from "react";
import { Card3D, ScrollFlow } from "./Motion";
import { Logo, ThemeToggle } from "./ui";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export default function AuthScreen({
  theme,
  onToggleTheme,
  initialMode = "login",
  onSuccess,
  onBack,
}: {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  initialMode?: "login" | "signup";
  onSuccess: (user: AuthUser) => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload = mode === "signup" ? { name, email, password } : { email, password };
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(j.error ?? "Authentication failed.");
        setBusy(false);
        return;
      }
      onSuccess(j.user);
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fade" style={{ paddingTop: 14 }}>
      <div className="topbar" style={{ marginTop: 0 }}>
        <div className="brand">
          <span className="logo"><Logo /></span>
          <span>Noor Pulse</span>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button type="button" className="ghost small" onClick={onBack}>← Back</button>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 18, alignItems: "stretch" }}>
        <ScrollFlow>
          <Card3D dark intensity={7} className="hero" style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "32px 26px" }}>
            <div className="stars" />
            <div style={{ position: "relative" }}>
              <span className="micro-label" style={{ color: "rgba(255, 210, 145, 0.8)" }}>NOOR PULSE ACCOUNT</span>
              <h1 style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.7rem)", marginTop: 10, marginBottom: 12 }}>
                A calmer Ramadan,<br />
                <span style={{ color: "#ff9e1b" }}>built around you.</span>
              </h1>
              <p className="muted" style={{ fontSize: "0.95rem", maxWidth: 420 }}>
                Sign in or create your personal Noor Pulse account to save your 30-day Sehri &amp; Iftar rhythm, daily check-ins, and wellness trends.
              </p>
            </div>

            <div className="auth-highlights" style={{ position: "relative", marginTop: 28 }}>
              <div className="auth-hl">
                <span className="auth-hl-icon">🔐</span>
                <div>
                  <b>Protected sessions</b>
                  <p className="muted" style={{ margin: 0 }}>Salted scrypt password hashing &amp; signed HttpOnly cookies.</p>
                </div>
              </div>
              <div className="auth-hl">
                <span className="auth-hl-icon">🌙</span>
                <div>
                  <b>Adaptive 30-day flow</b>
                  <p className="muted" style={{ margin: 0 }}>Every portion adjustment explains why in plain words.</p>
                </div>
              </div>
              <div className="auth-hl">
                <span className="auth-hl-icon">🩺</span>
                <div>
                  <b>Safety-first design</b>
                  <p className="muted" style={{ margin: 0 }}>Clinician checkpoints built in for diabetes &amp; blood pressure.</p>
                </div>
              </div>
            </div>
          </Card3D>
        </ScrollFlow>

        <ScrollFlow delay={60}>
          <Card3D intensity={5} style={{ height: "100%", padding: "28px 26px" }}>
            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "on" : ""}
                onClick={() => { setMode("login"); setErr(""); }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={mode === "signup" ? "on" : ""}
                onClick={() => { setMode("signup"); setErr(""); }}
              >
                Create Account
              </button>
            </div>

            <div style={{ marginTop: 20 }}>
              <span className="micro-label">{mode === "login" ? "WELCOME BACK" : "GET STARTED · 30 SECONDS"}</span>
              <h2 style={{ marginTop: 4 }}>{mode === "login" ? "Sign in to Noor Pulse" : "Create your account"}</h2>
              <p className="muted">
                {mode === "login"
                  ? "Enter your email and password to continue your Ramadan journey."
                  : "Join Noor Pulse to personalize your 30-day Sehri & Iftar plan."}
              </p>
            </div>

            <form onSubmit={submit} style={{ marginTop: 14 }}>
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name">Full name</label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ayesha Khan"
                    autoComplete="name"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email">Email address</label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="auth-pass">Password</label>
                <div className="auth-pass-wrap">
                  <input
                    id="auth-pass"
                    type={showPass ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  />
                  <button
                    type="button"
                    className="auth-pass-btn"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {err && <div className="urgent" style={{ marginTop: 14, marginBottom: 0 }}>{err}</div>}

              <button
                type="submit"
                className="gold big"
                disabled={busy}
                style={{ width: "100%", marginTop: 20 }}
              >
                {busy ? "Please wait…" : mode === "login" ? "Sign in →" : "Create account →"}
              </button>
            </form>

            <div className="row between" style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <span className="muted">
                {mode === "login" ? "New to Noor Pulse?" : "Already have an account?"}
              </span>
              <button
                type="button"
                className="ghost small"
                onClick={() => { setMode(mode === "login" ? "signup" : "login"); setErr(""); }}
              >
                {mode === "login" ? "Create an account" : "Sign in instead"}
              </button>
            </div>
          </Card3D>
        </ScrollFlow>
      </div>
    </div>
  );
}
