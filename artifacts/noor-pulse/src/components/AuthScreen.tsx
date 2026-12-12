"use client";
import { useEffect, useState } from "react";
import { Card3D, ScrollFlow } from "./Motion";
import { Logo, ThemeToggle, BrandSky } from "./ui";
import { useT } from "./LocaleContext";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  google?: boolean;
};

export default function AuthScreen({
  theme,
  onToggleTheme,
  initialMode = "login",
  onSuccess,
  onBack,
  onGuest,
  onDemo,
  initialError = "",
}: {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  initialMode?: "login" | "signup";
  onSuccess: (user: AuthUser) => void;
  onBack: () => void;
  onGuest?: () => void;
  onDemo?: () => void;
  initialError?: string;
}) {
  const t = useT();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(initialError);
  const [google, setGoogle] = useState(false);
  const [resetMode, setResetMode] = useState<"email" | "console" | "off">("off");
  useEffect(() => { fetch("/api/auth/providers").then((r) => r.json()).then((j) => { setGoogle(!!j.google); setResetMode(j.reset ?? "off"); }).catch(() => {}); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "forgot") {
        if (!codeSent) {
          const r = await fetch("/api/auth/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          const j = await r.json();
          if (!r.ok) {
            setErr(t(j.error ?? "Could not start password reset."));
            return;
          }
          setCodeSent(true);
          return;
        }
        const r = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, code: resetCode, newPassword }),
        });
        const j = await r.json();
        if (!r.ok) {
          setErr(t(j.error ?? "Could not reset password."));
          return;
        }
        onSuccess(j.user);
        return;
      }

      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload = mode === "signup" ? { name, email, password } : { email, password };
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(t(j.error ?? "Authentication failed."));
        return;
      }
      onSuccess(j.user);
    } catch {
      setErr(t("Network error. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fade" style={{ paddingTop: 14 }}>
      <div className="topbar" style={{ marginTop: 0 }}>
        <div className="brand">
          <span className="logo"><Logo /></span>
          <span>{t("Noor Pulse")}</span>
          <BrandSky />
        </div>
        <div className="row" style={{ gap: 10 }}>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button type="button" className="ghost small" onClick={onBack}>{t("← Back")}</button>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 18, alignItems: "stretch" }}>
        <ScrollFlow>
          <Card3D dark intensity={7} className="hero" style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "32px 26px" }}>
            <div className="stars" />
            <div style={{ position: "relative" }}>
              <span className="micro-label" style={{ color: "rgba(255, 210, 145, 0.8)" }}>{t("NOOR PULSE ACCOUNT")}</span>
              <h1 style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.7rem)", marginTop: 10, marginBottom: 12 }}>
                {t("A calmer Ramadan,")}<br />
                <span style={{ color: "#ff9e1b" }}>{t("built around you.")}</span>
              </h1>
              <p className="muted" style={{ fontSize: "0.95rem", maxWidth: 420 }}>
                {t("Sign in or create your personal Noor Pulse account to save your 30-day Sehri & Iftar rhythm, daily check-ins, and wellness trends.")}
              </p>
            </div>

            <div className="auth-highlights" style={{ position: "relative", marginTop: 28 }}>
              <div className="auth-hl">
                <span className="auth-hl-icon">🔐</span>
                <div>
                  <b>{t("Protected sessions")}</b>
                  <p className="muted" style={{ margin: 0 }}>{t("Salted scrypt password hashing & signed HttpOnly cookies.")}</p>
                </div>
              </div>
              <div className="auth-hl">
                <span className="auth-hl-icon">🌙</span>
                <div>
                  <b>{t("Adaptive 30-day flow")}</b>
                  <p className="muted" style={{ margin: 0 }}>{t("Every portion adjustment explains why in plain words.")}</p>
                </div>
              </div>
              <div className="auth-hl">
                <span className="auth-hl-icon">🩺</span>
                <div>
                  <b>{t("Safety-first design")}</b>
                  <p className="muted" style={{ margin: 0 }}>{t("Clinician checkpoints built in for diabetes & blood pressure.")}</p>
                </div>
              </div>
            </div>
          </Card3D>
        </ScrollFlow>

        <ScrollFlow delay={60}>
          <Card3D intensity={5} style={{ height: "100%", padding: "28px 26px" }}>
            <div className="auth-tabs" role="tablist" aria-label={t("Authentication mode")}>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "on" : ""}
                onClick={() => { setMode("login"); setErr(""); }}
              >
                {t("Sign In")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={mode === "signup" ? "on" : ""}
                onClick={() => { setMode("signup"); setErr(""); }}
              >
                {t("Create Account")}
              </button>
            </div>

            <div style={{ marginTop: 20 }}>
              <span className="micro-label">
                {mode === "login" ? t("WELCOME BACK") : mode === "signup" ? t("GET STARTED · 30 SECONDS") : t("RESET PASSWORD")}
              </span>
              <h2 style={{ marginTop: 4 }}>
                {mode === "login" ? t("Sign in to Noor Pulse") : mode === "signup" ? t("Create your account") : t("Recover your account")}
              </h2>
              <p className="muted">
                {mode === "login"
                  ? t("Enter your email and password to continue your Ramadan journey.")
                  : mode === "signup"
                    ? t("Join Noor Pulse to personalize your 30-day Sehri & Iftar plan.")
                    : !codeSent
                      ? t("Enter your account email to get a 6-digit reset code. Signed up with Google? Use “Continue with Google” instead; Google accounts have no password to reset.")
                      : t("If an account exists for that email, we've sent a 6-digit code. Enter it and choose a new password.")}
              </p>
            </div>

            {google && mode !== "forgot" && (
              <>
                <a href="/api/auth/google" className="google-btn">
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
                  {t("Continue with Google")}
                </a>
                <div className="or-line"><span>{t("or use email")}</span></div>
              </>
            )}

            <form onSubmit={submit} style={{ marginTop: 14 }}>
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name">{t("Full name")}</label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t("e.g. Ayesha Khan")}
                    autoComplete="name"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email">{t("Email address")}</label>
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

              {mode === "forgot" ? (
                codeSent ? (
                  <>
                    {resetMode === "console" && (
                      <div className="warn" style={{ marginTop: 12 }}>{t("Development mode: the code is printed in the server terminal, not emailed.")}</div>
                    )}
                    <div>
                      <label htmlFor="reset-code">{t("6-digit reset code")}</label>
                      <input
                        id="reset-code"
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={6}
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        placeholder="123456"
                      />
                    </div>
                    <div>
                      <label htmlFor="reset-pass">{t("New password")}</label>
                      <div className="auth-pass-wrap">
                        <input
                          id="reset-pass"
                          type={showPass ? "text" : "password"}
                          required
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder={t("At least 8 characters")}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          className="auth-pass-btn"
                          onClick={() => setShowPass((v) => !v)}
                          aria-label={showPass ? t("Hide password") : t("Show password")}
                        >
                          {showPass ? t("Hide") : t("Show")}
                        </button>
                      </div>
                    </div>
                  </>
                ) : null
              ) : (
                <div>
                  <div className="row between" style={{ marginTop: 12, marginBottom: 5 }}>
                    <label htmlFor="auth-pass" style={{ margin: 0 }}>{t("Password")}</label>
                    {mode === "login" && resetMode !== "off" && (
                      <button
                        type="button"
                        onClick={() => { setMode("forgot"); setErr(""); setCodeSent(false); setResetCode(""); setNewPassword(""); }}
                        style={{ background: "none", border: 0, boxShadow: "none", padding: 0, fontSize: "0.78rem", color: "var(--amber-deep)", fontWeight: 600 }}
                      >
                        {t("Forgot password?")}
                      </button>
                    )}
                  </div>
                  <div className="auth-pass-wrap">
                    <input
                      id="auth-pass"
                      type={showPass ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === "signup" ? t("At least 8 characters") : t("Enter your password")}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    />
                    <button
                      type="button"
                      className="auth-pass-btn"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? t("Hide password") : t("Show password")}
                    >
                      {showPass ? t("Hide") : t("Show")}
                    </button>
                  </div>
                </div>
              )}

              {err && <div className="urgent" style={{ marginTop: 14, marginBottom: 0 }}>{err}</div>}

              <button
                type="submit"
                className="gold big"
                disabled={busy}
                style={{ width: "100%", marginTop: 20 }}
              >
                {busy
                  ? t("Please wait…")
                  : mode === "login"
                    ? t("Sign in →")
                    : mode === "signup"
                      ? t("Create account →")
                      : !codeSent
                        ? t("Send reset code →")
                        : t("Reset password & sign in →")}
              </button>
            </form>

            <div className="row between" style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <span className="muted">
                {mode === "forgot"
                  ? t("Remembered your password?")
                  : mode === "login"
                    ? t("New to Noor Pulse?")
                    : t("Already have an account?")}
              </span>
              <button
                type="button"
                className="ghost small"
                onClick={() => { setMode(mode === "login" ? "signup" : "login"); setErr(""); setCodeSent(false); }}
              >
                {mode === "forgot"
                  ? t("Back to Sign In")
                  : mode === "login"
                    ? t("Create an account")
                    : t("Sign in instead")}
              </button>
            </div>
            {onGuest && (
              <div className="guest-box">
                <button type="button" className="ghost" style={{ width: "100%" }} onClick={onGuest}>{t("👤 Continue as guest")}</button>
                {onDemo && <button type="button" className="ghost" style={{ width: "100%", marginTop: 8 }} onClick={onDemo}>{t("🎬 Try with demo data")}</button>}
                <p className="muted" style={{ margin: "6px 0 0", fontSize: ".78rem", textAlign: "center" }}>{t("Try everything without an account. Your data is kept on this device only and is erased when you exit guest mode. Demo data fills in nine sample days so you can see every chart.")}</p>
              </div>
            )}
          </Card3D>
        </ScrollFlow>
      </div>
    </div>
  );
}
