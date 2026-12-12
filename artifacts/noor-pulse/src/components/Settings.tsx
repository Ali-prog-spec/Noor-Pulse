"use client";
import { useEffect, useState } from "react";
import { DISCLAIMER } from "@/lib/safety";
import type { Ctx } from "./store";
import type { AuthUser } from "./AuthScreen";
import { useT } from "./LocaleContext";
import { ScrollFlow } from "./Motion";
import { PeriodToggle } from "./PeriodCard";
import { periodEnabled } from "@/lib/period";
import PlanExport from "./PlanExport";

export default function Settings({ ctx, user, onUser, onLogout, onDeleted, onWipe, openAuth, syncing }: {
  ctx: Ctx; user: AuthUser | null; onUser: (u: AuthUser) => void; onLogout: () => void; onDeleted: () => void; onWipe: () => void;
  openAuth: (m: "login" | "signup") => void; syncing: "idle" | "saving" | "saved" | "error";
}) {
  const { s, update, go } = ctx;
  const t = useT();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [cur, setCur] = useState(""), [nw, setNw] = useState("");
  const [delPw, setDelPw] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [msg, setMsg] = useState<{ k: string; ok: boolean; t: string } | null>(null);
  const flash = (k: string, ok: boolean, text: string) => setMsg({ k, ok, t: text });
  const post = async (url: string, method: string, body: unknown) => {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: r.ok, j: await r.json().catch(() => ({})) };
  };
  const note = (k: string) => msg?.k === k && <p className={msg.ok ? "muted" : "err"}>{msg.ok ? "✓ " : ""}{t(msg.t)}</p>;

  async function saveAccount() {
    const { ok, j } = await post("/api/account", "PATCH", { name, email });
    if (ok) { onUser(j.user); flash("acct", true, "Account updated."); } else flash("acct", false, j.error ?? "Could not update.");
  }
  async function changePw() {
    const { ok, j } = await post("/api/account/password", "POST", { current: cur, next: nw });
    if (ok) { setCur(""); setNw(""); flash("pw", true, "Password changed."); } else flash("pw", false, j.error ?? "Could not change password.");
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), account: user ? { name: user.name, email: user.email } : null, data: s }, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "noor-pulse-data.json"; a.click(); URL.revokeObjectURL(a.href);
  }
  async function wipe() {
    if (!confirm(t("Delete your plan, meal logs, check-ins and readings? Your account stays."))) return;
    onWipe();
  }
  async function deleteAccount() {
    const { ok, j } = await post("/api/account", "DELETE", user?.google ? { confirmEmail: delPw } : { password: delPw });
    if (ok) onDeleted(); else flash("del", false, j.error ?? "Could not delete account.");
  }

  return (
    <div className="fade">
      <ScrollFlow>
        <div className="card hero"><div className="stars" /><h2 style={{ position: "relative" }}>⚙️ {t("Settings")}</h2><p className="muted" style={{ position: "relative", margin: 0 }}>{t("Account, appearance, your data and privacy.")}</p></div>

        <PlanExport ctx={ctx} />

        <div className="card"><h3>👤 {t("Account")}</h3>
          {user ? <>
            <p className="muted">{t("Signed in as")} <b>{user.email}</b> · {syncing === "saving" ? t("saving…") : syncing === "error" ? t("⚠ couldn't sync") : t("☁️ your data is saved to your account")}</p>
            <label>{t("Name")}</label><input value={name} onChange={(e) => setName(e.target.value)} />
            <label>{t("Email")}</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="row" style={{ marginTop: 12 }}><button className="small" onClick={saveAccount}>{t("Save changes")}</button><button className="ghost small" onClick={onLogout}>{t("Sign out")}</button></div>
            {note("acct")}
            {user.google ? <p className="muted" style={{ marginTop: 16 }}>{t("You signed in with Google, so there is no password to manage.")}</p> : <>
            <h3 style={{ marginTop: 20 }}>{t("Change password")}</h3>
            <div className="grid"><div><label>{t("Current password")}</label><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></div>
              <div><label>{t("New password (8+ characters)")}</label><input type="password" value={nw} onChange={(e) => setNw(e.target.value)} autoComplete="new-password" /></div></div>
            <button className="small" style={{ marginTop: 12 }} disabled={!cur || nw.length < 8} onClick={changePw}>{t("Update password")}</button>
            {note("pw")}
            </>}
          </> : <>
            <p className="muted">{t("You're using Noor Pulse without an account. Your data lives only in this browser. Sign in to save it securely and use it on any device.")}</p>
            <div className="row"><button className="small" onClick={() => openAuth("signup")}>{t("Create account")}</button><button className="ghost small" onClick={() => openAuth("login")}>{t("Sign in")}</button></div>
          </>}
        </div>
      </ScrollFlow>

      <ScrollFlow>
        <div className="card"><h3>🎨 {t("Appearance & language")}</h3>
          <div className="grid">
            <div><label>{t("Theme")}</label><select value={s.theme} onChange={(e) => update({ theme: e.target.value as "light" | "dark" })}><option value="light">{t("Light")}</option><option value="dark">{t("Dark")}</option></select></div>
            <div><label>{t("Language")}</label><select value={s.locale} onChange={(e) => update({ locale: e.target.value as "en" | "ur" })}><option value="en">English</option><option value="ur">اردو</option></select></div>
            <div><label>{t("Text size")}</label><select value={s.textSize ?? "normal"} onChange={(e) => update({ textSize: e.target.value as "normal" | "large" | "xlarge" })}><option value="normal">{t("Normal")}</option><option value="large">{t("Large")}</option><option value="xlarge">{t("Extra large")}</option></select></div>
          </div>
        </div>
      </ScrollFlow>

      <ScrollFlow>
        <div className="card"><h3>🗓️ {t("Plan")}</h3>
          <p className="muted">{t("Changed your weight, goal or allergies? Re-run the survey to rebuild your 30-day plan.")}</p>
          <div className="row"><button className="small" onClick={() => go("onboard")}>{t("Edit profile & regenerate plan")}</button>
          </div>
          <label style={{ marginTop: 12 }}>{t("Ramadan Day 1 (first fast)")}</label>
          <input type="date" value={s.startDate ?? ""} onChange={(e) => e.target.value && update({ startDate: e.target.value })} style={{ maxWidth: 220 }} />
          <p className="muted" style={{ margin: "6px 0 0" }}>{t("The app moves to the next day by itself at midnight. Set this to the first day of Ramadan in your country. Past days are locked.")}</p>
        </div>
      </ScrollFlow>

      {s.profile?.sex === "other" && (
        <ScrollFlow>
          <div className="card">
            <label className="chk" style={{ margin: 0 }}>
              <input type="checkbox" checked={!!s.profile.trackPeriod} onChange={(e) => update({ profile: { ...s.profile!, trackPeriod: e.target.checked } })} />
              🌸 {t("Turn on period tracking")}
            </label>
            <p className="muted" style={{ margin: "6px 0 0" }}>{t("Adds a one-tap “I have my period today” bar and period-day meal ideas. Private, and you can turn it off any time.")}</p>
          </div>
        </ScrollFlow>
      )}

      {periodEnabled(s.profile) && (
        <ScrollFlow>
          <PeriodToggle ctx={ctx} />
        </ScrollFlow>
      )}

      <AiUsage />

      <ScrollFlow>
        <div className="card"><h3>🔒 {t("Your data")}</h3>
          <p className="muted">{user ? t("Saved in this app's database under your account.") : t("Stored only in this browser.")} {t("Only meal text, allergies and coarse signals are sent to the AI; passwords are hashed.")}</p>
          <div className="row"><button className="ghost small" onClick={exportData}>{t("⬇ Export my data (JSON)")}</button><button className="ghost small" onClick={wipe}>{t("Clear plan & logs")}</button></div>
        </div>
      </ScrollFlow>

      {user && (
        <ScrollFlow>
          <div className="card" style={{ borderColor: "#f0b8b4" }}><h3 style={{ color: "var(--red)" }}>{t("Danger zone")}</h3>
            <p className="muted">{t("Deleting your account permanently removes your login and all saved data from the database. This can't be undone.")}</p>
            {!confirmDel ? <button className="small" style={{ background: "var(--red)", boxShadow: "none" }} onClick={() => setConfirmDel(true)}>{t("Delete my account…")}</button> : <>
              <label>{user.google ? t("Type your email to confirm") : t("Enter your password to confirm")}</label><input type={user.google ? "text" : "password"} value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" />
              <div className="row" style={{ marginTop: 12 }}><button className="small" style={{ background: "var(--red)", boxShadow: "none" }} disabled={!delPw} onClick={deleteAccount}>{t("Permanently delete")}</button><button className="ghost small" onClick={() => { setConfirmDel(false); setDelPw(""); }}>{t("Cancel")}</button></div>
            </>}
            {note("del")}
          </div>
        </ScrollFlow>
      )}

      <ScrollFlow>
        <div className="warn">{t(DISCLAIMER)}</div>
      </ScrollFlow>
    </div>
  );
}

