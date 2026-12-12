"use client";
import { useState } from "react";
import type { WeekStats } from "@/lib/weekly";
import { useT } from "./LocaleContext";

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 3) {
  const words = text.split(/\s+/); let line = ""; let n = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) { /* last line below */ } } else line = test;
  }
  if (line) ctx.fillText(n >= maxLines ? line.slice(0, 40) + "…" : line, x, y);
  return y + lh;
}

/** One-tap image of the week's check-in summary for WhatsApp. Drawn in the browser; no name, email or other personal details are on it, and nothing is uploaded. */
export default function ShareCard({ st, day }: { st: WeekStats; day: number }) {
  const t = useT();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function make() {
    setBusy(true); setMsg("");
    try {
      const W = 1080, H = 1350;
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d")!;
      const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#241a2f"); bg.addColorStop(1, "#110c17");
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const glow = g.createRadialGradient(W * 0.8, 180, 20, W * 0.8, 180, 520); glow.addColorStop(0, "rgba(245,130,13,0.45)"); glow.addColorStop(1, "rgba(245,130,13,0)");
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 46; i++) { const x = (i * 197) % W, y = (i * 311) % (H - 200); g.fillStyle = `rgba(255,230,180,${0.25 + ((i * 7) % 5) * 0.12})`; g.beginPath(); g.arc(x, y, 1.5 + (i % 3), 0, 7); g.fill(); }
      // crescent + brand
      g.fillStyle = "#ffb84d"; g.beginPath(); g.arc(120, 140, 46, 0, 7); g.fill(); g.fillStyle = "#241a2f"; g.beginPath(); g.arc(142, 128, 42, 0, 7); g.fill();
      g.fillStyle = "#fffaf2"; g.font = "800 54px system-ui, sans-serif"; g.fillText("Noor Pulse", 190, 158);
      g.fillStyle = "#ffbe5c"; g.font = "700 30px system-ui, sans-serif"; g.fillText(`MY RAMADAN WEEK ${st.week}`, 80, 290);
      g.fillStyle = "#fffaf2"; g.font = "800 92px Georgia, serif"; g.fillText(`Days ${st.from}–${st.to}`, 80, 390);
      g.fillStyle = "rgba(255,240,220,0.7)"; g.font = "500 30px system-ui, sans-serif"; g.fillText(`Day ${day} of 30`, 80, 440);
      const tiles: [string, string][] = [
        ["Energy", st.energy !== null ? `${st.energy}/5` : "–"], ["Sleep", st.sleep !== null ? `${st.sleep} h` : "–"],
        ["Water", st.glasses !== null ? `${st.glasses}/4` : "–"], ["Meals logged", `${st.mealDays} days`],
      ];
      tiles.forEach(([l, v], i) => {
        const x = 80 + (i % 2) * 460, y = 500 + Math.floor(i / 2) * 230;
        g.fillStyle = "rgba(255,255,255,0.08)"; g.strokeStyle = "rgba(255,224,178,0.25)"; g.lineWidth = 2;
        g.beginPath(); g.roundRect(x, y, 440, 200, 30); g.fill(); g.stroke();
        g.fillStyle = "rgba(255,240,220,0.7)"; g.font = "600 30px system-ui, sans-serif"; g.fillText(l, x + 36, y + 70);
        g.fillStyle = "#ffb84d"; g.font = "800 76px Georgia, serif"; g.fillText(v, x + 36, y + 156);
      });
      const good = st.insights.find((i) => i.tone === "good") ?? st.insights[0];
      if (good) { g.fillStyle = "#fffaf2"; g.font = "500 36px system-ui, sans-serif"; wrap(g, `${good.tone === "good" ? "✅ " : ""}${t(good.tpl, good.vars)}`, 80, 1010, 920, 52, 3); }
      g.fillStyle = "rgba(255,240,220,0.55)"; g.font = "500 26px system-ui, sans-serif";
      g.fillText("Self-reported trends and app estimates · not medical advice", 80, 1250);
      g.fillStyle = "#ffbe5c"; g.font = "700 30px system-ui, sans-serif"; g.fillText("noor-pulse.vercel.app", 80, 1298);

      const blob: Blob | null = await new Promise((res) => c.toBlob(res, "image/png"));
      if (!blob) throw new Error("no image");
      const file = new File([blob], `noor-pulse-week-${st.week}.png`, { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        try { await nav.share({ files: [file], text: t("My Ramadan week with Noor Pulse") }); setMsg(t("Shared ✓")); setBusy(false); return; } catch (e) { if ((e as Error).name === "AbortError") { setBusy(false); return; } }
      }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setMsg(t("Image saved. Open WhatsApp and attach it from your gallery."));
    } catch { setMsg(t("Couldn't make the image. Please try again.")); }
    setBusy(false);
  }

  return (
    <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button className="small" disabled={busy} onClick={make}>{busy ? t("Making image…") : t("📲 Share my week (image)")}</button>
      <a className="ghost-link" href={`https://wa.me/?text=${encodeURIComponent("🌙 " + t("My Ramadan week with Noor Pulse") + " · https://noor-pulse.vercel.app")}`} target="_blank" rel="noopener noreferrer">{t("Open WhatsApp")}</a>
      {msg && <span className="muted" style={{ fontSize: ".85rem" }}>{msg}</span>}
    </div>
  );
}
