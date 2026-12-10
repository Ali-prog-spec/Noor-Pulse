"use client";
import { useRef, useState } from "react";
import type { DocNote } from "@/lib/types";
import { useT } from "./LocaleContext";
import { ExpandTool, ScrollFlow } from "./Motion";
import type { Ctx } from "./store";

const uid = () => Math.random().toString(36).slice(2, 10);
const KIND: Record<DocNote["kind"], string> = { prescription: "💊 Prescription", lab_report: "🧪 Lab report", doctor_notes: "📋 Doctor's notes", other: "📄 Document" };

function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height)); // text needs more pixels than a meal photo
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

/** Upload a photo of a prescription / report: Groq reads it and explains it in plain words. Only the text summary is saved; the image is never stored. */
export default function DocReader({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const camRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const docs = s.docs ?? [];

  async function onFile(file?: File) {
    if (!file) return;
    setErr(""); setBusy(true);
    try {
      if (!file.type.startsWith("image/")) { setErr(t("Please choose a photo or screenshot (JPG, PNG or WebP). For a PDF, take a screenshot of each page.")); return; }
      const image = await shrink(file);
      setPreview(image);
      const r = await fetch("/api/health/doc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image, locale: s.locale }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429 && j?.error === "busy") { setErr(t("The reader is busy. Please try again in about {n} seconds.", { n: j.wait ?? 30 })); return; }
      if (!r.ok) { setErr(j.error ?? t("Couldn't read the document right now. Try a clearer, well-lit photo.")); return; }
      if (j.unreadable) { setErr(t("That doesn't look like a readable medical document. Try a clearer, well-lit, straight-on photo.")); return; }
      const note: DocNote = { id: uid(), ts: Date.now(), kind: j.kind, title: j.title || t(KIND[j.kind as DocNote["kind"]] ?? "📄 Document"), items: j.items, notes: j.notes, questions: j.questions };
      update({ docs: [note, ...docs].slice(0, 10) });
      setPreview(null);
    } catch { setErr(t("Couldn't read the document right now. Try a clearer, well-lit photo.")); }
    finally { setBusy(false); }
  }

  return (
    <ExpandTool eyebrow={t("YOUR DOCUMENTS")} title={t("Understand my prescription or report")} badge={docs.length ? <span className="pill">{docs.length}</span> : undefined} defaultOpen={docs.length > 0}>
      <p className="muted" style={{ marginTop: 0 }}>{t("Take a photo of a doctor's prescription, lab report or notes. Noor reads it and explains each medicine or test in plain words, and suggests questions for your clinician.")}</p>
      <div className="warn" style={{ margin: "8px 0 12px" }}>
        {t("Privacy: the photo is sent to Groq once to be read and is never stored. Only the text summary is saved to your account, and you can delete it any time. This explains what the document says; it is not medical advice and never changes your medication.")}
      </div>
      <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
        <button className="gold" disabled={busy} onClick={() => camRef.current?.click()}>{t("📷 Take a photo")}</button>
        <button className="ghost" disabled={busy} onClick={() => fileRef.current?.click()}>{t("Choose from device")}</button>
      </div>
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      {busy && (
        <div className="row" style={{ gap: 12, marginTop: 12 }}>
          {preview && <img src={preview} alt="" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 10 }} />}
          <span className="muted">{t("Reading your document…")}</span>
        </div>
      )}
      {err && <div className="urgent" style={{ marginTop: 12 }}>{err}</div>}

      {docs.map((d) => (
        <ScrollFlow key={d.id}>
          <div className="doc-card">
            <div className="row between" style={{ gap: 8 }}>
              <div>
                <span className="pill">{t(KIND[d.kind] ?? KIND.other)}</span>{" "}
                <b>{d.title}</b>
                <div className="muted" style={{ fontSize: "0.8rem" }}>{new Date(d.ts).toLocaleDateString(s.locale === "ur" ? "ur-PK" : "en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>
              </div>
              <button className="ghost small" aria-label={t("Delete")} onClick={() => update({ docs: docs.filter((x) => x.id !== d.id) })}>✕</button>
            </div>
            {d.items.map((it, i) => (
              <div key={i} className="doc-item">
                <b>{it.name}</b>
                {it.written && <div dir="auto">✍️ {it.written}</div>}
                {it.purpose && <div className="muted" dir="auto">{it.purpose}</div>}
              </div>
            ))}
            {d.notes.length > 0 && <ul className="muted" style={{ margin: "8px 0 0", paddingInlineStart: 18 }}>{d.notes.map((n, i) => <li key={i} dir="auto">{n}</li>)}</ul>}
            {d.questions.length > 0 && (
              <div className="doc-q">
                <b>{t("Ask your clinician about fasting")}</b>
                <ul style={{ margin: "4px 0 0", paddingInlineStart: 18 }}>{d.questions.map((q, i) => <li key={i} dir="auto">{q}</li>)}</ul>
              </div>
            )}
          </div>
        </ScrollFlow>
      ))}
      {docs.length > 0 && <p className="muted" style={{ marginBottom: 0 }}>{t("Never change, skip, delay or double medication based on this app. Confirm timing during Ramadan with your clinician.")}</p>}
    </ExpandTool>
  );
}