/** How many requests the server answered without spending AI tokens (rules / memory) versus with the AI. */
function AiUsage() {
  const t = useT();
  const [u, setU] = useState<{ aiCalls: number; cached: number; local: number; totalTokens: number } | null>(null);
  useEffect(() => { fetch("/api/usage").then((r) => (r.ok ? r.json() : null)).then(setU).catch(() => {}); }, []);
  if (!u) return null;
  const free = u.local + u.cached, all = free + u.aiCalls;
  return (
    <ScrollFlow>
      <div className="card">
        <h3>⚡ {t("AI usage")}</h3>
        <p className="muted" style={{ marginTop: 0 }}>{t("Noor Pulse answers what it can with its own rules and memory, and only uses the AI (and its tokens) when it really needs to. Totals since the server started.")}</p>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <span className="pill">{t("Answered by rules: {n}", { n: u.local })}</span>
          <span className="pill">{t("From memory: {n}", { n: u.cached })}</span>
          <span className="pill amber">{t("AI calls: {n}", { n: u.aiCalls })}</span>
          <span className="pill amber">{t("Tokens used: {n}", { n: u.totalTokens.toLocaleString("en-US") })}</span>
          {all > 0 && <span className="pill">{t("{n}% handled without AI", { n: Math.round((free / all) * 100) })}</span>}
        </div>
      </div>
    </ScrollFlow>
  );
}
