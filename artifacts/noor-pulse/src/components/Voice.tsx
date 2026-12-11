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

/** Small round mic that sits next to a text box and appends what you say to it. */
export function MicField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useT(), locale = useLocale();
  const base = useRef("");
  const v = useVoice(locale === "ur" ? "ur-PK" : "en-IN", (txt) => onChange((base.current ? base.current + " " : "") + txt));
  return (
    <>
      <button type="button" className={`mic-round ${v.listening ? "listening" : ""}`} aria-label={v.listening ? t("Listening… tap to stop") : t("Speak")} title={v.listening ? t("Listening… tap to stop") : t("Speak")}
        onClick={() => { base.current = value.trim(); v.toggle(); }}>{v.listening ? "⏹" : "🎤"}</button>
      {v.error && <span className="muted voice-err" role="status" style={{ flexBasis: "100%" }}>{v.error}</span>}
    </>
  );
}
