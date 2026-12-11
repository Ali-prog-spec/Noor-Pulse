"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useT } from "./LocaleContext";

export type VoiceLang = "en-IN" | "ur-PK";

/** Browser speech recognition (free, no AI tokens). `onText` receives the live transcript; `onDone` the final one. */
export function useVoice(lang: VoiceLang, onText: (txt: string) => void, onDone?: (txt: string) => void) {
  const t = useT();
  const SR: any = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<any>(null);
  const cb = useRef({ onText, onDone });
  cb.current = { onText, onDone };
  useEffect(() => () => { try { rec.current?.abort(); } catch {} }, []);
  function toggle() {
    if (!SR) { setError(t("Voice input isn't supported in this browser. Try Chrome or Edge, or type it.")); return; }
    if (listening) { rec.current?.stop(); return; }
    setError("");
    const r = new SR();
    r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let heard = "";
    r.onresult = (e: any) => { let txt = ""; for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript; heard = txt; cb.current.onText(txt); };
    r.onerror = (e: any) => {
      setListening(false);
      setError(e.error === "not-allowed" || e.error === "service-not-allowed" ? t("Microphone permission was blocked. Allow it in your browser, or type it.") : e.error === "no-speech" ? t("I didn't hear anything. Tap the mic and try again.") : t("Voice input failed. You can type instead."));
    };
    r.onend = () => { setListening(false); if (heard.trim()) cb.current.onDone?.(heard.trim()); };
    rec.current = r;
    setListening(true);
    try { r.start(); } catch { setListening(false); }
  }
  return { supported: !!SR, listening, error, toggle };
}

/** A card with its own big mic: say it, it shows what was heard, then hands the sentence to `onSubmit` automatically. */
export function VoiceSection({ icon, title, hint, example, busy, msg, onSubmit }: { icon: string; title: string; hint: string; example: string; busy?: boolean; msg?: string; onSubmit: (text: string) => void }) {
  const t = useT(), locale = useLocale();
  const [lang, setLang] = useState<VoiceLang>(locale === "ur" ? "ur-PK" : "en-IN");
  const [heard, setHeard] = useState("");
  const v = useVoice(lang, setHeard, (x) => { setHeard(x); onSubmit(x); });
  return (
    <div className="voice-card voice-section">
      <div className="row between" style={{ alignItems: "flex-start", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: "0 0 2px" }}>{icon} {title}</h3>
          <p className="muted" style={{ margin: 0 }}>{hint}</p>
        </div>
        <select aria-label={t("Voice language")} value={lang} onChange={(e) => setLang(e.target.value as VoiceLang)} disabled={v.listening} style={{ width: "auto", padding: "8px 10px" }}>
          <option value="en-IN">English</option>
          <option value="ur-PK">اردو</option>
        </select>
      </div>
      <div className="voice-example">“{example}”</div>
      <div className="voice-stage">
        <button type="button" className={`voice-big ${v.listening ? "listening" : ""}`} disabled={busy} onClick={v.toggle} aria-label={v.listening ? t("Listening… tap to stop") : t("Speak")}>{v.listening ? "⏹" : "🎤"}</button>
        <div className="voice-status">
          {v.listening ? <><span className="voice-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span><b>{t("Listening… tap to stop")}</b></> : busy ? <b>{t("Reading…")}</b> : <b>{t("Tap the mic and speak")}</b>}
          <span className="muted">{t("We add it for you as soon as you stop talking.")}</span>
        </div>
      </div>
      {v.error && <p className="voice-err" role="status">{v.error}</p>}
      {heard && !v.listening && <p className="voice-heard-line">🗣️ <b>{t("We heard")}:</b> “{heard}”</p>}
      {msg && <p className="muted" role="status" style={{ margin: "6px 0 0" }}>{msg}</p>}
    </div>
  );
}
