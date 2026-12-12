// Records the LIVE site as a narrated demo. Run from the perf dir (needs puppeteer-core): node record.mjs
import puppeteer from "puppeteer-core";
import fs from "fs";
const DIR = "C:/Users/KENKINIKI/Desktop/hackathon/video";
const URL = process.env.URL || "https://noor-pulse.vercel.app";
const dur = JSON.parse(fs.readFileSync(DIR + "/durations.json", "utf8"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
p.on("pageerror", (e) => console.log("PAGEERR", e.message));
await p.evaluateOnNewDocument(() => { sessionStorage.setItem("noor-intro", "1"); });
await p.goto(URL, { waitUntil: "networkidle0" });
await wait(800);

// ---------- overlay: cursor, caption bar, title cards ----------
const injectOverlay = () => p.evaluate(() => {
  if (document.getElementById("vd-root")) return;
  const st = document.createElement("style");
  st.textContent = `
  #vd-root{position:fixed;inset:0;pointer-events:none;z-index:2147483000;font-family:"Plus Jakarta Sans",system-ui,sans-serif}
  #vd-cur{position:absolute;left:0;top:0;width:28px;height:28px;transform:translate(640px,360px);transition:transform .75s cubic-bezier(.4,.1,.2,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))}
  #vd-rip{position:absolute;width:46px;height:46px;border-radius:50%;border:3px solid #ffb347;opacity:0;transform:translate(-50%,-50%) scale(.3)}
  #vd-rip.go{animation:vdr .55s ease-out}
  @keyframes vdr{0%{opacity:.95;transform:translate(-50%,-50%) scale(.3)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}}
  #vd-cap{position:absolute;left:50%;bottom:26px;transform:translateX(-50%) translateY(14px);opacity:0;transition:all .45s;max-width:78%;padding:11px 22px;border-radius:999px;background:rgba(22,15,38,.88);color:#fff;border:1px solid rgba(255,190,110,.55);box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:19px;font-weight:600;letter-spacing:.01em;white-space:nowrap;display:flex;gap:10px;align-items:center}
  #vd-cap.on{opacity:1;transform:translateX(-50%) translateY(0)}
  #vd-cap b{color:#ffb347;font-weight:800}
  #vd-card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;background:radial-gradient(ellipse at 70% 20%,#7a4310 0%,#2a1a3d 45%,#120b1f 100%);opacity:0;transition:opacity .8s}
  #vd-card.on{opacity:1}
  #vd-card .moon{font-size:84px;margin-bottom:6px}
  #vd-card h1{color:#fff !important;font-family:"Fraunces",Georgia,serif;font-size:92px;margin:0;letter-spacing:.01em}
  #vd-card h1 span{color:#ffb347 !important}
  #vd-card p{font-size:28px;margin:14px 0 0;color:#f3e3cc;max-width:900px;line-height:1.4}
  #vd-card .sub{font-size:20px;color:#c9b8a0;margin-top:26px;letter-spacing:.12em;text-transform:uppercase}
  #vd-card ul{list-style:none;padding:0;margin:26px 0 0;display:flex;gap:14px;flex-wrap:wrap;justify-content:center;max-width:980px}
  #vd-card li{padding:9px 18px;border-radius:999px;border:1px solid rgba(255,190,110,.5);background:rgba(255,255,255,.07);font-size:20px}
  #vd-card .url{margin-top:30px;font-size:38px;font-weight:800;color:#ffb347}
  `;
  document.head.appendChild(st);
  const r = document.createElement("div"); r.id = "vd-root";
  r.innerHTML = `<div id="vd-rip"></div><svg id="vd-cur" viewBox="0 0 24 24"><path d="M3 2l17 8.2-7.4 2.2L10 20z" fill="#fff" stroke="#1a1030" stroke-width="1.6" stroke-linejoin="round"/></svg><div id="vd-cap"></div><div id="vd-card"></div>`;
  document.body.appendChild(r);
});
await injectOverlay();

const caption = (html) => p.evaluate((h) => { const c = document.getElementById("vd-cap"); if (!c) return; if (!h) { c.classList.remove("on"); return; } c.innerHTML = h; c.classList.add("on"); }, html);
const card = (html) => p.evaluate((h) => { const c = document.getElementById("vd-card"); if (!h) { c.classList.remove("on"); return; } c.innerHTML = h; c.classList.add("on"); }, html);

async function pt(handle) { // cursor to element centre
  const box = await handle.evaluate((e) => { e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 120), y: r.top + r.height / 2 }; });
  await p.evaluate((x, y) => { document.getElementById("vd-cur").style.transform = `translate(${x - 4}px,${y - 3}px)`; }, box.x, box.y);
  await wait(800);
  await p.evaluate((x, y) => { const r = document.getElementById("vd-rip"); r.style.left = x + "px"; r.style.top = y + "px"; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go"); }, box.x, box.y);
  await wait(200);
}
const byText = (txt, sel = "button") => p.evaluateHandle((t, s) => [...document.querySelectorAll(s)].find((x) => x.offsetParent && x.textContent.includes(t)) || null, txt, sel);
async function clickText(txt, sel = "button") {
  const h = await byText(txt, sel);
  const el = h.asElement();
  if (!el) { console.log("  !! missing:", txt); return false; }
  await pt(el); await el.evaluate((e) => e.click()); return true;
}
async function clickSel(sel) {
  const el = await p.$(sel); if (!el) { console.log("  !! missing sel:", sel); return false; }
  await pt(el); await el.evaluate((e) => e.click()); return true;
}
const smooth = (y, ms) => p.evaluate((y, ms) => new Promise((res) => {
  const y0 = window.scrollY, t0 = performance.now(), ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const step = (n) => { const k = Math.min(1, (n - t0) / ms); window.scrollTo(0, y0 + (y - y0) * ease(k)); k < 1 ? requestAnimationFrame(step) : res(); };
  requestAnimationFrame(step);
}), y, ms);
const topOf = (sel, off = 80) => p.evaluate((s, o) => { const e = document.querySelector(s); return e ? Math.max(0, e.getBoundingClientRect().top + window.scrollY - o) : null; }, sel, off);
const topOfText = (txt, sel = "h2,h3,div,span,button,summary", off = 120) => p.evaluate((t, s, o) => { const e = [...document.querySelectorAll(s)].filter((x) => x.offsetParent && x.textContent.includes(t)).sort((a, b) => a.textContent.length - b.textContent.length)[0]; return e ? Math.max(0, e.getBoundingClientRect().top + window.scrollY - o) : null; }, txt, sel, off);
const scrollToSel = async (sel, ms = 1400, off = 80) => { const y = await topOf(sel, off); if (y != null) await smooth(y, ms); else console.log("  !! no sel", sel); };
const scrollToText = async (txt, ms = 1400, off = 120) => { const y = await topOfText(txt, undefined, off); if (y != null) await smooth(y, ms); else console.log("  !! no text", txt); };
const maxY = () => p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const nav = async (label) => { await clickText(label, ".top-nav button"); await wait(1100); await p.evaluate(() => window.scrollTo(0, 0)); };
const typeInto = async (sel, text, delay = 55) => {
  const el = await p.$(sel); if (!el) { console.log("  !! missing", sel); return; }
  await pt(el); await el.focus();
  await el.evaluate((e) => { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set; set.call(e, ""); e.dispatchEvent(new Event("input", { bubbles: true })); });
  await p.keyboard.type(text, { delay });
};
const setRange = (idx, val) => p.evaluate((i, v) => { const e = [...document.querySelectorAll("input[type=range]")][i]; if (!e) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, String(v)); e.dispatchEvent(new Event("input", { bubbles: true })); }, idx, val);

// ---------- timeline ----------
const T0 = Date.now();
const rec = await p.screencast({ path: DIR + "/raw.mp4" });
const R0 = Date.now(); // recording start (wall)
const marks = {};
async function scene(id, cap, fn) {
  const start = Date.now(); marks[id] = (start - R0) / 1000;
  console.log(`[${((start - R0) / 1000).toFixed(1)}s] ${id}`);
  if (cap) await caption(cap);
  try { await fn(); } catch (e) { console.log("  scene error", id, e.message); }
  const end = start + dur[id] * 1000 + 600;
  const left = end - Date.now(); if (left > 0) await wait(left); else console.log("  (ran long by", -left, "ms)");
  await caption("");
}

// 1. Intro: title card over the landing page
await scene("s01", "", async () => {
  await card(`<div class="moon">🌙</div><h1>Noor <span>Pulse</span></h1><p>An AI Ramadan energy, nutrition &amp; health companion</p><div class="sub">Built for Pakistan · English &amp; اردو</div>`);
  await wait(9500);
  await card("");
  await wait(900);
  await caption("<b>The problem</b> · one-size-fits-all Ramadan advice");
});

// 2. Landing tour
await scene("s02", "<b>The idea</b> · a 30-day plan that adapts to you", async () => {
  const to = (await topOf(".ai-panel", 120)) ?? 2400;
  await smooth(to - 250, (dur.s02 - 2) * 1000);
});

// 3. AI trust panel
await scene("s03", "<b>Trust by design</b> · rules decide, AI only reads &amp; rewords", async () => {
  await scrollToSel(".ai-panel", 1200, 70); await wait(1500);
  const chips = await p.$$(".ai-chips span"); for (const c of chips) { await pt(c); await wait(500); }
});

// 4. Demo + Today
await scene("s04", "<b>Today</b> · rings, live sky clock, prayer &amp; water times", async () => {
  await smooth(0, 900);
  for (let i = 0; i < 4 && !(await byText("Try with demo data").then((h) => h.asElement())); i++) { await clickText("Sign up"); await wait(900); }
  await clickText("Try with demo data"); await wait(2600);
  await p.evaluate(() => window.scrollTo(0, 0));
  await wait(2500);
  await scrollToSel(".times-card, .sky-clock, .skyclock", 2500, 120).catch(() => {});
  await smooth(560, 2500); await wait(1500);
  await smooth(1020, 3500);
});

// 5. Last ten nights + why
await scene("s05", "<b>Last ten nights</b> · lighter Iftar, unhurried Sehri", async () => {
  const y = await topOf(".last10", 140); if (y != null) await smooth(y, 1600); await wait(2600);
  await scrollToText("Why am I seeing this", 1800, 220).catch(() => {}); await wait(1500);
  const y2 = await topOf(".why", 200); if (y2 != null) await smooth(y2, 1500);
});

// 6. Past days
await scene("s06", "<b>History</b> · browse past days, read-only", async () => {
  await smooth(0, 900); await wait(500);
  await clickSel('.day-chip[data-day="19"]'); await wait(2500);
  await clickSel('.day-chip[data-day="22"]'); await wait(800);
});

// 7. Log meal
await scene("s07", "<b>Log a meal</b> · type, voice or photo", async () => {
  await nav("Log meal"); await wait(500);
  await typeInto("textarea", "2 rotis, one bowl daal and dahi at Sehri", 50);
  await clickText("Understand meal"); await wait(2500);
  await smooth(380, 1400); await wait(1800);
  await clickText("Confirm & save"); await wait(1500);
});

// 8. Ask Noor: samosa blocked by hypertension
await scene("s08", "<b>Ask Noor</b> · plain language, safe by rules", async () => {
  await nav("Ask Noor"); await wait(600);
  await typeInto(".ask-form textarea", "I want to eat a samosa", 60);
  await clickSel(".ask-form button[type=submit]");
  await p.waitForSelector(".ask-result", { timeout: 45000 });
  await wait(600); await scrollToSel(".ask-result", 1200, 110); await wait(2500);
});

// 9. Cake on odd night
await scene("s09", "<b>Heads-up</b> · odd night + your health conditions", async () => {
  await p.evaluate(() => window.scrollTo(0, 0)); await wait(500);
  await typeInto(".ask-form textarea", "I want chocolate cake at Iftar", 60);
  await clickSel(".ask-form button[type=submit]");
  await wait(1500);
  await p.waitForFunction(() => document.querySelector(".ask-result .heads-up, .ask-result") && !document.querySelector(".ask-form button[disabled]"), { timeout: 45000 }).catch(() => {});
  await wait(2000); await scrollToSel(".ask-result", 1200, 110); await wait(2000);
  const y = await topOf(".heads-up", 260); if (y != null) await smooth(y, 1200);
});

// 10. Swap + rotation + history
await scene("s10", "<b>Swap &amp; rotate</b> · cost preview · saved history", async () => {
  await p.evaluate(() => window.scrollTo(0, 0)); await wait(400);
  await typeInto(".ask-form textarea", "I want chicken tikka instead of salad at iftar", 45);
  await clickSel(".ask-form button[type=submit]");
  await wait(1500);
  await p.waitForSelector(".ask-result", { timeout: 45000 }).catch(() => {});
  await wait(1800); await scrollToSel(".ask-result", 1200, 110); await wait(2200);
  await clickText("Apply to my plan"); await wait(1200);
  await p.evaluate(() => window.scrollTo(0, 0)); await wait(500);
  if (!(await p.evaluate(() => document.querySelector(".hist-btn")?.classList.contains("on")))) await clickSel(".hist-btn"); else { const hb = await p.$(".hist-btn"); if (hb) await pt(hb); }
  await wait(1500);
  { const row = await p.$(".hist-row, .hist-list li, .hist-list button"); if (row) { await pt(row); } }
  await wait(1500);
});

// 11. Check-in
await scene("s11", "<b>Evening check-in</b> · tomorrow adapts, with reasons", async () => {
  await nav("Check-in"); await wait(700);
  const faces = await p.$$(".scale"); // energy then appetite
  if (faces[0]) { const bs = await faces[0].$$("button"); if (bs[1]) { await pt(bs[1]); await bs[1].evaluate((e) => e.click()); } }
  await wait(500);
  if (faces[1]) { const bs = await faces[1].$$("button"); if (bs[1]) { await pt(bs[1]); await bs[1].evaluate((e) => e.click()); } }
  await smooth(300, 900); await setRange(0, 5.5); await wait(500); await setRange(1, 4); await wait(800);
  await clickText("Save & adapt tomorrow"); await wait(2500);
  await smooth(700, 1600);
});

// 12. Grocery
await scene("s12", "<b>Grocery</b> · 3 / 7 / 30 days · pantry · budget · AI-estimate banner", async () => {
  await nav("Grocery"); await wait(1800);
  await clickText("3 days").catch(() => {}); await wait(1200);
  await clickText("7 days").catch(() => {}); await wait(1200);
  const bud = await p.$(".gp-budget-in input"); if (bud) { await typeInto(".gp-budget-in input", "5000", 120); }
  await wait(1000); await smooth(520, 2200); await wait(1500);
  await smooth(1100, 3500);
});

// 13. Health
await scene("s13", "<b>Health</b> · BP &amp; glucose · prescriptions · period days · clinician PDF", async () => {
  await nav("Health"); await wait(1500);
  await smooth(420, 1800); await wait(1500);
  await scrollToText("Period days", 1500, 100).catch(() => {}); await wait(1800);
  await clickText("Understand my prescription or report", "button,summary,h3,div").catch(() => {}); await wait(1200);
  await scrollToText("Understand my prescription or report", 1200, 100).catch(() => {}); await wait(2500);
  await scrollToText("Clinician summary", 1500, 140).catch(() => {}); await wait(1500);
});

// 14. Progress + share
await scene("s14", "<b>Progress</b> · charts · weekly summary · WhatsApp share card", async () => {
  await nav("Progress"); await wait(1500);
  await smooth(600, 2500); await wait(1000);
  await scrollToText("Your week in plain words", 1500, 100).catch(() => {}); await wait(1200);
  const ok = await clickText("Share my week"); await wait(2500);
  if (!ok) await smooth(1200, 1800);
});

// 15. Settings: PDF, theme, text size, Urdu
await scene("s15", "<b>Settings</b> · PDF export · theme · text size · اردو", async () => {
  await nav("Settings"); await wait(1500);
  await scrollToText("Export my 30-day plan", 1000, 90).catch(() => {}); await wait(1300);
  await scrollToText("Appearance", 1200, 90).catch(() => {}); await wait(800);
  const sels = await p.$$("select");
  const setSel = async (i, v) => { const s = sels[i]; if (!s) return; await pt(s); await s.select(v); await wait(700); };
  const idx = await p.evaluate(() => [...document.querySelectorAll("select")].map((s) => [...s.options].map((o) => o.value).join("/")));
  const ti = idx.findIndex((x) => x.includes("xlarge")), thi = idx.findIndex((x) => x.includes("light/dark")), li = idx.findIndex((x) => x.includes("en/ur"));
  if (thi >= 0) { await setSel(thi, "dark"); await wait(900); }
  if (ti >= 0) { await setSel(ti, "large"); await wait(600); }
  if (li >= 0) { await setSel(li, "ur"); await wait(900); }
  { const first = await p.$(".top-nav button"); if (first) { await pt(first); await first.evaluate((e) => e.click()); } await wait(2500); }
  await p.evaluate(() => window.scrollTo(0, 0)); await smooth(450, 1800);
  // back to English
  await p.evaluate(() => { const st = JSON.parse(localStorage.getItem("ramadan-sync-v1")); st.locale = "en"; st.textSize = "normal"; st.theme = "light"; localStorage.setItem("ramadan-sync-v1", JSON.stringify(st)); });
});

// 16. Outro card
await scene("s16", "", async () => {
  await p.reload({ waitUntil: "networkidle0" }).catch(() => {}); await injectOverlay(); await wait(500);
  await card(`<div class="moon">🌙</div><h1>Noor <span>Pulse</span></h1><p>Ramadan nutrition that listens, explains, and keeps you safe.</p><ul><li>Rules decide · AI explains</li><li>English &amp; اردو</li><li>Adapts every day</li><li>Private &amp; guarded</li></ul><div class="url">noor-pulse.vercel.app</div><div class="sub">React · Express · Postgres · Groq · Vercel — general wellness guidance, not medical advice</div>`);
  await wait(dur.s16 * 1000 - 600);
});

await wait(800);
await rec.stop();
const wall = (Date.now() - R0) / 1000;
fs.writeFileSync(DIR + "/marks.json", JSON.stringify({ marks, wall }));
console.log("done wall", wall.toFixed(1));
await b.close();
