/**
 * Makes a real PDF file in the browser, with no library and no print dialog, so it works on iPhone Safari, Android and desktop alike.
 * Pages are drawn on a canvas (so Urdu and every font the device has just work) and embedded as JPEG images in a minimal PDF.
 */
export type PdfRow = { label: string; text: string; side?: string };
export type PdfBlock =
  | { k: "title" | "sub" | "foot" | "para"; text: string }
  | { k: "note"; text: string }
  | { k: "h2"; text: string; side?: string }
  | { k: "group"; head: string; rows: PdfRow[] };

const W = 1240, H = 1754, M = 90, FOOT = 120; // A4 at ~150 dpi
const FONT = `"Plus Jakarta Sans", "Noto Nastaliq Urdu", "Segoe UI", system-ui, -apple-system, sans-serif`;
const INK = "#1d1530", MUTED = "#6b6280", ACCENT = "#c96a00";

export async function makePdf(blocks: PdfBlock[], opts: { rtl?: boolean; footer: string }): Promise<Blob> {
  try { await (document as any).fonts?.ready; } catch {}
  const rtl = !!opts.rtl;
  const pages: HTMLCanvasElement[] = [];
  let cv!: HTMLCanvasElement, ctx!: CanvasRenderingContext2D, y = 0;
  const newPage = () => {
    cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    ctx = cv.getContext("2d")!; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    ctx.direction = rtl ? "rtl" : "ltr"; ctx.textBaseline = "alphabetic";
    pages.push(cv); y = M;
  };
  const font = (px: number, bold = false) => { ctx.font = `${bold ? "700" : "500"} ${px}px ${FONT}`; };
  // x position of a column that starts `off` px from the reading start edge, and its alignment
  const colX = (off: number) => (rtl ? W - M - off : M + off);
  const align = () => { ctx.textAlign = rtl ? "right" : "left"; };
  const wrap = (text: string, maxW: number): string[] => {
    const out: string[] = []; let line = "";
    for (const word of String(text).split(/\s+/)) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word; } else line = test;
    }
    if (line) out.push(line);
    return out.length ? out : [""];
  };
  const room = (h: number) => { if (y + h > H - FOOT) newPage(); };
  newPage();

  for (const b of blocks) {
    if (b.k === "title") { font(54, true); const ls = wrap(b.text, W - 2 * M); room(ls.length * 66 + 10); ctx.fillStyle = INK; align(); for (const l of ls) { y += 60; ctx.fillText(l, colX(0), y); y += 6; } y += 6; }
    else if (b.k === "sub") { font(27); const ls = wrap(b.text, W - 2 * M); room(ls.length * 38 + 20); ctx.fillStyle = MUTED; align(); for (const l of ls) { y += 38; ctx.fillText(l, colX(0), y); } y += 20; }
    else if (b.k === "para") { font(27); const ls = wrap(b.text, W - 2 * M); room(ls.length * 38 + 14); ctx.fillStyle = INK; align(); for (const l of ls) { y += 38; ctx.fillText(l, colX(0), y); } y += 14; }
    else if (b.k === "note") {
      font(28); const ls = wrap(b.text, W - 2 * M - 48); const h = ls.length * 40 + 36; room(h + 24);
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); (ctx as any).roundRect(M, y, W - 2 * M, h, 14); ctx.fill();
      ctx.fillStyle = ACCENT; ctx.fillRect(rtl ? W - M - 10 : M, y, 10, h);
      ctx.fillStyle = "#2b1a00"; align(); let ty = y + 18; for (const l of ls) { ty += 40; ctx.fillText(l, colX(30), ty - 8); } y += h + 26;
    }
    else if (b.k === "h2") {
      room(110); y += 26; font(38, true); ctx.fillStyle = ACCENT; align(); y += 40; ctx.fillText(b.text, colX(0), y);
      if (b.side) { font(26); ctx.fillStyle = MUTED; ctx.textAlign = rtl ? "left" : "right"; ctx.fillText(b.side, rtl ? M : W - M, y); align(); }
      y += 14; ctx.fillStyle = "#f0d9b5"; ctx.fillRect(M, y, W - 2 * M, 3); y += 16;
    }
    else if (b.k === "group") {
      const LAB = 190, SIDE = 170, TXT = W - 2 * M - LAB - SIDE - 30;
      font(26); const rows = b.rows.map((r) => ({ r, ls: wrap(r.text, TXT) }));
      const h = 46 + rows.reduce((a, x) => a + Math.max(1, x.ls.length) * 36 + 10, 0);
      room(h + 8);
      font(30, true); ctx.fillStyle = INK; align(); y += 40; ctx.fillText(b.head, colX(0), y); y += 8;
      for (const { r, ls } of rows) {
        const top = y;
        font(25, true); ctx.fillStyle = ACCENT; align(); ctx.fillText(r.label, colX(0), top + 30);
        font(26); ctx.fillStyle = INK; ls.forEach((l, i) => ctx.fillText(l, colX(LAB), top + 30 + i * 36));
        if (r.side) { font(24); ctx.fillStyle = MUTED; ctx.textAlign = rtl ? "left" : "right"; ctx.fillText(r.side, rtl ? M : W - M, top + 30); align(); }
        y = top + Math.max(1, ls.length) * 36 + 10;
      }
      y += 8; ctx.fillStyle = "#eee7f3"; ctx.fillRect(M, y, W - 2 * M, 2); y += 10;
    }
    else if (b.k === "foot") { font(23); const ls = wrap(b.text, W - 2 * M); room(ls.length * 33 + 24); y += 24; ctx.fillStyle = MUTED; align(); for (const l of ls) { y += 33; ctx.fillText(l, colX(0), y); } }
  }
  // footer with page numbers
  pages.forEach((p, i) => { const c = p.getContext("2d")!; c.font = `500 22px ${FONT}`; c.fillStyle = MUTED; c.direction = "ltr"; c.textAlign = "center"; c.fillText(`${opts.footer} · ${i + 1}/${pages.length}`, W / 2, H - 50); });

  const jpegs = await Promise.all(pages.map((p) => new Promise<Uint8Array>((res, rej) => p.toBlob((b) => (b ? b.arrayBuffer().then((a) => res(new Uint8Array(a))) : rej(new Error("jpeg"))), "image/jpeg", 0.88))));
  return pdfFromJpegs(jpegs);
}

function pdfFromJpegs(jpegs: Uint8Array[]): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = []; let len = 0; const offs: number[] = [];
  const push = (d: Uint8Array | string) => { const u = typeof d === "string" ? enc.encode(d) : d; chunks.push(u); len += u.length; };
  const n = jpegs.length;
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const obj = (id: number, body: string | (() => void)) => { offs[id] = len; push(`${id} 0 obj\n`); typeof body === "string" ? push(body) : body(); push("\nendobj\n"); };
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  jpegs.forEach((j, i) => {
    const pg = 3 + i * 3, ct = pg + 1, im = pg + 2;
    obj(pg, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`);
    const content = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
    obj(ct, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    obj(im, () => { push(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`); push(j); push("\nendstream"); });
  });
  const total = 3 + n * 3, xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, "0") + " 00000 n \n");
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

/** Hand a finished file to the phone: the share sheet where it exists (iPhone: Save to Files, Print, WhatsApp), else a normal download link. */
export const canShareFile = (f: File) => typeof navigator !== "undefined" && !!(navigator as any).canShare && (navigator as any).canShare({ files: [f] });
