"use client";
import { useEffect, useState } from "react";
import { canShareFile } from "@/lib/pdfdoc";
import { useT } from "./LocaleContext";

/** Makes a PDF on the device (works on iPhone Safari, Android and desktop: no print dialog), then offers Open/save and Share. */
export default function PdfDownload({ label, filename, build }: { label: string; filename: string; build: () => Promise<Blob> }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pdf, setPdf] = useState<{ url: string; file: File } | null>(null);
  useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf.url); }, [pdf]);
  async function go() {
    setBusy(true); setErr(""); setPdf(null);
    try { const blob = await build(); setPdf({ url: URL.createObjectURL(blob), file: new File([blob], filename, { type: "application/pdf" }) }); }
    catch { setErr(t("Couldn't create the PDF on this device. Please try again.")); }
    setBusy(false);
  }
  async function share() { if (pdf) { try { await (navigator as any).share({ files: [pdf.file], title: "Noor Pulse" }); } catch {} } }
  return (
    <>
      <button className="gold" disabled={busy} onClick={go}>{busy ? t("Preparing…") : label}</button>
      {err && <p className="urgent" role="status" style={{ marginTop: 10 }}>{err}</p>}
      {pdf && (
        <div className="why" style={{ marginTop: 12 }}>
          <b>{t("Your PDF is ready.")}</b>
          <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <a className="ghost-link" href={pdf.url} target="_blank" rel="noopener noreferrer" download={filename}>{t("Open / save PDF")}</a>
            {canShareFile(pdf.file) && <button type="button" className="ghost" onClick={share}>{t("Share / save to Files")}</button>}
          </div>
          <p className="muted" style={{ margin: "8px 0 0", fontSize: "0.85rem" }}>{t("On iPhone: tap “Open / save PDF”, then the share icon, then “Save to Files”.")}</p>
        </div>
      )}
    </>
  );
}
